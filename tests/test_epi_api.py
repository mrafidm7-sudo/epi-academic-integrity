"""End-to-end automated tests for EPI — Electronic Plagiarism & Integrity."""
from __future__ import annotations

import io
import os
import tempfile
from pathlib import Path

import pytest
from docx import Document as DocxDocument
from fastapi.testclient import TestClient

import binascii
import hashlib

# Use an isolated temporary database and test-only password hash for tests
_TMP_DIR = tempfile.mkdtemp(prefix="epi_test_")
os.environ["EPI_DATA_DIR"] = _TMP_DIR
os.environ["EPI_DB_PATH"] = str(Path(_TMP_DIR) / "test_epi.db")

_TEST_PASS = "EpiUnitTestPass!2026"
_dk = hashlib.pbkdf2_hmac("sha256", _TEST_PASS.encode("utf-8"), b"test_salt_epi", 200000)
os.environ["EPI_ADMIN_PASSWORD_HASH"] = f"pbkdf2_sha256$200000$test_salt_epi${binascii.hexlify(_dk).decode()}"

from backend.database import init_db  # noqa: E402
from backend.evaluation.benchmark import run_scientific_benchmarks  # noqa: E402
from backend.main import app  # noqa: E402

init_db()
client = TestClient(app)


def _auth_headers() -> dict[str, str]:
    resp = client.post(
        "/api/auth/login",
        json={"username": "Dr. MOHAMMED RAFID", "password": _TEST_PASS},
    )
    assert resp.status_code == 200, resp.text
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_access_gate_blocks_unauthenticated_requests():
    r = client.get("/api/scans")
    assert r.status_code == 401

    bad = client.post("/api/auth/login", json={"username": "Dr. MOHAMMED RAFID", "password": "wrong-password"})
    assert bad.status_code == 401


def test_authorized_login_and_me():
    headers = _auth_headers()
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["user"]["username"] == "Dr. MOHAMMED RAFID"


