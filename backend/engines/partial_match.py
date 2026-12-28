"""Engine 2: Partial / Modified Similarity Engine (محرك التشابه الجزئي)."""
from __future__ import annotations

from difflib import SequenceMatcher

from backend.engines.exact_match import RawMatch
from backend.engines.text_utils import ALL_STOPWORDS, SentenceSpan, split_sentences_with_spans


class PartialMatchEngine:
    """Detects modified sentences where words were substituted, inserted, or partially omitted."""

    ENGINE_NAME = "PartialMatchEngine"

    def compare(
        self,
        doc_sentences: list[SentenceSpan],
        source_id: str,
        source_text: str,
        min_words: int = 6,
    ) -> list[RawMatch]:
        src_sentences = split_sentences_with_spans(source_text)
        if not doc_sentences or not src_sentences:
            return []

        src_sets = [
            (
                s,
                s.norm.split(),
                {w for w in s.norm.split() if w not in ALL_STOPWORDS and len(w) >= 2},
            )
            for s in src_sentences
        ]

        matches: list[RawMatch] = []
        for ds in doc_sentences:
            if ds.word_count < max(5, min_words):
                continue
            d_words = ds.norm.split()
            d_content = {w for w in d_words if w not in ALL_STOPWORDS and len(w) >= 2}
            if len(d_content) < 3:
                continue

            best_score = 0.0
            best_src: SentenceSpan | None = None

            for ss, s_words, s_content in src_sets:
                if not s_content:
                    continue
                common = d_content & s_content
                if len(common) < max(3, int(min_words * 0.45)):
                    continue

                # Word-level sequence similarity (catches partial edits & deletions)
                seq_ratio = SequenceMatcher(None, d_words, s_words).ratio()
                # Content-word containment
                containment = len(common) / max(1, min(len(d_content), len(s_content)))
                combined = 0.6 * seq_ratio + 0.4 * containment

                # Partial match window: high overlap, but not identical verbatim (handled by ExactMatchEngine)
                if 0.56 <= combined < 0.96 and seq_ratio >= 0.45 and combined > best_score:
                    best_score = combined
                    best_src = ss

            if best_src is not None:
                matches.append(
                    RawMatch(
                        start=ds.start,
                        end=ds.end,
                        matched_text=ds.text,
                        source_excerpt=best_src.text,
                        source_id=source_id,
                        match_type="partial",
                        similarity_score=round(min(0.95, best_score), 3),
                        word_count=ds.word_count,
                        engine_name=self.ENGINE_NAME,
                    )
                )

        return matches
