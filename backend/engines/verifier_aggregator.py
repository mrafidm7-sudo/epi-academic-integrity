"""Engine 7: Verification, Deduplication, and Report Aggregation Engine (محرك التحقق وتجميع النتائج).

Resolves overlapping spans across Engines 1-4 so no text is ever double-counted,
enforces exclusion rules (references, direct quotes, min word length), ranks
sources with Turnitin-style color assignments, and computes the three independent
indices: Similarity Index, AI Detection Indicator, and Unmatched Text Indicator.
"""
from __future__ import annotations

from dataclasses import asdict
from typing import Any

from backend.document_parser import (
    ParsedDocument,
    build_excluded_ranges,
    is_span_excluded,
)
from backend.engines.academic_search import AcademicSearchEngine, CandidateSource
from backend.engines.ai_detector import AIDetectionEngine
from backend.engines.exact_match import ExactMatchEngine, RawMatch
from backend.engines.paraphrase_engine import ParaphraseEngine
from backend.engines.partial_match import PartialMatchEngine
from backend.engines.semantic_match import SemanticMatchEngine
from backend.engines.text_utils import (
    split_sentences_with_spans,
    tokenize_with_spans,
)

# Academic Turnitin-inspired distinct highlight palette (high contrast, color-blind aware)
SOURCE_COLORS = [
    "#C81E3A",  # Crimson Red
    "#B45309",  # Academic Amber
    "#1D4ED8",  # Cobalt Blue
    "#0F766E",  # Deep Teal
    "#C2410C",  # Terracotta
    "#4338CA",  # Indigo Slate
    "#9F1239",  # Burgundy
    "#0369A1",  # Cerulean
    "#854D0E",  # Ochre
    "#3F6212",  # Olive Moss
]

MATCH_PRIORITY = {
    "exact": 4,
    "partial": 3,
    "paraphrase": 2,
    "semantic": 1,
}


