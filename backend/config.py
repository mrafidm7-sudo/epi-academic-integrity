"""Central configuration for EPI — Electronic Plagiarism & Integrity.

Developed by Dr. Mohammed Rafid.
"""
from __future__ import annotations

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.getenv("EPI_DATA_DIR", str(BASE_DIR / "data")))
UPLOAD_DIR = DATA_DIR / "uploads"
DB_PATH = Path(os.getenv("EPI_DB_PATH", str(DATA_DIR / "epi.db")))
FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"

DATA_DIR.mkdir(parents=True, exist_ok=True)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

# Security configuration — credentials are verified via PBKDF2-HMAC-SHA256 hash.
# Plaintext passwords are never stored in source code or the database.
EPI_SECRET_KEY = os.getenv(
    "EPI_SECRET_KEY",
    "epi-academic-integrity-dr-mohammed-rafid-session-key-v1",
)
# Persistent session: stays logged in across browser/app closes until explicit user sign-out
EPI_TOKEN_TTL_SECONDS = int(os.getenv("EPI_TOKEN_TTL_SECONDS", str(60 * 60 * 24 * 365)))

DEFAULT_ADMIN_USERNAME = os.getenv("EPI_ADMIN_USERNAME", "Dr. MOHAMMED RAFID")
DEFAULT_ADMIN_DISPLAY_NAME = os.getenv("EPI_ADMIN_DISPLAY_NAME", "Dr. Mohammed Rafid")
DEFAULT_ADMIN_PASSWORD_HASH = os.getenv(
    "EPI_ADMIN_PASSWORD_HASH",
    "pbkdf2_sha256$200000$epi_rafid_salt_v1_2026$56e8b91c346b09a5670ba3d581046eec9b330177606aeb2e81b2ffd7532586fd",
)

# Optional free API keys (the platform operates without any paid subscriptions)
CORE_API_KEY = os.getenv("CORE_API_KEY", "").strip()
SEMANTIC_SCHOLAR_API_KEY = os.getenv("SEMANTIC_SCHOLAR_API_KEY", "").strip()
OPENALEX_MAILTO = os.getenv("OPENALEX_MAILTO", "contact@epi-integrity.org").strip()

# HTTP timeout for external free academic APIs (seconds)
ACADEMIC_API_TIMEOUT = float(os.getenv("EPI_API_TIMEOUT", "10.0"))

# Platform official metadata
PLATFORM_IDENTITY = {
    "acronym": "EPI",
    "english_name": "Electronic Plagiarism & Integrity",
    "arabic_name": "الاستلال الإلكتروني",
    "arabic_subtitle": "نظام الاستلال الإلكتروني والتحقق من الأصالة الأكاديمية",
    "developer": "Developed by Dr. Mohammed Rafid",
    "developer_ar": "تطوير د. محمد رافد (Dr. Mohammed Rafid)",
    "slogan": "Academic Integrity Through Intelligent Technology",
    "version": "1.0.0",
    "license": "Open Source / Free Academic Access",
}
