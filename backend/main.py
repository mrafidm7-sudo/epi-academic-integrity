"""EPI — Electronic Plagiarism & Integrity FastAPI Application.

Developed by Dr. Mohammed Rafid.
"""
from __future__ import annotations

import json
import uuid
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from backend.auth import (
    authenticate_google_account,
    authenticate_user,
    create_access_token,
    get_current_user,
    update_user_password,
)
from backend.config import FRONTEND_DIST_DIR, PLATFORM_IDENTITY, UPLOAD_DIR
from backend.database import (
    DEFAULT_SCAN_SETTINGS,
    db_session,
    init_db,
    record_audit_log,
    utc_now_iso,
)
from backend.document_parser import parse_academic_structure, parse_uploaded_file
from backend.engines.verifier_aggregator import VerifierAggregatorEngine
from backend.evaluation.benchmark import run_scientific_benchmarks
from backend.report_pdf import generate_pdf_report

app = FastAPI(
    title="EPI — Electronic Plagiarism & Integrity API",
    description="Academic Integrity & AI Content Detection Platform. Developed by Dr. Mohammed Rafid.",
    version=PLATFORM_IDENTITY["version"],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

aggregator = VerifierAggregatorEngine()


@app.on_event("startup")
def on_startup() -> None:
    init_db()


# ---------- Request Models ----------


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=4, max_length=128)


class GoogleLoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=160)
    access_code: str = Field(..., min_length=4, max_length=128)
    display_name: str = Field(default="", max_length=120)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=4, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class SettingsUpdateRequest(BaseModel):
    exclude_references: bool = True
    exclude_quotes: bool = True
    min_match_words: int = Field(default=6, ge=4, le=20)
    language: str = "auto"
    scan_scope: str = "comprehensive"
    include_internal_db: bool = True
    sources: dict[str, bool] = Field(default_factory=lambda: dict(DEFAULT_SCAN_SETTINGS["sources"]))


# ---------- Public Metadata & Auth Endpoints ----------


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    return {"status": "ok", "platform": PLATFORM_IDENTITY["acronym"], "version": PLATFORM_IDENTITY["version"]}


@app.get("/api/platform-info")
def get_platform_info() -> dict[str, Any]:
    return {
        "identity": PLATFORM_IDENTITY,
        "engines": [
            {"id": 1, "name_en": "Exact Match Engine", "name_ar": "محرك الاستلال الحرفي", "desc_ar": "يكتشف الجمل والفقرات المتطابقة حرفياً باستخدام تجزئة n-gram وتطبيع النصوص العربية والإنجليزية.", "desc_en": "Detects verbatim sentences and passages via normalized n-gram shingling."},
            {"id": 2, "name_en": "Partial Similarity Engine", "name_ar": "محرك التشابه الجزئي", "desc_ar": "يرصد المقاطع التي عُدّلت بعض مفرداتها أو حُذفت أجزاء منها مع بقاء بنية مطابقة.", "desc_en": "Identifies altered, word-swapped, or partially omitted passages."},
            {"id": 3, "name_en": "Semantic Similarity Engine", "name_ar": "محرك التشابه الدلالي", "desc_ar": "يحسب التشابه الدلالي بالمتجهات (TF-IDF + Char N-grams) لاكتشاف تقارب المعنى.", "desc_en": "Computes bilingual vector similarity to uncover meaning overlap."},
            {"id": 4, "name_en": "Paraphrase Detection Engine", "name_ar": "محرك إعادة الصياغة", "desc_ar": "يحلل النصوص المعاد صياغتها مع احتفاظها بالأفكار والمفاهيم الأساسية للمصدر.", "desc_en": "Detects rephrased academic ideas using concept-stem alignment."},
            {"id": 5, "name_en": "Academic Search Engine", "name_ar": "محرك البحث الأكاديمي", "desc_ar": "يربط المنصة بالمصادر المفتوحة (OpenAlex، Crossref، Semantic Scholar، DOAJ، OpenAIRE، arXiv، CORE، والقاعدة الداخلية).", "desc_en": "Queries open scholarly APIs and the opted-in internal repository."},
            {"id": 6, "name_en": "AI Content Detection Engine", "name_ar": "محرك كشف الذكاء الاصطناعي", "desc_ar": "يحلل الخصائص اللغوية والإحصائية وتباين الجمل لكل فقرة بمعايرة مستقلة للعربية والإنجليزية.", "desc_en": "Independent Arabic & English stylometric and statistical AI probability analyzer."},
            {"id": 7, "name_en": "Verification & Aggregation Engine", "name_ar": "محرك التحقق وتجميع النتائج", "desc_ar": "يزيل التداخلات والتكرارات ويحسب المؤشرات الثلاثة بدقة وينتج التقرير الأكاديمي.", "desc_en": "Deduplicates overlaps, enforces exclusions, and compiles verified reports."},
        ],
        "privacy_commitments": [
            {"ar": "حماية الملفات المرفوعة وتخزين كلمات المرور بتشفير PBKDF2-HMAC-SHA256.", "en": "Uploaded manuscripts are protected and credentials use PBKDF2-HMAC-SHA256 hashing."},
            {"ar": "لا يُدرج أي بحث في قاعدة البيانات الداخلية إلا بموافقة صريحة ومسبقة من الباحث.", "en": "No paper enters the internal repository without explicit researcher consent."},
            {"ar": "لا تُستخدم الأبحاث المرفوعة لتدريب أي نماذج ذكاء اصطناعي.", "en": "Uploaded manuscripts are never used to train AI models."},
            {"ar": "إمكانية الحذف الكامل والنهائي لأي فحص أو ملف مع سجل تدقيق للعمليات.", "en": "Full permanent deletion of scans and files with a transparent audit log."},
            {"ar": "التمييز الشفاف بين النصوص الكاملة والبيانات الببليوغرافية والمصادر المغلقة مثل Scopus وWoS.", "en": "Transparent distinction between full text, bibliographic metadata, and licensed databases."},
        ],
    }


