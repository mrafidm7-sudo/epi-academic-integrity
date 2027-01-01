"""Printable Academic PDF Report Generator for EPI — Electronic Plagiarism & Integrity.

Supports full Arabic RTL shaping (via arabic-reshaper + python-bidi + DejaVuSans)
and English LTR Turnitin-style structured reports.
"""
from __future__ import annotations

import io
import os
import re
from typing import Any

import arabic_reshaper
from bidi.algorithm import get_display
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

ARABIC_RE = re.compile(r"[\u0600-\u06FF]")
FONT_REGULAR = "DejaVuSans"
FONT_BOLD = "DejaVuSans-Bold"
_FONTS_REGISTERED = False


def _register_fonts() -> None:
    global _FONTS_REGISTERED
    if _FONTS_REGISTERED:
        return
    reg_paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/dejavu/DejaVuSans.ttf",
    ]
    bold_paths = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
    ]
    reg = next((p for p in reg_paths if os.path.exists(p)), None)
    bold = next((p for p in bold_paths if os.path.exists(p)), None)
    if reg:
        pdfmetrics.registerFont(TTFont(FONT_REGULAR, reg))
        pdfmetrics.registerFont(TTFont(FONT_BOLD, bold or reg))
        _FONTS_REGISTERED = True


def _shape(text: str) -> str:
    if not text:
        return ""
    s = str(text)
    if ARABIC_RE.search(s):
        try:
            reshaped = arabic_reshaper.reshape(s)
            return get_display(reshaped)
        except Exception:
            return s
    return s


