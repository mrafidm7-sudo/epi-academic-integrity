"""Engine 4: Paraphrase Detection Engine (محرك إعادة الصياغة).

Identifies rephrased passages that preserve underlying academic concepts and
semantic meaning while altering surface vocabulary and syntactic ordering.
"""
from __future__ import annotations

from difflib import SequenceMatcher

from backend.engines.exact_match import RawMatch
from backend.engines.text_utils import (
    ALL_STOPWORDS,
    SentenceSpan,
    light_stem,
    split_sentences_with_spans,
)

# Academic synonym equivalence clusters (Arabic & English) to detect conceptual paraphrasing
CONCEPT_SYNONYMS: dict[str, str] = {
    # English academic concepts
    "investigate": "study", "examine": "study", "analyze": "study", "analyse": "study",
    "explore": "study", "study": "study", "research": "study",
    "evaluate": "assess", "assess": "assess", "measure": "assess", "evaluation": "assess", "assessment": "assess",
    "demonstrate": "show", "illustrate": "show", "indicate": "show", "reveal": "show",
    "prove": "show", "confirm": "show", "suggest": "show",
    "significant": "important", "crucial": "important", "essential": "important",
    "vital": "important", "substantial": "important", "major": "important",
    "methodology": "method", "approach": "method", "technique": "method",
    "framework": "method", "procedure": "method", "strategy": "method", "model": "method",
    "increase": "rise", "enhance": "improve", "boost": "improve", "elevate": "improve",
    "improve": "improve", "optimize": "improve", "develop": "improve",
    "decrease": "reduce", "decline": "reduce", "diminish": "reduce", "minimize": "reduce",
    "reduce": "reduce", "lower": "reduce",
    "impact": "effect", "influence": "effect", "consequence": "effect", "outcome": "result",
    "finding": "result", "findings": "result", "results": "result",
    "utilization": "use", "usage": "use", "application": "use", "employ": "use",
    "algorithm": "method", "computational": "digital", "digital": "digital", "automated": "automatic", "automatic": "automatic",
    "plagiarism": "similarity", "originality": "authenticity", "integrity": "authenticity", "authentic": "authenticity",
    "scientific": "academic", "scholarly": "academic", "academic": "academic",
    "university": "university", "graduate": "university", "college": "university", "higher": "university",
    "theses": "thesis", "thesis": "thesis", "dissertation": "thesis", "dissertations": "thesis",
    # Arabic academic concepts (normalized stems)
    "بحث": "درس", "تبحث": "درس", "دراس": "درس", "يتناول": "درس", "تناول": "درس", "فحص": "درس", "تحليل": "درس", "استقصاء": "درس", "بحثي": "درس",
    "نتيج": "نتج", "نتائج": "نتج", "مخرج": "نتج", "خلاص": "نتج",
    "منهج": "طرق", "اسلوب": "طرق", "طريق": "طرق", "الي": "طرق", "اطار": "طرق", "تقني": "اداه", "ادو": "اداه", "اداه": "اداه", "وسائل": "اداه",
    "تاثير": "اثر", "اثر": "اثر", "انعكاس": "اثر", "دور": "اثر",
    "تحسين": "طور", "تطوير": "طور", "تعزيز": "طور", "رفع": "طور", "زياد": "طور",
    "جود": "كفاء", "كفاء": "كفاء", "فعال": "كفاء",
    "تعليم": "تعلم", "جامع": "تعلم", "عالي": "تعلم", "اكاديمي": "تعلم",
    "خفض": "قلل", "تقليل": "قلل", "تراجع": "قلل", "حد": "قلل",
    "اهم": "مهم", "جوهري": "مهم", "اساسي": "مهم", "محوري": "مهم", "بالغ": "مهم",
    "كشف": "بين", "اظهر": "بين", "اثبت": "بين", "اكد": "بين", "اشار": "بين",
    "استلال": "انتحال", "انتحال": "انتحال", "اقتباس": "انتحال", "تشابه": "انتحال",
    "ذكاء": "ذكي", "ذكي": "ذكي", "اصطناعي": "ذكي", "حاسوبي": "ذكي", "حوسب": "ذكي",
    "علمي": "علم", "نشاط": "علم",
}


def _concept_set(norm_text: str) -> set[str]:
    concepts: set[str] = set()
    for word in norm_text.split():
        if len(word) < 3 or word in ALL_STOPWORDS:
            continue
        stem = light_stem(word)
        mapped = CONCEPT_SYNONYMS.get(word) or CONCEPT_SYNONYMS.get(stem) or stem
        if len(mapped) >= 2:
            concepts.add(mapped)
    return concepts


class ParaphraseEngine:
    """Detects paraphrasing: strong concept alignment combined with reordered/reworded surface form."""

    ENGINE_NAME = "ParaphraseEngine"

    def compare(
        self,
        doc_sentences: list[SentenceSpan],
        source_id: str,
        source_text: str,
        min_words: int = 6,
    ) -> list[RawMatch]:
        src_sentences = [s for s in split_sentences_with_spans(source_text) if s.word_count >= 5]
        if not doc_sentences or not src_sentences:
            return []

        src_concepts = [(s, _concept_set(s.norm), set(s.norm.split())) for s in src_sentences]
        matches: list[RawMatch] = []

        for ds in doc_sentences:
            if ds.word_count < max(6, min_words):
                continue
            d_concepts = _concept_set(ds.norm)
            d_words = set(ds.norm.split())
            if len(d_concepts) < 4:
                continue

            best_score = 0.0
            best_src: SentenceSpan | None = None

            for ss, s_concepts, s_words in src_concepts:
                if len(s_concepts) < 4:
                    continue
                shared_concepts = d_concepts & s_concepts
                if len(shared_concepts) < 3:
                    continue

                # Dice coefficient on conceptual stems/synonyms
                concept_dice = (2.0 * len(shared_concepts)) / (len(d_concepts) + len(s_concepts))
                # Surface lexical overlap & word order similarity
                surface_jaccard = len(d_words & s_words) / max(1, len(d_words | s_words))
                order_ratio = SequenceMatcher(None, ds.norm.split(), ss.norm.split()).ratio()

                # True paraphrase signature:
                # High conceptual overlap (>= 0.40), with rewritten surface/order (< 0.72)
                if concept_dice >= 0.40 and order_ratio < 0.72 and surface_jaccard < 0.78:
                    paraphrase_score = min(0.92, 0.7 * concept_dice + 0.3 * (1.0 - abs(concept_dice - 0.75)))
                    if paraphrase_score > best_score:
                        best_score = paraphrase_score
                        best_src = ss

            if best_src is not None:
                matches.append(
                    RawMatch(
                        start=ds.start,
                        end=ds.end,
                        matched_text=ds.text,
                        source_excerpt=best_src.text,
                        source_id=source_id,
                        match_type="paraphrase",
                        similarity_score=round(best_score, 3),
                        word_count=ds.word_count,
                        engine_name=self.ENGINE_NAME,
                    )
                )

        return matches