@app.post("/api/auth/login")
def login(body: LoginRequest, request: Request) -> dict[str, Any]:
    user = authenticate_user(body.username, body.password)
    ip = request.client.host if request.client else "unknown"
    if not user:
        record_audit_log(body.username, "LOGIN_FAILED", "auth", details="Invalid credentials", ip_address=ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="اسم الدخول أو كلمة المرور غير صحيحة / Invalid username or password",
        )
    token = create_access_token(
        user["username"],
        user["display_name"],
        user["role"],
        email=user.get("email", ""),
        auth_provider=user.get("auth_provider", "credentials"),
    )
    record_audit_log(user["username"], "LOGIN_SUCCESS", "auth", details="Authorized EPI access", ip_address=ip)
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.post("/api/auth/google-login")
def google_login(body: GoogleLoginRequest, request: Request) -> dict[str, Any]:
    user = authenticate_google_account(body.email, body.access_code, body.display_name)
    ip = request.client.host if request.client else "unknown"
    if not user:
        record_audit_log(body.email, "GOOGLE_LOGIN_FAILED", "auth", details="Invalid Google email or program code", ip_address=ip)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="البريد الإلكتروني غير صالح أو رمز البرنامج غير صحيح / Invalid Google email or program access code",
        )
    token = create_access_token(
        user["username"],
        user["display_name"],
        user["role"],
        email=user["email"],
        auth_provider="google",
    )
    record_audit_log(user["email"], "GOOGLE_LOGIN_SUCCESS", "auth", details="Authorized Google+Code EPI access", ip_address=ip)
    return {"access_token": token, "token_type": "bearer", "user": user}


@app.get("/api/auth/me")
def get_me(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"user": user}


