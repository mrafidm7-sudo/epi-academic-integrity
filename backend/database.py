"""Database layer for EPI — Electronic Plagiarism & Integrity.

Uses SQLite by default for zero-cost local/cloud operation, with an equivalent
PostgreSQL + pgvector schema provided in `backend/postgres_schema.sql`.
"""
from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Generator

from backend.config import (
    DB_PATH,
    DEFAULT_ADMIN_DISPLAY_NAME,
    DEFAULT_ADMIN_PASSWORD_HASH,
    DEFAULT_ADMIN_USERNAME,
)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


@contextmanager
def db_session() -> Generator[sqlite3.Connection, None, None]:
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


DEFAULT_SCAN_SETTINGS: dict[str, Any] = {
    "exclude_references": True,
    "exclude_quotes": True,
    "min_match_words": 6,
    "language": "auto",
    "scan_scope": "comprehensive",
    "include_internal_db": True,
    "sources": {
        "openalex": True,
        "crossref": True,
        "semantic_scholar": True,
        "doaj": True,
        "openaire": True,
        "core": True,
        "arxiv": True,
        "wikipedia": True,
        "internal_db": True,
    },
}


def init_db() -> None:
    with db_session() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                display_name TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'admin',
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS scans (
                id TEXT PRIMARY KEY,
                owner_username TEXT NOT NULL,
                scan_mode TEXT NOT NULL, -- 'plagiarism' | 'ai'
                paper_title TEXT NOT NULL,
                researcher_name TEXT NOT NULL,
                filename TEXT NOT NULL,
                file_type TEXT NOT NULL,
                language TEXT NOT NULL,
                page_count INTEGER NOT NULL DEFAULT 1,
                word_count INTEGER NOT NULL DEFAULT 0,
                char_count INTEGER NOT NULL DEFAULT 0,
                similarity_index REAL,
                ai_indicator REAL,
                unmatched_indicator REAL,
                status TEXT NOT NULL DEFAULT 'completed',
                consent_internal_db INTEGER NOT NULL DEFAULT 0,
                settings_json TEXT NOT NULL,
                raw_text TEXT NOT NULL,
                report_json TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS internal_repository (
                id TEXT PRIMARY KEY,
                scan_id TEXT,
                paper_title TEXT NOT NULL,
                researcher_name TEXT NOT NULL,
                language TEXT NOT NULL,
                word_count INTEGER NOT NULL DEFAULT 0,
                content_text TEXT NOT NULL,
                consent_granted_by TEXT NOT NULL,
                consent_granted_at TEXT NOT NULL,
                FOREIGN KEY (scan_id) REFERENCES scans(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                username TEXT PRIMARY KEY,
                settings_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL,
                action TEXT NOT NULL,
                resource_type TEXT NOT NULL,
                resource_id TEXT,
                details TEXT,
                ip_address TEXT,
                created_at TEXT NOT NULL
            );
            """
        )

        # Seed default authorized user if not present
        now = utc_now_iso()
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?)",
            (DEFAULT_ADMIN_USERNAME,),
        ).fetchone()
        if not existing:
            conn.execute(
                """
                INSERT INTO users (username, display_name, role, password_hash, created_at, updated_at)
                VALUES (?, ?, 'admin', ?, ?, ?)
                """,
                (
                    DEFAULT_ADMIN_USERNAME,
                    DEFAULT_ADMIN_DISPLAY_NAME,
                    DEFAULT_ADMIN_PASSWORD_HASH,
                    now,
                    now,
                ),
            )

        # Seed default settings for admin
        existing_settings = conn.execute(
            "SELECT username FROM app_settings WHERE username = ?",
            (DEFAULT_ADMIN_USERNAME,),
        ).fetchone()
        if not existing_settings:
            conn.execute(
                "INSERT INTO app_settings (username, settings_json, updated_at) VALUES (?, ?, ?)",
                (DEFAULT_ADMIN_USERNAME, json.dumps(DEFAULT_SCAN_SETTINGS, ensure_ascii=False), now),
            )


def record_audit_log(
    username: str,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    details: str | None = None,
    ip_address: str | None = None,
) -> None:
    with db_session() as conn:
        conn.execute(
            """
            INSERT INTO audit_logs (username, action, resource_type, resource_id, details, ip_address, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (username, action, resource_type, resource_id, details, ip_address, utc_now_iso()),
        )
