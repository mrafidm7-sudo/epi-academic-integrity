"""Document ingestion, PDF/Word extraction, optional OCR detection, and academic structure parser."""
from __future__ import annotations

import io
import math
import re
import shutil
from dataclasses import dataclass, field
from typing import Any

from docx import Document as DocxDocument
from pypdf import PdfReader

ARABIC_CHAR_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]")
LATIN_CHAR_RE = re.compile(r"[A-Za-z]")

REFERENCE_HEADING_RE = re.compile(
    r"(?im)^\s*(?:\d+[\.\)]\s*)?(?:"
    r"references|bibliography|works\s+cited|literature\s+cited|sources|"
    r"المراجع|المصادر|المصادر\s+والمراجع|المراجع\s+العربية|قائمة\s+المراجع|قائمة\s+المصادر"
    r")\s*:?\s*$"
)

QUOTE_PATTERNS = [
    re.compile(r'"[^"\n]{15,800}"'),
    re.compile(r"“[^”\n]{15,800}”"),
    re.compile(r"«[^»\n]{15,800}»"),
]

HEADING_LINE_RE = re.compile(
    r"^(?:\d+(?:\.\d+)*[\.\)]?\s+)?(?:abstract|introduction|methodology|methods|results|discussion|conclusion|"
    r"ملخص|المستخلص|المقدمة|منهجية\s+البحث|الإطار\s+النظري|النتائج|المناقشة|الخاتمة|الاستنتاجات|التوصيات|المراجع|المصادر)\b",
    re.IGNORECASE,
)


@dataclass
class ParsedDocument:
    raw_text: str
    body_text: str
    references_text: str
    references_start_offset: int | None
    quote_spans: list[tuple[int, int]]
    headings: list[str]
    language: str  # 'ar' | 'en' | 'mixed'
    page_count: int
    word_count: int
    char_count: int
    file_type: str
    ocr_used: bool = False
    warnings: list[str] = field(default_factory=list)


def detect_language(text: str) -> str:
    ar_count = len(ARABIC_CHAR_RE.findall(text))
    en_count = len(LATIN_CHAR_RE.findall(text))
    total = ar_count + en_count
    if total == 0:
        return "en"
    ar_ratio = ar_count / total
    if ar_ratio >= 0.65:
        return "ar"
    if ar_ratio <= 0.25:
        return "en"
    return "mixed"


def extract_text_from_pdf(data: bytes) -> tuple[str, int, bool, list[str]]:
    warnings: list[str] = []
    ocr_used = False
    reader = PdfReader(io.BytesIO(data))
    page_count = max(len(reader.pages), 1)
    pages_text: list[str] = []
    empty_pages = 0

    for page in reader.pages:
        try:
            txt = page.extract_text() or ""
        except Exception:
            txt = ""
        cleaned = txt.strip()
        if len(cleaned) < 20:
            empty_pages += 1
        pages_text.append(cleaned)

    full_text = "\n\n".join(p for p in pages_text if p)

    # Detect scanned image-based PDF and attempt optional OCR if tesseract is installed
    if empty_pages > 0 and len(full_text) < page_count * 40:
        if shutil.which("tesseract"):
            try:
                import pytesseract  # type: ignore
                from pdf2image import convert_from_bytes  # type: ignore

                images = convert_from_bytes(data)
                ocr_chunks = [pytesseract.image_to_string(img, lang="ara+eng") for img in images]
                ocr_text = "\n\n".join(c.strip() for c in ocr_chunks if c.strip())
                if len(ocr_text) > len(full_text):
                    full_text = ocr_text
                    ocr_used = True
            except Exception:
                warnings.append(
                    "Scanned PDF pages detected; optional OCR fallback could not process embedded images."
                )
        else:
            warnings.append(
                "تم رصد صفحات مصورة داخل ملف PDF؛ يُنصح بتثبيت Tesseract OCR لاستخراج النصوص المصورة بدقة أكبر. / "
                "Image-based PDF pages detected; install Tesseract OCR for full scanned-page extraction."
            )

    return full_text, page_count, ocr_used, warnings