@app.post("/api/auth/change-password")
def change_password(
    body: PasswordChangeRequest,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    ok = update_user_password(user["username"], body.current_password, body.new_password)
    if not ok:
        raise HTTPException(status_code=400, detail="رمز المرور الحالي غير صحيح / Current password is incorrect")
    ip = request.client.host if request.client else "unknown"
    record_audit_log(user["username"], "PASSWORD_CHANGED", "auth", details="Password updated securely", ip_address=ip)
    return {"status": "updated"}


# ---------- Helper: Load User Settings ----------


def _get_user_settings(username: str) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute("SELECT settings_json FROM app_settings WHERE username = ?", (username,)).fetchone()
    if not row:
        return dict(DEFAULT_SCAN_SETTINGS)
    try:
        stored = json.loads(row["settings_json"])
        merged = dict(DEFAULT_SCAN_SETTINGS)
        merged.update(stored)
        return merged
    except Exception:
        return dict(DEFAULT_SCAN_SETTINGS)


def _save_scan_and_optional_repo(
    user: dict[str, Any],
    scan_mode: str,
    paper_title: str,
    researcher_name: str,
    filename: str,
    doc: Any,
    settings: dict[str, Any],
    report: dict[str, Any],
    consent_internal_db: bool,
    ip: str,
) -> dict[str, Any]:
    scan_id = str(uuid.uuid4())
    now = utc_now_iso()
    indicators = report.get("indicators", {})

    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO scans (
                id, owner_username, scan_mode, paper_title, researcher_name, filename,
                file_type, language, page_count, word_count, char_count,
                similarity_index, ai_indicator, unmatched_indicator, status,
                consent_internal_db, settings_json, raw_text, report_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?, ?, ?)
            """,
            (
                scan_id,
                user["username"],
                scan_mode,
                paper_title,
                researcher_name,
                filename,
                doc.file_type,
                report["language"],
                doc.page_count,
                doc.word_count,
                doc.char_count,
                indicators.get("similarity_index"),
                indicators.get("ai_detection_indicator"),
                indicators.get("unmatched_text_indicator"),
                1 if consent_internal_db else 0,
                json.dumps(settings, ensure_ascii=False),
                doc.raw_text,
                json.dumps(report, ensure_ascii=False),
                now,
            ),
        )

        # Only insert into internal repository when explicit consent was given
        if consent_internal_db:
            repo_id = str(uuid.uuid4())
            conn.execute(
                """
                INSERT INTO internal_repository (
                    id, scan_id, paper_title, researcher_name, language,
                    word_count, content_text, consent_granted_by, consent_granted_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    repo_id,
                    scan_id,
                    paper_title,
                    researcher_name,
                    report["language"],
                    doc.word_count,
                    doc.raw_text,
                    user["username"],
                    now,
                ),
            )

    record_audit_log(
        user["username"],
        f"SCAN_{scan_mode.upper()}",
        "scan",
        resource_id=scan_id,
        details=f"Scanned '{paper_title}' ({doc.word_count} words, consent_repo={consent_internal_db})",
        ip_address=ip,
    )

    return {
        "id": scan_id,
        "scan_mode": scan_mode,
        "paper_title": paper_title,
        "researcher_name": researcher_name,
        "filename": filename,
        "file_type": doc.file_type,
        "language": report["language"],
        "page_count": doc.page_count,
        "word_count": doc.word_count,
        "char_count": doc.char_count,
        "similarity_index": indicators.get("similarity_index"),
        "ai_indicator": indicators.get("ai_detection_indicator"),
        "unmatched_indicator": indicators.get("unmatched_text_indicator"),
        "consent_internal_db": consent_internal_db,
        "created_at": now,
        "raw_text": doc.raw_text,
        "report": report,
    }


async def _ingest_submission(
    file: UploadFile | None,
    pasted_text: str | None,
    paper_title: str,
) -> tuple[Any, str, str]:
    if file is not None and file.filename:
        raw_bytes = await file.read()
        if not raw_bytes:
            raise HTTPException(status_code=400, detail="الملف المرفوع فارغ / Uploaded file is empty")
        if len(raw_bytes) > 25 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="حجم الملف يتجاوز الحد الأقصى 25 ميجابايت / File exceeds 25MB limit")
        try:
            doc = parse_uploaded_file(file.filename, raw_bytes)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        filename = file.filename
        resolved_title = paper_title.strip() or Path(filename).stem
    elif pasted_text and pasted_text.strip():
        doc = parse_academic_structure(pasted_text.strip(), file_type="text")
        filename = "direct-input.txt"
        resolved_title = paper_title.strip() or "نص بحثي مباشر / Direct Research Text"
    else:
        raise HTTPException(
            status_code=400,
            detail="يرجى رفع ملف PDF أو Word أو لصق نص البحث / Please upload a PDF/Word file or paste text.",
        )

    if doc.word_count < 10:
        raise HTTPException(
            status_code=400,
            detail="النص المستخرج قصير جداً (أقل من 10 كلمات) / Extracted text is too short (fewer than 10 words).",
        )
    return doc, filename, resolved_title


