"""Authentication & Security Gate for EPI — Electronic Plagiarism & Integrity."""
from __future__ import annotations

import base64
import binascii
import hashlib
import hmac
import json
import secrets
import time
from typing import Any

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.config import EPI_SECRET_KEY, EPI_TOKEN_TTL_SECONDS
from backend.database import db_session, utc_now_iso

security_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str, salt: str | None = None, iterations: int = 200_000) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations)
    return f"pbkdf2_sha256${iterations}${salt}${binascii.hexlify(dk).decode()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, iter_str, salt, expected_hex = stored_hash.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), iterations)
        computed_hex = binascii.hexlify(dk).decode()
        return hmac.compare_digest(computed_hex, expected_hex)
    except Exception:
        return False


def create_access_token(username: str, display_name: str, role: str) -> str:
    header = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "EPI"}).encode()).rstrip(b"=").decode()
    now = int(time.time())
    payload_dict = {
        "sub": username,
        "name": display_name,
        "role": role,
        "iat": now,
        "exp": now + EPI_TOKEN_TTL_SECONDS,
    }
    payload = base64.urlsafe_b64encode(json.dumps(payload_dict).encode()).rstrip(b"=").decode()
    signing_input = f"{header}.{payload}".encode("utf-8")
    sig = hmac.new(EPI_SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).rstrip(b"=").decode()
    return f"{header}.{payload}.{sig_b64}"


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Malformed token")
        header, payload, sig_b64 = parts
        signing_input = f"{header}.{payload}".encode("utf-8")
        expected_sig = hmac.new(EPI_SECRET_KEY.encode("utf-8"), signing_input, hashlib.sha256).digest()
        expected_b64 = base64.urlsafe_b64encode(expected_sig).rstrip(b"=").decode()
        if not hmac.compare_digest(sig_b64, expected_b64):
            raise ValueError("Invalid signature")
        padded = payload + "=" * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if int(data.get("exp", 0)) < int(time.time()):
            raise ValueError("Token expired")
        return data
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="جلسة الدخول غير صالحة أو منتهية الصلاحية / Invalid or expired session token",
        ) from exc


def authenticate_user(username: str, password: str) -> dict[str, Any] | None:
    cleaned = username.strip()
    with db_session() as conn:
        row = conn.execute(
            "SELECT username, display_name, role, password_hash FROM users WHERE LOWER(username) = LOWER(?)",
            (cleaned,),
        ).fetchone()
        if not row:
            return None
        if not verify_password(password, row["password_hash"]):
            return None
        return {
            "username": row["username"],
            "display_name": row["display_name"],
            "role": row["role"],
        }


def update_user_password(username: str, current_password: str, new_password: str) -> bool:
    with db_session() as conn:
        row = conn.execute(
            "SELECT password_hash FROM users WHERE LOWER(username) = LOWER(?)",
            (username,),
        ).fetchone()
        if not row or not verify_password(current_password, row["password_hash"]):
            return False
        new_hash = hash_password(new_password)
        conn.execute(
            "UPDATE users SET password_hash = ?, updated_at = ? WHERE LOWER(username) = LOWER(?)",
            (new_hash, utc_now_iso(), username),
        )
        return True


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(security_scheme),
) -> dict[str, Any]:
    token: str | None = None
    if credentials and credentials.credentials:
        token = credentials.credentials
    elif "token" in request.query_params:
        token = request.query_params["token"]
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="يجب تسجيل الدخول للوصول إلى منصة EPI / Authentication required",
        )
    payload = decode_access_token(token)
    return {
        "username": payload["sub"],
        "display_name": payload["name"],
        "role": payload.get("role", "admin"),
    }
