-- EPI — Electronic Plagiarism & Integrity
-- Production PostgreSQL + pgvector Schema for University / Institutional Scaling
-- Developed by Dr. Mohammed Rafid

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'researcher',
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scans (
    id UUID PRIMARY KEY,
    owner_username TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    scan_mode TEXT NOT NULL CHECK (scan_mode IN ('plagiarism', 'ai', 'combined')),
    paper_title TEXT NOT NULL,
    researcher_name TEXT NOT NULL,
    filename TEXT NOT NULL,
    file_type TEXT NOT NULL,
    language TEXT NOT NULL,
    page_count INTEGER NOT NULL DEFAULT 1,
    word_count INTEGER NOT NULL DEFAULT 0,
    char_count INTEGER NOT NULL DEFAULT 0,
    similarity_index DOUBLE PRECISION,
    ai_indicator DOUBLE PRECISION,
    unmatched_indicator DOUBLE PRECISION,
    status TEXT NOT NULL DEFAULT 'completed',
    consent_internal_db BOOLEAN NOT NULL DEFAULT FALSE,
    settings_json JSONB NOT NULL,
    raw_text TEXT NOT NULL,
    report_json JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS internal_repository (
    id UUID PRIMARY KEY,
    scan_id UUID REFERENCES scans(id) ON DELETE SET NULL,
    paper_title TEXT NOT NULL,
    researcher_name TEXT NOT NULL,
    language TEXT NOT NULL,
    word_count INTEGER NOT NULL DEFAULT 0,
    content_text TEXT NOT NULL,
    embedding VECTOR(384),
    consent_granted_by TEXT NOT NULL,
    consent_granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_internal_repo_embedding
    ON internal_repository USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE INDEX IF NOT EXISTS idx_internal_repo_trgm
    ON internal_repository USING gin (content_text gin_trgm_ops);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    username TEXT NOT NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id TEXT,
    details TEXT,
    ip_address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
