"""Engine 6: Independent Bilingual AI Content Detection Engine (محرك كشف الذكاء الاصطناعي).

Performs independent stylometric, statistical, burstiness, entropy, and
discourse-pattern analysis calibrated separately for Arabic and English text.
Always pairs scores with an explicit scientific calibration disclaimer stating
that probabilistic AI detection is not conclusive proof of authorship.
"""
from __future__ import annotations

import math
import re
from collections import Counter
from dataclasses import dataclass, field
from typing import Any

from backend.document_parser import detect_language
from backend.engines.text_utils import (
    normalize_arabic,
    split_paragraphs_with_spans,
    split_sentences_with_spans,
)

# High-frequency transitional & boilerplate markers common in LLM-generated English prose
EN_AI_MARKERS = [
    "furthermore", "moreover", "in conclusion", "it is worth noting", "it is important to note",
    "delve into", "delves into", "comprehensive overview", "pivotal role", "crucial role",
    "plays a vital role", "plays a crucial role", "in today's rapidly evolving", "in the realm of",
    "tapestry", "testament to", "multifaceted", "underscores the importance", "highlights the need",
    "on the other hand", "consequently", "additionally", "ultimately", "in summary",
    "as a result", "landscape of", "foster innovation", "seamless integration", "transformative impact",
    "ever-evolving", "notably", "paramount importance", "intricate interplay", "serves as a",
]

# High-frequency transitional & formulaic markers common in LLM-generated Arabic academic prose
AR_AI_MARKERS = [
    "علاوه علي ذلك", "بالاضافه الي ذلك", "في الختام", "ختاما", "مما لا شك فيه",
    "يجدر بالذكر", "من الجدير بالذكر", "في عالمنا المعاصر", "في ظل التطورات",
    "يلعب دورا محوريا", "يلعب دورا حيويا", "دورا حاسما", "بشكل عام", "وبالتالي",
    "من ناحيه اخري", "علي صعيد اخر", "يمكن القول ان", "في نهايه المطاف",
    "يتضح مما سبق", "في هذا السياق", "ومن هذا المنطلق", "تعد من اهم",
    "تعتبر من ابرز", "بصوره شامله", "بشكل متزايد", "تحديات وفرص", "افاق مستقبليه",
    "ركيزه اساسيه", "نقله نوعيه", "في العصر الرقمي", "يسهم بشكل كبير",
]

HUMAN_PERSONAL_CUES_EN = re.compile(
    r"\b(?:we observed|our experiments|we collected|in our lab|our dataset|table \d+|figure \d+|"
    r"p\s*<\s*0\.0\d|sd\s*=|n\s*=\s*\d+|appendix|footnote|interviewee|respondent)\b",
    re.IGNORECASE,
)

HUMAN_PERSONAL_CUES_AR = re.compile(
    r"(?:جدول\s*\(?\d+|شكل\s*\(?\d+|العينة\s+المبحوثة|الاستبانة|بلغت\s+قيمة|معامل\s+الارتباط|"
    r"الانحراف\s+المعياري|المتوسط\s+الحسابي|مقياس\s+ليكرت|نتائج\s+التجربة|قام\s+الباحث|"
    r"يرى\s+الباحث|لاحظنا|في\s+دراستنا\s+الميدانية)",
)


def _shannon_entropy(items: list[str]) -> float:
    if not items:
        return 0.0
    counts = Counter(items)
    total = len(items)
    return -sum((c / total) * math.log2(c / total) for c in counts.values())


def _clamp(val: float, lo: float = 0.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, val))


@dataclass
class AISegmentResult:
    index: int
    start: int
    end: int
    text: str
    word_count: int
    ai_probability: float  # 0.0 - 100.0
    label: str  # 'high_ai' | 'moderate_mixed' | 'low_human'
    signals: dict[str, float]
    reasons_ar: list[str] = field(default_factory=list)
    reasons_en: list[str] = field(default_factory=list)


