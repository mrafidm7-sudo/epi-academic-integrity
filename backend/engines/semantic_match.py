"""Engine 3: Semantic Similarity Engine (محرك التشابه الدلالي).

Uses dual word+char TF-IDF cosine vector similarity (lightweight, free, fast,
and language-agnostic for Arabic & English), structured so a dense neural
embedding model (e.g. multilingual-e5 / sentence-transformers + pgvector) can
be plugged in without changing the engine interface.
"""
from __future__ import annotations

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from backend.engines.exact_match import RawMatch
from backend.engines.text_utils import SentenceSpan, light_stem, split_sentences_with_spans


def _stemmed_text(norm_text: str) -> str:
    return " ".join(light_stem(w) for w in norm_text.split() if len(w) >= 2)


class SemanticMatchEngine:
    """Computes semantic vector similarity between document and candidate source sentences."""

    ENGINE_NAME = "SemanticMatchEngine"

    def compare(
        self,
        doc_sentences: list[SentenceSpan],
        source_id: str,
        source_text: str,
        min_words: int = 6,
        threshold: float = 0.44,
    ) -> list[RawMatch]:
        eligible_doc = [s for s in doc_sentences if s.word_count >= max(6, min_words)]
        src_sentences = [s for s in split_sentences_with_spans(source_text) if s.word_count >= 5]
        if not eligible_doc or not src_sentences:
            return []

        doc_corpus = [_stemmed_text(s.norm) for s in eligible_doc]
        src_corpus = [_stemmed_text(s.norm) for s in src_sentences]
        all_texts = doc_corpus + src_corpus

        if not any(t.strip() for t in doc_corpus) or not any(t.strip() for t in src_corpus):
            return []

        try:
            word_vec = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, min_df=1)
            w_mat = word_vec.fit_transform(all_texts)
            w_sim = cosine_similarity(w_mat[: len(doc_corpus)], w_mat[len(doc_corpus) :])

            char_vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True, min_df=1)
            c_mat = char_vec.fit_transform(all_texts)
            c_sim = cosine_similarity(c_mat[: len(doc_corpus)], c_mat[len(doc_corpus) :])

            sim_matrix = 0.65 * w_sim + 0.35 * c_sim
        except ValueError:
            return []

        matches: list[RawMatch] = []
        for idx, ds in enumerate(eligible_doc):
            row = sim_matrix[idx]
            best_j = int(np.argmax(row))
            score = float(row[best_j])
            if threshold <= score < 0.96:
                ss = src_sentences[best_j]
                matches.append(
                    RawMatch(
                        start=ds.start,
                        end=ds.end,
                        matched_text=ds.text,
                        source_excerpt=ss.text,
                        source_id=source_id,
                        match_type="semantic",
                        similarity_score=round(score, 3),
                        word_count=ds.word_count,
                        engine_name=self.ENGINE_NAME,
                    )
                )

        return matches