def extract_text_from_docx(data: bytes) -> tuple[str, int, list[str]]:
    warnings: list[str] = []
    doc = DocxDocument(io.BytesIO(data))
    blocks: list[str] = []

    for para in doc.paragraphs:
        t = para.text.strip()
        if t:
            blocks.append(t)

    for table in doc.tables:
        for row in table.rows:
            row_cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if row_cells:
                blocks.append(" | ".join(row_cells))

    full_text = "\n\n".join(blocks)
    words = len(re.findall(r"\S+", full_text))
    page_count = max(1, math.ceil(words / 320))
    return full_text, page_count, warnings


def parse_academic_structure(
    raw_text: str,
    file_type: str,
    page_count: int | None = None,
    ocr_used: bool = False,
    warnings: list[str] | None = None,
) -> ParsedDocument:
    normalized_text = re.sub(r"\r\n?", "\n", raw_text).strip()
    normalized_text = re.sub(r"\n{3,}", "\n\n", normalized_text)

    words = re.findall(r"[\u0600-\u06FF\w]+", normalized_text)
    word_count = len(words)
    char_count = len(normalized_text)
    computed_pages = page_count if page_count and page_count > 0 else max(1, math.ceil(word_count / 320))

    # Detect References / Bibliography section (only if it appears in the latter 60% of the paper)
    references_start_offset: int | None = None
    body_text = normalized_text
    references_text = ""

    min_ref_pos = int(len(normalized_text) * 0.35)
    for match in REFERENCE_HEADING_RE.finditer(normalized_text):
        if match.start() >= min_ref_pos:
            references_start_offset = match.start()
            body_text = normalized_text[: match.start()].strip()
            references_text = normalized_text[match.start() :].strip()
            break

    # Detect direct quotation spans
    quote_spans: list[tuple[int, int]] = []
    for pattern in QUOTE_PATTERNS:
        for m in pattern.finditer(normalized_text):
            quote_spans.append((m.start(), m.end()))
    quote_spans.sort()

    # Extract headings for structural overview
    headings: list[str] = []
    for line in normalized_text.splitlines():
        stripped = line.strip()
        if 3 <= len(stripped) <= 110 and HEADING_LINE_RE.match(stripped):
            headings.append(stripped)

    return ParsedDocument(
        raw_text=normalized_text,
        body_text=body_text,
        references_text=references_text,
        references_start_offset=references_start_offset,
        quote_spans=quote_spans,
        headings=headings[:25],
        language=detect_language(normalized_text),
        page_count=computed_pages,
        word_count=word_count,
        char_count=char_count,
        file_type=file_type,
        ocr_used=ocr_used,
        warnings=list(warnings or []),
    )


def parse_uploaded_file(filename: str, data: bytes) -> ParsedDocument:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        text, pages, ocr_used, warnings = extract_text_from_pdf(data)
        return parse_academic_structure(text, "pdf", pages, ocr_used, warnings)
    if lower.endswith(".docx"):
        text, pages, warnings = extract_text_from_docx(data)
        return parse_academic_structure(text, "docx", pages, False, warnings)
    if lower.endswith(".txt") or lower.endswith(".md"):
        text = data.decode("utf-8", errors="replace")
        return parse_academic_structure(text, "txt")
    raise ValueError(
        "صيغة الملف غير مدعومة. الصيغ المدعومة: PDF وWord (.docx) وTXT / "
        "Unsupported file format. Supported formats: PDF, Word (.docx), TXT."
    )


def build_excluded_ranges(
    doc: ParsedDocument,
    exclude_references: bool = True,
    exclude_quotes: bool = True,
) -> list[tuple[int, int]]:
    ranges: list[tuple[int, int]] = []
    if exclude_references and doc.references_start_offset is not None:
        ranges.append((doc.references_start_offset, len(doc.raw_text)))
    if exclude_quotes:
        ranges.extend(doc.quote_spans)
    if not ranges:
        return []
    ranges.sort()
    merged: list[tuple[int, int]] = [ranges[0]]
    for start, end in ranges[1:]:
        prev_s, prev_e = merged[-1]
        if start <= prev_e:
            merged[-1] = (prev_s, max(prev_e, end))
        else:
            merged.append((start, end))
    return merged


def is_span_excluded(start: int, end: int, excluded_ranges: list[tuple[int, int]]) -> bool:
    span_len = max(1, end - start)
    overlap = 0
    for ex_s, ex_e in excluded_ranges:
        ov = max(0, min(end, ex_e) - max(start, ex_s))
        overlap += ov
    return (overlap / span_len) >= 0.65