def test_dual_mode_plagiarism_internal_repo_and_pdf_export():
    headers = _auth_headers()

    # 1. Submit first paper with explicit opt-in consent to Internal Repository
    original_text = (
        "المقدمة\n"
        "تعتمد النزاهة الأكاديمية على التوثيق العلمي الدقيق للمصادر والمراجع والالتزام بالمنهجية البحثية الشفافة في الجامعات.\n"
        "تعمل أنظمة كشف الاستلال الحديثة على تحليل النصوص العلمية ومقارنتها بقواعد البيانات الأكاديمية المفتوحة بدقة عالية.\n\n"
        "المراجع\n"
        "1. مرجع أكاديمي تجريبي (2025)."
    )
    r1 = client.post(
        "/api/scans/plagiarism",
        headers=headers,
        data={
            "text": original_text,
            "paper_title": "بحث مرجعي أول للقاعدة الداخلية",
            "researcher_name": "Dr. Mohammed Rafid",
            "consent_internal_db": "true",
            "settings_json": '{"scan_scope": "internal_only", "exclude_references": true, "exclude_quotes": true, "min_match_words": 5}',
        },
    )
    assert r1.status_code == 200, r1.text
    scan1 = r1.json()
    assert scan1["scan_mode"] == "plagiarism"
    assert scan1["consent_internal_db"] is True

    # 2. Submit a second DOCX paper copying one sentence verbatim + paraphrasing another
    docx_buf = io.BytesIO()
    d = DocxDocument()
    d.add_paragraph("تعتمد النزاهة الأكاديمية على التوثيق العلمي الدقيق للمصادر والمراجع والالتزام بالمنهجية البحثية الشفافة في الجامعات.")
    d.add_paragraph("تعمل أنظمة كشف الاستلال الإلكترونية الحديثة على تحليل النصوص البحثية ومقارنتها بقواعد البيانات الأكاديمية المفتوحة.")
    d.add_paragraph("هذه فقرة أصلية جديدة تماماً تتناول نتائج التجارب المخبرية الميدانية في الكيمياء الحيوية التطبيقية.")
    d.save(docx_buf)
    docx_buf.seek(0)

    r2 = client.post(
        "/api/scans/plagiarism",
        headers=headers,
        files={"file": ("arabic_study.docx", docx_buf.read(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        data={
            "paper_title": "دراسة اختبارية بصيغة Word",
            "researcher_name": "Dr. Mohammed Rafid",
            "consent_internal_db": "false",
            "settings_json": '{"scan_scope": "internal_only", "exclude_references": true, "exclude_quotes": true, "min_match_words": 5}',
        },
    )
    assert r2.status_code == 200, r2.text
    scan2 = r2.json()
    assert scan2["similarity_index"] > 30.0
    assert scan2["unmatched_indicator"] == round(100.0 - scan2["similarity_index"], 1)
    assert len(scan2["report"]["sources"]) >= 1
    assert len(scan2["report"]["matches"]) >= 1
    # Ensure Scopus & WoS restricted disclosure is transparently present
    audit_providers = {a["provider"] for a in scan2["report"]["source_access_audit"]}
    assert "Scopus (Elsevier)" in audit_providers
    assert "Clarivate Web of Science" in audit_providers

    # 3. Export Arabic PDF report
    pdf_resp = client.get(f"/api/scans/{scan2['id']}/pdf?lang=ar", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.headers["content-type"] == "application/pdf"
    assert pdf_resp.content.startswith(b"%PDF")


def test_independent_ai_detection_mode_ar_and_en():
    headers = _auth_headers()
    ai_text = (
        "In today's rapidly evolving academic landscape, artificial intelligence plays a pivotal role in transforming scientific research. "
        "Furthermore, it is worth noting that automated tools provide a comprehensive overview of complex literature across fields. "
        "Moreover, these technologies foster innovation and enable seamless integration of large datasets. "
        "In conclusion, understanding this multifaceted impact is of paramount importance."
    )
    r = client.post(
        "/api/scans/ai",
        headers=headers,
        data={
            "text": ai_text,
            "paper_title": "AI Style Detection Test",
            "researcher_name": "Dr. Mohammed Rafid",
        },
    )
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["scan_mode"] == "ai"
    assert data["ai_indicator"] >= 60.0
    assert data["similarity_index"] is None
    assert "disclaimer_ar" in data["report"]["ai_analysis"]
    assert "disclaimer_en" in data["report"]["ai_analysis"]

    # Export English PDF for AI report
    pdf_resp = client.get(f"/api/scans/{data['id']}/pdf?lang=en", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF")


def test_scientific_benchmarks_ar_and_en():
    b = run_scientific_benchmarks()
    assert b["arabic"]["plagiarism_engines"]["f1_score"] >= 80.0
    assert b["english"]["plagiarism_engines"]["f1_score"] >= 80.0
    assert b["arabic"]["ai_detection_engine"]["precision"] >= 90.0
    assert b["english"]["ai_detection_engine"]["precision"] >= 90.0


def test_google_account_login_and_combined_unified_scan():
    # Reject invalid program code
    bad = client.post(
        "/api/auth/google-login",
        json={"email": "dr.rafid@gmail.com", "access_code": "wrong-code"},
    )
    assert bad.status_code == 401

    # Valid Google email + program code
    ok = client.post(
        "/api/auth/google-login",
        json={"email": "dr.rafid@gmail.com", "access_code": _TEST_PASS, "display_name": "Dr. Mohammed Rafid"},
    )
    assert ok.status_code == 200, ok.text
    payload = ok.json()
    assert payload["user"]["email"] == "dr.rafid@gmail.com"
    assert payload["user"]["auth_provider"] == "google"
    headers = {"Authorization": f"Bearer {payload['access_token']}"}

    # Verify /me returns email
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "dr.rafid@gmail.com"

    # Run Combined Plagiarism + AI Scan in one unified report
    text = (
        "في عالمنا المعاصر وفي ظل التطورات المتسارعة، يلعب الذكاء الاصطناعي دوراً محورياً في تطوير التعليم العالي. "
        "علاوة على ذلك، من الجدير بالذكر أن هذه التقنيات تسهم بشكل كبير في تحسين كفاءة التحليل الأكاديمي. "
        "تعتمد النزاهة الأكاديمية على التوثيق العلمي الدقيق للمصادر والمراجع والالتزام بالمنهجية البحثية الشفافة في الجامعات."
    )
    comb = client.post(
        "/api/scans/combined",
        headers=headers,
        data={
            "text": text,
            "paper_title": "تقرير فحص شامل موحّد",
            "researcher_name": "Dr. Mohammed Rafid",
            "settings_json": '{"scan_scope": "internal_only", "exclude_references": true, "exclude_quotes": true, "min_match_words": 5}',
        },
    )
    assert comb.status_code == 200, comb.text
    data = comb.json()
    assert data["scan_mode"] == "combined"
    assert data["similarity_index"] is not None
    assert data["ai_indicator"] is not None
    assert data["unmatched_indicator"] is not None
    assert "ai_analysis" in data["report"]
    assert "similarity_breakdown" in data["report"]

    # Export unified PDF report containing BOTH plagiarism & AI results
    pdf_resp = client.get(f"/api/scans/{data['id']}/pdf?lang=ar", headers=headers)
    assert pdf_resp.status_code == 200
    assert pdf_resp.content.startswith(b"%PDF")