# ---------- Mode 1: Dedicated Plagiarism & Similarity Scan ----------


@app.post("/api/scans/plagiarism")
async def scan_plagiarism(
    request: Request,
    file: UploadFile | None = File(default=None),
    text: str | None = Form(default=None),
    paper_title: str = Form(default=""),
    researcher_name: str = Form(default="Dr. Mohammed Rafid"),
    consent_internal_db: bool = Form(default=False),
    settings_json: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    doc, filename, resolved_title = await _ingest_submission(file, text, paper_title)
    settings = _get_user_settings(user["username"])
    if settings_json:
        try:
            override = json.loads(settings_json)
            if isinstance(override, dict):
                settings.update(override)
        except Exception:
            pass

    report = await aggregator.run_plagiarism_scan(
        doc=doc,
        paper_title=resolved_title,
        researcher_name=researcher_name.strip() or user["display_name"],
        settings=settings,
    )
    ip = request.client.host if request.client else "unknown"
    return _save_scan_and_optional_repo(
        user=user,
        scan_mode="plagiarism",
        paper_title=resolved_title,
        researcher_name=researcher_name.strip() or user["display_name"],
        filename=filename,
        doc=doc,
        settings=settings,
        report=report,
        consent_internal_db=consent_internal_db,
        ip=ip,
    )


# ---------- Mode 2: Dedicated Independent AI Detection Scan ----------


@app.post("/api/scans/ai")
async def scan_ai_content(
    request: Request,
    file: UploadFile | None = File(default=None),
    text: str | None = Form(default=None),
    paper_title: str = Form(default=""),
    researcher_name: str = Form(default="Dr. Mohammed Rafid"),
    consent_internal_db: bool = Form(default=False),
    settings_json: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    doc, filename, resolved_title = await _ingest_submission(file, text, paper_title)
    settings = _get_user_settings(user["username"])
    if settings_json:
        try:
            override = json.loads(settings_json)
            if isinstance(override, dict):
                settings.update(override)
        except Exception:
            pass

    report = aggregator.run_ai_scan(
        doc=doc,
        paper_title=resolved_title,
        researcher_name=researcher_name.strip() or user["display_name"],
        settings=settings,
    )
    ip = request.client.host if request.client else "unknown"
    return _save_scan_and_optional_repo(
        user=user,
        scan_mode="ai",
        paper_title=resolved_title,
        researcher_name=researcher_name.strip() or user["display_name"],
        filename=filename,
        doc=doc,
        settings=settings,
        report=report,
        consent_internal_db=consent_internal_db,
        ip=ip,
    )


# ---------- Mode 3: Combined Plagiarism + AI Detection Unified Scan ----------


@app.post("/api/scans/combined")
async def scan_combined(
    request: Request,
    file: UploadFile | None = File(default=None),
    text: str | None = Form(default=None),
    paper_title: str = Form(default=""),
    researcher_name: str = Form(default="Dr. Mohammed Rafid"),
    consent_internal_db: bool = Form(default=False),
    settings_json: str | None = Form(default=None),
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    doc, filename, resolved_title = await _ingest_submission(file, text, paper_title)
    settings = _get_user_settings(user["username"])
    if settings_json:
        try:
            override = json.loads(settings_json)
            if isinstance(override, dict):
                settings.update(override)
        except Exception:
            pass

    report = await aggregator.run_combined_scan(
        doc=doc,
        paper_title=resolved_title,
        researcher_name=researcher_name.strip() or user["display_name"],
        settings=settings,
    )
    ip = request.client.host if request.client else "unknown"
    return _save_scan_and_optional_repo(
        user=user,
        scan_mode="combined",
        paper_title=resolved_title,
        researcher_name=researcher_name.strip() or user["display_name"],
        filename=filename,
        doc=doc,
        settings=settings,
        report=report,
        consent_internal_db=consent_internal_db,
        ip=ip,
    )


# ---------- Scans History, Detail, Rescan, PDF Export & Delete ----------


@app.get("/api/scans")
def list_scans(
    mode: str | None = None,
    q: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    query = """
        SELECT id, scan_mode, paper_title, researcher_name, filename, file_type,
               language, page_count, word_count, similarity_index, ai_indicator,
               unmatched_indicator, consent_internal_db, created_at
        FROM scans
        WHERE owner_username = ?
    """
    params: list[Any] = [user["username"]]
    if mode in {"plagiarism", "ai", "combined"}:
        query += " AND scan_mode = ?"
        params.append(mode)
    if q and q.strip():
        query += " AND (LOWER(paper_title) LIKE ? OR LOWER(researcher_name) LIKE ? OR LOWER(filename) LIKE ?)"
        like = f"%{q.strip().lower()}%"
        params.extend([like, like, like])
    query += " ORDER BY created_at DESC LIMIT 100"

    with db_session() as conn:
        rows = conn.execute(query, params).fetchall()
    return {"scans": [dict(r) for r in rows]}


@app.get("/api/scans/{scan_id}")
def get_scan(scan_id: str, user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM scans WHERE id = ? AND owner_username = ?",
            (scan_id, user["username"]),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="التقرير غير موجود / Scan report not found")
    data = dict(row)
    data["report"] = json.loads(data.pop("report_json"))
    data["settings"] = json.loads(data.pop("settings_json"))
    data["consent_internal_db"] = bool(data["consent_internal_db"])
    return data


@app.post("/api/scans/{scan_id}/rescan")
async def rescan_document(
    scan_id: str,
    request: Request,
    target_mode: str | None = None,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM scans WHERE id = ? AND owner_username = ?",
            (scan_id, user["username"]),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="السجل غير موجود / Scan not found")

    mode = target_mode if target_mode in {"plagiarism", "ai", "combined"} else row["scan_mode"]
    doc = parse_academic_structure(row["raw_text"], file_type=row["file_type"], page_count=row["page_count"])
    settings = _get_user_settings(user["username"])

    if mode == "combined":
        report = await aggregator.run_combined_scan(
            doc=doc,
            paper_title=row["paper_title"],
            researcher_name=row["researcher_name"],
            settings=settings,
            exclude_scan_id=scan_id,
        )
    elif mode == "plagiarism":
        report = await aggregator.run_plagiarism_scan(
            doc=doc,
            paper_title=row["paper_title"],
            researcher_name=row["researcher_name"],
            settings=settings,
            exclude_scan_id=scan_id,
        )
    else:
        report = aggregator.run_ai_scan(
            doc=doc,
            paper_title=row["paper_title"],
            researcher_name=row["researcher_name"],
            settings=settings,
        )

    ip = request.client.host if request.client else "unknown"
    return _save_scan_and_optional_repo(
        user=user,
        scan_mode=mode,
        paper_title=row["paper_title"],
        researcher_name=row["researcher_name"],
        filename=row["filename"],
        doc=doc,
        settings=settings,
        report=report,
        consent_internal_db=False,
        ip=ip,
    )


@app.get("/api/scans/{scan_id}/pdf")
def download_scan_pdf(
    scan_id: str,
    lang: str = "ar",
    user: dict[str, Any] = Depends(get_current_user),
) -> Response:
    scan_record = get_scan(scan_id, user)
    pdf_bytes = generate_pdf_report(scan_record, ui_lang="en" if lang == "en" else "ar")
    safe_name = f"EPI_Report_{scan_id[:8]}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@app.delete("/api/scans/{scan_id}")
def delete_scan(
    scan_id: str,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute(
            "SELECT paper_title FROM scans WHERE id = ? AND owner_username = ?",
            (scan_id, user["username"]),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="السجل غير موجود / Scan not found")
        conn.execute("DELETE FROM scans WHERE id = ?", (scan_id,))
    ip = request.client.host if request.client else "unknown"
    record_audit_log(
        user["username"],
        "SCAN_DELETED",
        "scan",
        resource_id=scan_id,
        details=f"Permanently deleted scan '{row['paper_title']}'",
        ip_address=ip,
    )
    return {"status": "deleted", "id": scan_id}


# ---------- Internal Repository (Opt-In Only) ----------


@app.get("/api/repository")
def list_repository(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT id, scan_id, paper_title, researcher_name, language, word_count,
                   consent_granted_by, consent_granted_at
            FROM internal_repository
            ORDER BY consent_granted_at DESC
            LIMIT 200
            """
        ).fetchall()
    return {"items": [dict(r) for r in rows]}


@app.delete("/api/repository/{item_id}")
def delete_repository_item(
    item_id: str,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    with db_session() as conn:
        row = conn.execute("SELECT paper_title FROM internal_repository WHERE id = ?", (item_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="البحث غير موجود في القاعدة الداخلية / Repository item not found")
        conn.execute("DELETE FROM internal_repository WHERE id = ?", (item_id,))
    ip = request.client.host if request.client else "unknown"
    record_audit_log(
        user["username"],
        "REPOSITORY_ITEM_DELETED",
        "internal_repository",
        resource_id=item_id,
        details=f"Removed '{row['paper_title']}' from internal repository",
        ip_address=ip,
    )
    return {"status": "deleted", "id": item_id}


# ---------- Statistics, Settings, Audit Logs & Scientific Benchmarks ----------


@app.get("/api/stats")
def get_stats(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT scan_mode, language, word_count, similarity_index, ai_indicator, created_at FROM scans WHERE owner_username = ?",
            (user["username"],),
        ).fetchall()
        repo_count = conn.execute("SELECT COUNT(*) AS c FROM internal_repository").fetchone()["c"]

    total_scans = len(rows)
    plag_rows = [r for r in rows if r["scan_mode"] in {"plagiarism", "combined"} and r["similarity_index"] is not None]
    ai_rows = [r for r in rows if r["scan_mode"] in {"ai", "combined"} and r["ai_indicator"] is not None]
    combined_count = sum(1 for r in rows if r["scan_mode"] == "combined")
    avg_sim = round(sum(r["similarity_index"] for r in plag_rows) / len(plag_rows), 1) if plag_rows else 0.0
    avg_ai = round(sum(r["ai_indicator"] for r in ai_rows) / len(ai_rows), 1) if ai_rows else 0.0
    total_words = sum(r["word_count"] for r in rows)
    lang_counts = {"ar": 0, "en": 0, "mixed": 0}
    for r in rows:
        lang_counts[r["language"]] = lang_counts.get(r["language"], 0) + 1

    return {
        "total_scans": total_scans,
        "plagiarism_scans": len(plag_rows),
        "ai_scans": len(ai_rows),
        "combined_scans": combined_count,
        "average_similarity": avg_sim,
        "average_ai_indicator": avg_ai,
        "total_words_analyzed": total_words,
        "internal_repository_count": repo_count,
        "languages": lang_counts,
    }


@app.get("/api/settings")
def get_settings(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return {"settings": _get_user_settings(user["username"])}


@app.put("/api/settings")
def update_settings(
    body: SettingsUpdateRequest,
    request: Request,
    user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    payload = body.model_dump()
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO app_settings (username, settings_json, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(username) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at
            """,
            (user["username"], json.dumps(payload, ensure_ascii=False), utc_now_iso()),
        )
    ip = request.client.host if request.client else "unknown"
    record_audit_log(user["username"], "SETTINGS_UPDATED", "settings", details="Updated default scan exclusions/sources", ip_address=ip)
    return {"settings": payload}


@app.get("/api/audit-logs")
def get_audit_logs(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    with db_session() as conn:
        rows = conn.execute(
            "SELECT id, username, action, resource_type, resource_id, details, ip_address, created_at FROM audit_logs ORDER BY id DESC LIMIT 80"
        ).fetchall()
    return {"logs": [dict(r) for r in rows]}


@app.get("/api/benchmarks")
def get_benchmarks(user: dict[str, Any] = Depends(get_current_user)) -> dict[str, Any]:
    return run_scientific_benchmarks()


# ---------- Serve Built React SPA in Production ----------

if FRONTEND_DIST_DIR.exists():
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str) -> FileResponse:
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = FRONTEND_DIST_DIR / full_path
        if candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST_DIR / "index.html"))