class AIDetectionEngine:
    """Independent stylometric & statistical AI content detector for Arabic and English."""

    ENGINE_NAME = "AIDetectionEngine"

    DISCLAIMER_AR = (
        "تنبيه علمي ومنهجي: مؤشر كشف الذكاء الاصطناعي هو تقدير إحصائي ولغوي احتمالي مبني على خصائص "
        "تباين الجمل والتنوع المعجمي والأنماط الأسلوبية، ولا يُعدّ دليلاً قطعياً بمفرده على استخدام "
        "أدوات الذكاء الاصطناعي. يُنصح دائماً بالمراجعة الأكاديمية البشرية والتحقق من مسودات الباحث."
    )
    DISCLAIMER_EN = (
        "Scientific Calibration Notice: The AI Detection Indicator is a probabilistic linguistic and "
        "statistical estimate based on burstiness, lexical diversity, entropy, and discourse patterns. "
        "It must NOT be treated as conclusive proof of AI authorship and should always be paired with "
        "human academic review."
    )

    def analyze(self, text: str, language: str | None = None) -> dict[str, Any]:
        lang = language if language in {"ar", "en", "mixed"} else detect_language(text)
        paragraphs = split_paragraphs_with_spans(text)
        all_sentences = split_sentences_with_spans(text)
        total_words = len(re.findall(r"[\u0600-\u06FFa-zA-Z0-9]+", text))

        if total_words < 20:
            return {
                "ai_indicator": 0.0,
                "human_indicator": 100.0,
                "classification": "insufficient_text",
                "confidence": "low",
                "language_profile": lang,
                "signals": {},
                "segments": [],
                "summary_ar": "النص قصير جداً لإجراء تحليل إحصائي موثوق لاحتمالية استخدام الذكاء الاصطناعي (يفضّل 80 كلمة فأكثر).",
                "summary_en": "Text is too short for statistically reliable AI probability estimation (80+ words recommended).",
                "disclaimer_ar": self.DISCLAIMER_AR,
                "disclaimer_en": self.DISCLAIMER_EN,
            }

        segment_results: list[AISegmentResult] = []
        weighted_sum = 0.0
        weight_total = 0.0

        for p in paragraphs:
            seg = self._analyze_paragraph(p, lang)
            segment_results.append(seg)
            w = max(10, seg.word_count)
            weighted_sum += seg.ai_probability * w
            weight_total += w

        # Document-level global burstiness adjustment
        doc_sent_lengths = [s.word_count for s in all_sentences if s.word_count >= 3]
        global_burstiness_ai = self._burstiness_ai_signal(doc_sent_lengths)
        para_lengths = [p["word_count"] for p in paragraphs]
        para_uniformity_ai = self._burstiness_ai_signal(para_lengths) if len(para_lengths) >= 3 else 0.45

        base_avg = (weighted_sum / weight_total) if weight_total > 0 else 0.0
        # Blend paragraph-weighted average with global structural uniformity
        overall = _clamp((0.76 * base_avg + 0.16 * (global_burstiness_ai * 100.0) + 0.08 * (para_uniformity_ai * 100.0)) / 100.0)
        overall_pct = round(overall * 100.0, 1)

        if overall_pct >= 62.0:
            classification = "high_ai"
        elif overall_pct >= 35.0:
            classification = "moderate_mixed"
        else:
            classification = "low_human"

        confidence = "high" if total_words >= 250 else ("medium" if total_words >= 100 else "low")

        # Aggregate interpretable signals across the document
        avg_signals = self._aggregate_signals(segment_results, global_burstiness_ai, para_uniformity_ai)

        high_segments = sum(1 for s in segment_results if s.label == "high_ai")
        mixed_segments = sum(1 for s in segment_results if s.label == "moderate_mixed")

        summary_ar = (
            f"تم تحليل {len(segment_results)} فقرة ({total_words} كلمة) باستخدام نموذج المعايرة "
            f"{'العربي' if lang == 'ar' else 'الإنجليزي' if lang == 'en' else 'ثنائي اللغة'}. "
            f"رُصدت {high_segments} فقرة باحتمالية توليد آلي مرتفعة و{mixed_segments} فقرة بأسلوب مختلط."
        )
        summary_en = (
            f"Analyzed {len(segment_results)} paragraphs ({total_words} words) using the "
            f"{'Arabic' if lang == 'ar' else 'English' if lang == 'en' else 'Bilingual'} calibration profile. "
            f"Identified {high_segments} high-AI-likelihood and {mixed_segments} mixed-style segments."
        )

        return {
            "ai_indicator": overall_pct,
            "human_indicator": round(max(0.0, 100.0 - overall_pct), 1),
            "classification": classification,
            "confidence": confidence,
            "language_profile": lang,
            "signals": avg_signals,
            "segments": [
                {
                    "index": s.index,
                    "start": s.start,
                    "end": s.end,
                    "text": s.text,
                    "word_count": s.word_count,
                    "ai_probability": s.ai_probability,
                    "label": s.label,
                    "signals": s.signals,
                    "reasons_ar": s.reasons_ar,
                    "reasons_en": s.reasons_en,
                }
                for s in segment_results
            ],
            "summary_ar": summary_ar,
            "summary_en": summary_en,
            "disclaimer_ar": self.DISCLAIMER_AR,
            "disclaimer_en": self.DISCLAIMER_EN,
        }

    def _burstiness_ai_signal(self, lengths: list[int]) -> float:
        """Low sentence-length variance (low burstiness) correlates with LLM prose."""
        if len(lengths) < 2:
            return 0.45
        mean = sum(lengths) / len(lengths)
        if mean <= 0:
            return 0.45
        variance = sum((x - mean) ** 2 for x in lengths) / len(lengths)
        cv = math.sqrt(variance) / mean  # Coefficient of variation
        # Human academic writing typically shows CV >= 0.42..0.75; AI prose clusters around 0.12..0.32
        if cv <= 0.18:
            return 0.90
        if cv <= 0.28:
            return 0.74
        if cv <= 0.38:
            return 0.54
        if cv <= 0.52:
            return 0.32
        return 0.16

    def _analyze_paragraph(self, para: dict[str, Any], doc_lang: str) -> AISegmentResult:
        text = para["text"]
        p_lang = detect_language(text) if doc_lang == "mixed" else doc_lang
        words = re.findall(r"[\u0600-\u06FFa-zA-Z0-9]+", text)
        norm_words = [normalize_arabic(w.lower()) for w in words]
        wc = len(norm_words)
        sentences = split_sentences_with_spans(text)
        sent_lengths = [s.word_count for s in sentences]

        # 1. Burstiness / sentence rhythm uniformity
        burstiness_ai = self._burstiness_ai_signal(sent_lengths)

        # 2. Discourse / formulaic AI transition marker density
        norm_full = normalize_arabic(text.lower())
        markers = AR_AI_MARKERS if p_lang == "ar" else EN_AI_MARKERS
        marker_hits = [m for m in markers if m in norm_full]
        marker_density = len(marker_hits) / max(1.0, wc / 45.0)
        marker_ai = _clamp(marker_density * 0.52)

        # 3. Lexical uniformity (moving-window type-token & hapax pattern)
        if wc >= 25:
            window = min(40, wc)
            ttrs = []
            for i in range(0, wc - window + 1, max(1, window // 2)):
                chunk = norm_words[i : i + window]
                ttrs.append(len(set(chunk)) / window)
            avg_ttr = sum(ttrs) / len(ttrs)
        else:
            avg_ttr = len(set(norm_words)) / max(1, wc)

        # AI prose sits in a remarkably consistent polished mid-high TTR band (0.68-0.84) with few quirky words
        if 0.68 <= avg_ttr <= 0.86:
            lexical_ai = 0.65
        elif avg_ttr > 0.86:
            lexical_ai = 0.42
        else:
            lexical_ai = 0.35

        # 4. Bigram / structural repetition & predictability
        bigrams = [f"{norm_words[i]} {norm_words[i+1]}" for i in range(max(0, wc - 1))]
        word_entropy = _shannon_entropy(norm_words)
        max_entropy = math.log2(max(2, wc))
        norm_entropy = word_entropy / max(1e-6, max_entropy)
        # Smooth, predictable distribution without sharp spikes
        entropy_ai = _clamp(1.0 - abs(norm_entropy - 0.89) * 4.2)

        # 5. Sentence-opening symmetry (LLMs frequently open sentences with identical constructions)
        openings = [s.norm.split()[0] for s in sentences if s.norm.split()]
        if len(openings) >= 3:
            opening_uniqueness = len(set(openings)) / len(openings)
            symmetry_ai = _clamp(1.0 - opening_uniqueness) * 0.7 + (0.25 if all(11 <= l <= 28 for l in sent_lengths) else 0.0)
            symmetry_ai = _clamp(symmetry_ai)
        else:
            symmetry_ai = 0.40

        # 6. Average sentence length regularity (LLMs favor polished 15-26 word English or 14-25 word Arabic sentences)
        avg_sent_len = (sum(sent_lengths) / len(sent_lengths)) if sent_lengths else wc
        if 15 <= avg_sent_len <= 26:
            cadence_ai = 0.72
        elif 11 <= avg_sent_len <= 32:
            cadence_ai = 0.48
        else:
            cadence_ai = 0.22

        # 7. Human empirical / personal research evidence reducer (tables, stats, p-values, first-person lab work)
        human_cue_re = HUMAN_PERSONAL_CUES_AR if p_lang == "ar" else HUMAN_PERSONAL_CUES_EN
        human_hits = len(human_cue_re.findall(text))
        human_discount = min(0.32, human_hits * 0.11)

        # Weighted calibration score
        raw_prob = (
            0.27 * burstiness_ai
            + 0.30 * marker_ai
            + 0.13 * lexical_ai
            + 0.10 * entropy_ai
            + 0.10 * symmetry_ai
            + 0.10 * cadence_ai
            - human_discount
        )
        # Boost slightly when multiple AI markers co-occur with low burstiness
        if len(marker_hits) >= 2 and burstiness_ai >= 0.65:
            raw_prob += 0.14
        elif len(marker_hits) >= 3:
            raw_prob += 0.18

        prob = _clamp(raw_prob, 0.03, 0.97)
        prob_pct = round(prob * 100.0, 1)

        if prob_pct >= 62.0:
            label = "high_ai"
        elif prob_pct >= 35.0:
            label = "moderate_mixed"
        else:
            label = "low_human"

        reasons_ar: list[str] = []
        reasons_en: list[str] = []
        if marker_hits:
            sample = "، ".join(marker_hits[:3])
            reasons_ar.append(f"تكرار روابط وعبارات انتقالية نمطية شائعة في النصوص المولّدة آلياً ({sample}).")
            reasons_en.append(f"Contains formulaic AI transition phrases ({', '.join(marker_hits[:3])}).")
        if burstiness_ai >= 0.65:
            reasons_ar.append("تجانس مرتفع في أطوال الجمل وضعف التباين الإيقاعي (Low Burstiness).")
            reasons_en.append("Uniform sentence length rhythm with low human-like burstiness.")
        if cadence_ai >= 0.68 and symmetry_ai >= 0.45:
            reasons_ar.append("تناظر بنائي ملحوظ في صياغة الجمل وبداياتها.")
            reasons_en.append("Noticeable structural symmetry across consecutive sentence openings.")
        if human_hits > 0:
            reasons_ar.append("وجود مؤشرات بحثية وتجريبية بشرية (جداول/أرقام إحصائية/منهجية ميدانية) خفّضت احتمالية التوليد الآلي.")
            reasons_en.append("Empirical research cues (tables, statistics, field observations) lowered AI likelihood.")
        if not reasons_ar:
            reasons_ar.append("تباين طبيعي في أطوال الجمل والتركيب الأسلوبي يميل إلى الكتابة البشرية.")
            reasons_en.append("Natural sentence variance and stylistic variation consistent with human writing.")

        return AISegmentResult(
            index=para["index"],
            start=para["start"],
            end=para["end"],
            text=text,
            word_count=wc,
            ai_probability=prob_pct,
            label=label,
            signals={
                "burstiness_uniformity": round(burstiness_ai * 100, 1),
                "discourse_markers": round(marker_ai * 100, 1),
                "lexical_uniformity": round(lexical_ai * 100, 1),
                "entropy_predictability": round(entropy_ai * 100, 1),
                "structural_symmetry": round(symmetry_ai * 100, 1),
            },
            reasons_ar=reasons_ar,
            reasons_en=reasons_en,
        )

    def _aggregate_signals(
        self,
        segments: list[AISegmentResult],
        global_burstiness: float,
        para_uniformity: float,
    ) -> dict[str, float]:
        if not segments:
            return {}
        n = len(segments)
        return {
            "burstiness_uniformity": round(
                0.6 * (sum(s.signals["burstiness_uniformity"] for s in segments) / n)
                + 0.4 * (global_burstiness * 100),
                1,
            ),
            "discourse_markers": round(sum(s.signals["discourse_markers"] for s in segments) / n, 1),
            "lexical_uniformity": round(sum(s.signals["lexical_uniformity"] for s in segments) / n, 1),
            "entropy_predictability": round(sum(s.signals["entropy_predictability"] for s in segments) / n, 1),
            "structural_symmetry": round(
                0.6 * (sum(s.signals["structural_symmetry"] for s in segments) / n)
                + 0.4 * (para_uniformity * 100),
                1,
            ),
        }