class VerifierAggregatorEngine:
    """Coordinates all EPI engines and compiles verified, transparent academic reports."""

    ENGINE_NAME = "VerifierAggregatorEngine"

    def __init__(self) -> None:
        self.exact_engine = ExactMatchEngine()
        self.partial_engine = PartialMatchEngine()
        self.semantic_engine = SemanticMatchEngine()
        self.paraphrase_engine = ParaphraseEngine()
        self.search_engine = AcademicSearchEngine()
        self.ai_engine = AIDetectionEngine()

    async def run_plagiarism_scan(
        self,
        doc: ParsedDocument,
        paper_title: str,
        researcher_name: str,
        settings: dict[str, Any],
        exclude_scan_id: str | None = None,
    ) -> dict[str, Any]:
        exclude_references = bool(settings.get("exclude_references", True))
        exclude_quotes = bool(settings.get("exclude_quotes", True))
        min_words = max(4, int(settings.get("min_match_words", 6)))
        scan_scope = str(settings.get("scan_scope", "comprehensive"))
        sources_cfg = dict(settings.get("sources") or {})
        if not settings.get("include_internal_db", True):
            sources_cfg["internal_db"] = False

        lang = doc.language if settings.get("language", "auto") == "auto" else str(settings["language"])

        excluded_ranges = build_excluded_ranges(
            doc,
            exclude_references=exclude_references,
            exclude_quotes=exclude_quotes,
        )

        # Effective text for search queries (respecting reference exclusion)
        search_text = doc.body_text if (exclude_references and doc.body_text) else doc.raw_text

        # Step 1: Engine 5 — Retrieve candidate academic & web sources
        search_result = await self.search_engine.search(
            doc_text=search_text,
            paper_title=paper_title,
            language=lang,
            enabled_sources=sources_cfg,
            scan_scope=scan_scope,
            exclude_scan_id=exclude_scan_id,
        )

        source_map: dict[str, CandidateSource] = {c.source_id: c for c in search_result.candidates}

        # Step 2: Tokenize & segment full document
        doc_tokens = tokenize_with_spans(doc.raw_text)
        doc_sentences = split_sentences_with_spans(doc.raw_text)

        # Calculate eligible character/word count (after applying exclusions)
        eligible_tokens = [
            t for t in doc_tokens if not is_span_excluded(t.start, t.end, excluded_ranges)
        ]
        total_eligible_words = max(1, len(eligible_tokens))

        # Step 3: Run Engines 1-4 against every candidate source
        all_raw_matches: list[RawMatch] = []
        for cand in search_result.candidates:
            all_raw_matches.extend(
                self.exact_engine.compare(doc.raw_text, doc_tokens, cand.source_id, cand.text, min_words=min_words)
            )
            all_raw_matches.extend(
                self.partial_engine.compare(doc_sentences, cand.source_id, cand.text, min_words=min_words)
            )
            all_raw_matches.extend(
                self.paraphrase_engine.compare(doc_sentences, cand.source_id, cand.text, min_words=min_words)
            )
            all_raw_matches.extend(
                self.semantic_engine.compare(doc_sentences, cand.source_id, cand.text, min_words=min_words)
            )

        # Step 4: Filter out matches falling inside excluded spans (references / direct quotes)
        filtered = [
            m
            for m in all_raw_matches
            if m.word_count >= min_words and not is_span_excluded(m.start, m.end, excluded_ranges)
        ]

        # Step 5: Resolve overlaps — higher match priority & score wins so no word is double-counted
        filtered.sort(
            key=lambda m: (
                MATCH_PRIORITY.get(m.match_type, 0),
                m.similarity_score,
                m.word_count,
            ),
            reverse=True,
        )

        verified_matches: list[RawMatch] = []
        for cand_m in filtered:
            if not self._overlaps_existing(cand_m, verified_matches):
                verified_matches.append(cand_m)

        verified_matches.sort(key=lambda m: m.start)

        # Step 6: Aggregate source statistics & assign distinct colors
        source_word_totals: dict[str, int] = {}
        source_match_counts: dict[str, int] = {}
        source_types: dict[str, set[str]] = {}
        for m in verified_matches:
            source_word_totals[m.source_id] = source_word_totals.get(m.source_id, 0) + m.word_count
            source_match_counts[m.source_id] = source_match_counts.get(m.source_id, 0) + 1
            source_types.setdefault(m.source_id, set()).add(m.match_type)

        ranked_source_ids = sorted(
            source_word_totals.keys(),
            key=lambda sid: source_word_totals[sid],
            reverse=True,
        )

        source_rank_map: dict[str, int] = {}
        source_color_map: dict[str, str] = {}
        sources_summary: list[dict[str, Any]] = []

        for idx, sid in enumerate(ranked_source_ids, start=1):
            cand = source_map[sid]
            color = SOURCE_COLORS[(idx - 1) % len(SOURCE_COLORS)]
            source_rank_map[sid] = idx
            source_color_map[sid] = color
            pct = round(min(100.0, (source_word_totals[sid] / total_eligible_words) * 100.0), 1)
            sources_summary.append(
                {
                    "rank": idx,
                    "source_id": sid,
                    "title": cand.title,
                    "authors": cand.authors,
                    "year": cand.year,
                    "url": cand.url,
                    "doi": cand.doi,
                    "provider": cand.provider,
                    "category": cand.source_category,
                    "access_level": cand.access_level,
                    "color": color,
                    "matched_words": source_word_totals[sid],
                    "match_count": source_match_counts[sid],
                    "similarity_percent": pct,
                    "match_types": sorted(source_types.get(sid, set())),
                }
            )

        # Compute exact non-overlapping matched word count
        matched_words_total = min(
            total_eligible_words,
            sum(m.word_count for m in verified_matches),
        )
        similarity_index = round((matched_words_total / total_eligible_words) * 100.0, 1)
        unmatched_indicator = round(max(0.0, 100.0 - similarity_index), 1)

        # Breakdown by similarity classification
        breakdown = {"exact": 0.0, "partial": 0.0, "semantic": 0.0, "paraphrase": 0.0}
        type_words = {"exact": 0, "partial": 0, "semantic": 0, "paraphrase": 0}
        for m in verified_matches:
            type_words[m.match_type] = type_words.get(m.match_type, 0) + m.word_count
        for k, w in type_words.items():
            breakdown[k] = round((w / total_eligible_words) * 100.0, 1)

        serialized_matches = [
            {
                "id": f"m-{idx}",
                "source_rank": source_rank_map[m.source_id],
                "source_id": m.source_id,
                "source_title": source_map[m.source_id].title,
                "source_url": source_map[m.source_id].url,
                "source_provider": source_map[m.source_id].provider,
                "color": source_color_map[m.source_id],
                "start": m.start,
                "end": m.end,
                "matched_text": m.matched_text,
                "source_excerpt": m.source_excerpt,
                "match_type": m.match_type,
                "similarity_score": round(m.similarity_score * 100.0, 1),
                "word_count": m.word_count,
                "engine": m.engine_name,
            }
            for idx, m in enumerate(verified_matches, start=1)
        ]

        exclusions_applied = {
            "exclude_references": exclude_references,
            "references_detected": doc.references_start_offset is not None,
            "exclude_quotes": exclude_quotes,
            "quotes_detected_count": len(doc.quote_spans),
            "min_match_words": min_words,
            "scan_scope": scan_scope,
            "excluded_words_count": max(0, len(doc_tokens) - len(eligible_tokens)),
            "eligible_words_checked": total_eligible_words,
        }

        return {
            "scan_mode": "plagiarism",
            "paper_title": paper_title,
            "researcher_name": researcher_name,
            "language": lang,
            "page_count": doc.page_count,
            "word_count": doc.word_count,
            "char_count": doc.char_count,
            "ocr_used": doc.ocr_used,
            "headings": doc.headings,
            "warnings": doc.warnings,
            "indicators": {
                "similarity_index": similarity_index,
                "ai_detection_indicator": None,
                "unmatched_text_indicator": unmatched_indicator,
                "unmatched_disclaimer_ar": (
                    "مؤشر النص غير المطابق يمثل نسبة النص التي لم يُكتشف لها تطابق ضمن المصادر المفتوحة "
                    "التي تمكّن النظام من فحصها، ولا يجوز اعتباره إثباتاً للأصالة المطلقة."
                ),
                "unmatched_disclaimer_en": (
                    "The Unmatched Text Indicator reflects the share of text with no detected match across "
                    "the accessible sources queried; it must not be treated as proof of absolute originality."
                ),
            },
            "similarity_breakdown": breakdown,
            "sources": sources_summary,
            "matches": serialized_matches,
            "exclusions": exclusions_applied,
            "source_access_audit": [asdict(a) for a in search_result.access_audit],
            "queries_used": search_result.queries_used,
            "engines_executed": [
                "ExactMatchEngine (محرك الاستلال الحرفي)",
                "PartialMatchEngine (محرك التشابه الجزئي)",
                "SemanticMatchEngine (محرك التشابه الدلالي)",
                "ParaphraseEngine (محرك إعادة الصياغة)",
                "AcademicSearchEngine (محرك البحث الأكاديمي)",
                "VerifierAggregatorEngine (محرك التحقق وتجميع النتائج)",
            ],
        }

    def run_ai_scan(
        self,
        doc: ParsedDocument,
        paper_title: str,
        researcher_name: str,
        settings: dict[str, Any],
    ) -> dict[str, Any]:
        exclude_references = bool(settings.get("exclude_references", True))
        lang = doc.language if settings.get("language", "auto") == "auto" else str(settings["language"])
        target_text = doc.body_text if (exclude_references and doc.body_text) else doc.raw_text

        ai_result = self.ai_engine.analyze(target_text, language=lang)

        return {
            "scan_mode": "ai",
            "paper_title": paper_title,
            "researcher_name": researcher_name,
            "language": lang,
            "page_count": doc.page_count,
            "word_count": doc.word_count,
            "char_count": doc.char_count,
            "ocr_used": doc.ocr_used,
            "headings": doc.headings,
            "warnings": doc.warnings,
            "indicators": {
                "similarity_index": None,
                "ai_detection_indicator": ai_result["ai_indicator"],
                "unmatched_text_indicator": ai_result["human_indicator"],
                "unmatched_disclaimer_ar": ai_result["disclaimer_ar"],
                "unmatched_disclaimer_en": ai_result["disclaimer_en"],
            },
            "ai_analysis": ai_result,
            "exclusions": {
                "exclude_references": exclude_references,
                "references_detected": doc.references_start_offset is not None,
                "exclude_quotes": False,
                "min_match_words": None,
                "scan_scope": "ai_independent",
            },
            "engines_executed": [
                "AIDetectionEngine (محرك كشف الذكاء الاصطناعي المستقل)",
                "VerifierAggregatorEngine (محرك التحقق وتجميع النتائج)",
            ],
        }

    async def run_combined_scan(
        self,
        doc: ParsedDocument,
        paper_title: str,
        researcher_name: str,
        settings: dict[str, Any],
        exclude_scan_id: str | None = None,
    ) -> dict[str, Any]:
        """Runs BOTH Plagiarism (Engines 1-5) and AI Detection (Engine 6) into one unified report."""
        plag_report = await self.run_plagiarism_scan(
            doc=doc,
            paper_title=paper_title,
            researcher_name=researcher_name,
            settings=settings,
            exclude_scan_id=exclude_scan_id,
        )
        ai_report = self.run_ai_scan(
            doc=doc,
            paper_title=paper_title,
            researcher_name=researcher_name,
            settings=settings,
        )
        combined = dict(plag_report)
        combined["scan_mode"] = "combined"
        combined["indicators"] = {
            **plag_report["indicators"],
            "ai_detection_indicator": ai_report["indicators"]["ai_detection_indicator"],
        }
        combined["ai_analysis"] = ai_report["ai_analysis"]
        combined["engines_executed"] = [
            *plag_report["engines_executed"][:-1],
            "AIDetectionEngine (محرك كشف الذكاء الاصطناعي المستقل)",
            "VerifierAggregatorEngine (محرك التحقق وتجميع النتائج الموحّد)",
        ]
        return combined

    def _overlaps_existing(self, candidate: RawMatch, existing: list[RawMatch]) -> bool:
        c_len = max(1, candidate.end - candidate.start)
        for ex in existing:
            overlap = max(0, min(candidate.end, ex.end) - max(candidate.start, ex.start))
            if overlap > 0 and (overlap / c_len) >= 0.25:
                return True
        return False