def _esc(text: str) -> str:
    return (
        str(text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def generate_pdf_report(scan_record: dict[str, Any], ui_lang: str = "ar") -> bytes:
    _register_fonts()
    report = scan_record["report"]
    is_ar = ui_lang == "ar"
    font_name = FONT_REGULAR if _FONTS_REGISTERED else "Helvetica"
    bold_name = FONT_BOLD if _FONTS_REGISTERED else "Helvetica-Bold"
    align = TA_RIGHT if is_ar else TA_LEFT

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"EPI Academic Integrity Report - {scan_record['paper_title']}",
        author="EPI - Developed by Dr. Mohammed Rafid",
    )

    styles = getSampleStyleSheet()
    style_title = ParagraphStyle("EPITitle", parent=styles["Normal"], fontName=bold_name, fontSize=18, leading=24, textColor=colors.HexColor("#FFFFFF"), alignment=align)
    style_sub = ParagraphStyle("EPISub", parent=styles["Normal"], fontName=font_name, fontSize=10, leading=14, textColor=colors.HexColor("#CBD5E1"), alignment=align)
    style_h2 = ParagraphStyle("EPIH2", parent=styles["Normal"], fontName=bold_name, fontSize=12.5, leading=18, textColor=colors.HexColor("#181B20"), spaceBefore=10, spaceAfter=5, alignment=align)
    style_body = ParagraphStyle("EPIBody", parent=styles["Normal"], fontName=font_name, fontSize=9.2, leading=14, textColor=colors.HexColor("#1F2937"), alignment=align)
    style_small = ParagraphStyle("EPISmall", parent=styles["Normal"], fontName=font_name, fontSize=8, leading=12, textColor=colors.HexColor("#4B5563"), alignment=align)

    story: list[Any] = []

    # 1. Executive Header Banner (Dark Charcoal Graphite)
    if scan_record["scan_mode"] == "combined":
        mode_label = (
            "تقرير فحص شامل: الاستلال الأكاديمي وكشف الذكاء الاصطناعي"
            if is_ar
            else "Unified Academic Integrity Report: Plagiarism & AI Detection"
        )
    elif scan_record["scan_mode"] == "plagiarism":
        mode_label = "تقرير فحص الاستلال والتشابه الأكاديمي" if is_ar else "Academic Plagiarism & Similarity Report"
    else:
        mode_label = "تقرير فحص احتمالية استخدام الذكاء الاصطناعي" if is_ar else "AI Content Detection Analysis Report"

    header_data = [
        [Paragraph(_esc(_shape("EPI — Electronic Plagiarism & Integrity")), style_title)],
        [Paragraph(_esc(_shape(mode_label)), style_sub)],
        [Paragraph(_esc(_shape("Developed by Dr. Mohammed Rafid | Academic Integrity Through Intelligent Technology")), style_sub)],
    ]
    header_tbl = Table(header_data, colWidths=[178 * mm])
    header_tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#181B20")),
                ("LEFTPADDING", (0, 0), (-1, -1), 12),
                ("RIGHTPADDING", (0, 0), (-1, -1), 12),
                ("TOPPADDING", (0, 0), (0, 0), 10),
                ("BOTTOMPADDING", (0, -1), (-1, -1), 10),
            ]
        )
    )
    story.append(header_tbl)
    story.append(Spacer(1, 6 * mm))

    # 2. Paper Metadata Table
    meta_rows = [
        [_shape("عنوان البحث" if is_ar else "Paper Title"), _shape(scan_record["paper_title"])],
        [_shape("اسم الباحث" if is_ar else "Researcher"), _shape(scan_record["researcher_name"])],
        [_shape("تاريخ الفحص" if is_ar else "Scan Date"), scan_record["created_at"][:19].replace("T", " UTC ")],
        [_shape("الملف واللغة" if is_ar else "File & Language"), f"{scan_record['filename']} ({scan_record['language'].upper()})"],
        [_shape("عدد الصفحات / الكلمات" if is_ar else "Pages / Words"), f"{scan_record['page_count']} / {scan_record['word_count']}"],
        [_shape("رقم التقرير المرجعي" if is_ar else "Report ID"), scan_record["id"]],
    ]
    meta_tbl = Table(meta_rows, colWidths=[52 * mm, 126 * mm])
    meta_tbl.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (0, -1), bold_name),
                ("FONTNAME", (1, 0), (1, -1), font_name),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F3F5")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#111827")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1D5DB")),
                ("ALIGN", (0, 0), (-1, -1), "RIGHT" if is_ar else "LEFT"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    story.append(meta_tbl)
    story.append(Spacer(1, 5 * mm))

    # 3. Three Independent Key Indicators
    indicators = report.get("indicators", {})
    sim_val = f"{indicators['similarity_index']}%" if indicators.get("similarity_index") is not None else "—"
    ai_val = f"{indicators['ai_detection_indicator']}%" if indicators.get("ai_detection_indicator") is not None else "—"
    unmatched_val = f"{indicators['unmatched_text_indicator']}%" if indicators.get("unmatched_text_indicator") is not None else "—"

    kpi_rows = [
        [
            _shape("نسبة التشابه والاستلال\nSimilarity Index" if is_ar else "Similarity Index"),
            _shape("مؤشر الذكاء الاصطناعي\nAI Detection Indicator" if is_ar else "AI Detection Indicator"),
            _shape("مؤشر النص غير المطابق\nUnmatched Text" if is_ar else "Unmatched Text Indicator"),
        ],
        [sim_val, ai_val, unmatched_val],
    ]
    kpi_tbl = Table(kpi_rows, colWidths=[59 * mm, 59 * mm, 60 * mm])
    kpi_tbl.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, 0), bold_name),
                ("FONTNAME", (0, 1), (-1, 1), bold_name),
                ("FONTSIZE", (0, 0), (-1, 0), 8.5),
                ("FONTSIZE", (0, 1), (-1, 1), 17),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#FEF2F2")),
                ("TEXTCOLOR", (0, 1), (0, 1), colors.HexColor("#B91C1C")),
                ("BACKGROUND", (1, 0), (1, -1), colors.HexColor("#ECFEFF")),
                ("TEXTCOLOR", (1, 1), (1, 1), colors.HexColor("#0E7490")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
                ("TEXTCOLOR", (2, 1), (2, 1), colors.HexColor("#334155")),
                ("BOX", (0, 0), (-1, -1), 0.8, colors.HexColor("#CBD5E1")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(kpi_tbl)
    story.append(Spacer(1, 3 * mm))

    disclaimer = indicators.get("unmatched_disclaimer_ar" if is_ar else "unmatched_disclaimer_en", "")
    if disclaimer:
        story.append(Paragraph(_esc(_shape(disclaimer)), style_small))
    story.append(Spacer(1, 4 * mm))

    # 4. Mode-specific Detailed Sections (Combined includes BOTH!)
    include_plag = scan_record["scan_mode"] in {"plagiarism", "combined"}
    include_ai = scan_record["scan_mode"] in {"ai", "combined"}

    if include_plag:
        # Similarity Classification Breakdown
        br = report.get("similarity_breakdown", {})
        story.append(Paragraph(_esc(_shape("توزيع تصنيف التشابه" if is_ar else "Similarity Classification Breakdown")), style_h2))
        br_rows = [
            [
                _shape("استلال حرفي (Exact)" if is_ar else "Exact Verbatim"),
                _shape("تشابه جزئي (Partial)" if is_ar else "Partial Modified"),
                _shape("تشابه دلالي (Semantic)" if is_ar else "Semantic"),
                _shape("إعادة صياغة (Paraphrase)" if is_ar else "Paraphrased"),
            ],
            [f"{br.get('exact', 0)}%", f"{br.get('partial', 0)}%", f"{br.get('semantic', 0)}%", f"{br.get('paraphrase', 0)}%"],
        ]
        br_tbl = Table(br_rows, colWidths=[44.5 * mm] * 4)
        br_tbl.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), bold_name),
                    ("FONTSIZE", (0, 0), (-1, 0), 8),
                    ("FONTSIZE", (0, 1), (-1, 1), 11),
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F3F4F6")),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D1D5DB")),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        story.append(br_tbl)

        # Matched Sources Table
        sources = report.get("sources", [])
        story.append(Paragraph(_esc(_shape("قائمة المصادر المكتشفة والروابط" if is_ar else "Detected Sources & Original Links")), style_h2))
        if sources:
            src_rows = [
                [
                    "#",
                    _shape("المصدر والرابط" if is_ar else "Source & URL"),
                    _shape("المزوّد" if is_ar else "Provider"),
                    "%",
                ]
            ]
            for s in sources[:15]:
                src_label = f"{_shape(s['title'][:85])}\n{s['url'][:75]}"
                src_rows.append([str(s["rank"]), Paragraph(_esc(src_label).replace("\n", "<br/>"), style_small), s["provider"], f"{s['similarity_percent']}%"])
            src_tbl = Table(src_rows, colWidths=[10 * mm, 114 * mm, 36 * mm, 18 * mm])
            src_tbl.setStyle(
                TableStyle(
                    [
                        ("FONTNAME", (0, 0), (-1, 0), bold_name),
                        ("FONTNAME", (1, 1), (-1, -1), font_name),
                        ("FONTSIZE", (0, 0), (-1, -1), 8),
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1F2937")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D1D5DB")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("TOPPADDING", (0, 0), (-1, -1), 4),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                    ]
                )
            )
            story.append(src_tbl)
        else:
            story.append(
                Paragraph(
                    _esc(_shape("لم تُكتشف مقاطع متشابهة تتجاوز الحد الأدنى ضمن المصادر المتاحة." if is_ar else "No matching passages exceeding the threshold were detected across queried sources.")),
                    style_body,
                )
            )

        # Highlighted Excerpts Comparison
        matches = report.get("matches", [])
        if matches:
            story.append(Paragraph(_esc(_shape("المقاطع المتشابهة ومقارنتها بالنص الأصلي" if is_ar else "Matched Passages & Side-by-Side Excerpts")), style_h2))
            for m in matches[:12]:
                tag = f"[{m['source_rank']}] {m['match_type'].upper()} ({m['similarity_score']}%) — {m['source_provider']}"
                story.append(Paragraph(f"<b>{_esc(tag)}</b>", style_small))
                story.append(Paragraph(_esc(_shape(m["matched_text"][:320])), style_body))
                story.append(Spacer(1, 2 * mm))

        # Restricted / Inaccessible Sources Disclosure (Section 7 Item 17)
        audit = report.get("source_access_audit", [])
        if audit:
            story.append(Paragraph(_esc(_shape("بيان تغطية المصادر والمصادر غير المتاح نصها الكامل" if is_ar else "Source Coverage & Restricted Full-Text Disclosure")), style_h2))
            for a in audit:
                note = a["note_ar"] if is_ar else a["note_en"]
                story.append(Paragraph(f"<b>{_esc(a['provider'])}</b> ({_esc(a['access_level'])}): {_esc(_shape(note))}", style_small))

    if include_ai:
        # AI Detection Detailed Report
        ai_data = report.get("ai_analysis", {})
        story.append(Spacer(1, 4 * mm))
        story.append(Paragraph(_esc(_shape("ملخص تحليل الذكاء الاصطناعي" if is_ar else "AI Content Analysis Summary")), style_h2))
        story.append(Paragraph(_esc(_shape(ai_data.get("summary_ar" if is_ar else "summary_en", ""))), style_body))
        story.append(Spacer(1, 3 * mm))

        segments = ai_data.get("segments", [])
        if segments:
            story.append(Paragraph(_esc(_shape("تحليل الفقرات والمقاطع" if is_ar else "Paragraph-Level AI Probability Breakdown")), style_h2))
            seg_rows = [
                [
                    "#",
                    _shape("المقطع النصي" if is_ar else "Passage Excerpt"),
                    _shape("الاحتمالية" if is_ar else "AI Prob."),
                    _shape("التصنيف" if is_ar else "Class"),
                ]
            ]
            for seg in segments[:18]:
                seg_rows.append(
                    [
                        str(seg["index"] + 1),
                        Paragraph(_esc(_shape(seg["text"][:220])), style_small),
                        f"{seg['ai_probability']}%",
                        seg["label"],
                    ]
                )
            seg_tbl = Table(seg_rows, colWidths=[10 * mm, 122 * mm, 22 * mm, 24 * mm])
            seg_tbl.setStyle(
                TableStyle(
                    [
                        ("FONTNAME", (0, 0), (-1, 0), bold_name),
                        ("FONTNAME", (0, 1), (-1, -1), font_name),
                        ("FONTSIZE", (0, 0), (-1, -1), 8),
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E7490")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ]
                )
            )
            story.append(seg_tbl)

    # 5. Applied Exclusions Footer
    excl = report.get("exclusions", {})
    story.append(Spacer(1, 4 * mm))
    excl_line = (
        f"Exclusions Applied — Exclude References: {excl.get('exclude_references')} | "
        f"Exclude Direct Quotes: {excl.get('exclude_quotes')} | Min Match Words: {excl.get('min_match_words')}"
    )
    story.append(Paragraph(_esc(excl_line), style_small))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph(_esc("EPI — Electronic Plagiarism & Integrity | Developed by Dr. Mohammed Rafid"), style_small))

    doc.build(story)
    return buffer.getvalue()
