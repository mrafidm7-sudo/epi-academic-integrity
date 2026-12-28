"""Engine 1: Exact Verbatim Plagiarism Detection Engine (محرك الاستلال الحرفي)."""
from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass

from backend.engines.text_utils import TokenSpan, tokenize_with_spans


@dataclass
class RawMatch:
    start: int
    end: int
    matched_text: str
    source_excerpt: str
    source_id: str
    match_type: str  # 'exact' | 'partial' | 'semantic' | 'paraphrase'
    similarity_score: float  # 0.0 - 1.0
    word_count: int
    engine_name: str


class ExactMatchEngine:
    """Finds verbatim word-sequence matches using normalized n-gram shingling and span extension."""

    ENGINE_NAME = "ExactMatchEngine"

    def compare(
        self,
        doc_text: str,
        doc_tokens: list[TokenSpan],
        source_id: str,
        source_text: str,
        min_words: int = 6,
    ) -> list[RawMatch]:
        min_n = max(4, min_words)
        src_tokens = tokenize_with_spans(source_text)
        if len(doc_tokens) < min_n or len(src_tokens) < min_n:
            return []

        # Index source n-grams (using smaller seed k = max(4, min_n - 1) then extending)
        k = min(min_n, 5)
        src_index: dict[tuple[str, ...], list[int]] = defaultdict(list)
        src_norms = [t.norm for t in src_tokens]
        doc_norms = [t.norm for t in doc_tokens]

        for j in range(len(src_norms) - k + 1):
            shingle = tuple(src_norms[j : j + k])
            src_index[shingle].append(j)

        matches: list[RawMatch] = []
        i = 0
        n_doc = len(doc_norms)
        n_src = len(src_norms)

        while i <= n_doc - k:
            shingle = tuple(doc_norms[i : i + k])
            positions = src_index.get(shingle)
            if not positions:
                i += 1
                continue

            best_len = 0
            best_j = -1
            for j in positions:
                length = k
                while i + length < n_doc and j + length < n_src and doc_norms[i + length] == src_norms[j + length]:
                    length += 1
                if length > best_len:
                    best_len = length
                    best_j = j

            if best_len >= min_n and best_j >= 0:
                start_char = doc_tokens[i].start
                end_char = doc_tokens[i + best_len - 1].end
                src_start = src_tokens[best_j].start
                src_end = src_tokens[best_j + best_len - 1].end

                matches.append(
                    RawMatch(
                        start=start_char,
                        end=end_char,
                        matched_text=doc_text[start_char:end_char],
                        source_excerpt=source_text[src_start:src_end],
                        source_id=source_id,
                        match_type="exact",
                        similarity_score=1.0,
                        word_count=best_len,
                        engine_name=self.ENGINE_NAME,
                    )
                )
                i += best_len
            else:
                i += 1

        return matches
