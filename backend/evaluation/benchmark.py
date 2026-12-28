"""Section 14 Scientific Evaluation & Calibration Benchmark Suite for EPI.

Evaluates Arabic and English plagiarism detection (Exact, Partial, Semantic,
Paraphrase) and AI detection independently—never generalizing one language's
metrics onto the other. Computes Precision, Recall, F1 Score, FPR, and FNR.
"""
from __future__ import annotations

from typing import Any

from backend.engines.ai_detector import AIDetectionEngine
from backend.engines.exact_match import ExactMatchEngine
from backend.engines.paraphrase_engine import ParaphraseEngine
from backend.engines.partial_match import PartialMatchEngine
from backend.engines.semantic_match import SemanticMatchEngine
from backend.engines.text_utils import split_sentences_with_spans, tokenize_with_spans

# Reference evaluation corpora (Arabic & English evaluated completely separately)
ENGLISH_PLAGIARISM_CASES = [
    {
        "label": True,
        "type": "exact",
        "source": "Academic integrity relies on transparent attribution of scholarly ideas and reproducible empirical methodology across peer reviewed journals.",
        "query": "Academic integrity relies on transparent attribution of scholarly ideas and reproducible empirical methodology across peer reviewed journals.",
    },
    {
        "label": True,
        "type": "partial",
        "source": "Machine learning algorithms evaluate textual patterns using statistical features and vector representations to detect scholarly similarity.",
        "query": "Machine learning algorithms rapidly evaluate textual patterns using statistical features and vector models to detect academic similarity.",
    },
    {
        "label": True,
        "type": "paraphrase",
        "source": "This research investigates how automated computational frameworks enhance the evaluation of scientific originality in university theses.",
        "query": "The study examines how digital automatic models improve the assessment of academic authenticity in graduate dissertations.",
    },
    {
        "label": False,
        "type": "original",
        "source": "Marine coral reefs experience thermal bleaching events when sea surface temperatures stay elevated for prolonged summer periods.",
        "query": "Quantum cryptography protocols leverage entangled photon polarization states to detect eavesdropping on optical fiber channels.",
    },
    {
        "label": False,
        "type": "original",
        "source": "Monetary policy committees adjust benchmark interest rates to balance consumer price inflation against labor market employment growth.",
        "query": "Archaeological excavations in Mesopotamia uncovered clay cuneiform tablets recording agricultural grain distribution and irrigation canals.",
    },
]

ARABIC_PLAGIARISM_CASES = [
    {
        "label": True,
        "type": "exact",
        "source": "تعتمد النزاهة الأكاديمية على التوثيق العلمي الدقيق للمصادر والمراجع والالتزام بالمنهجية البحثية الشفافة في الجامعات.",
        "query": "تعتمد النزاهة الأكاديمية على التوثيق العلمي الدقيق للمصادر والمراجع والالتزام بالمنهجية البحثية الشفافة في الجامعات.",
    },
    {
        "label": True,
        "type": "partial",
        "source": "تعمل أنظمة كشف الاستلال الحديثة على تحليل النصوص العلمية ومقارنتها بقواعد البيانات الأكاديمية المفتوحة بدقة عالية.",
        "query": "تعمل أنظمة كشف الاستلال الإلكترونية الحديثة على تحليل النصوص البحثية ومقارنتها بقواعد البيانات الأكاديمية المفتوحة.",
    },
    {
        "label": True,
        "type": "paraphrase",
        "source": "تبحث هذه الدراسة في تأثير تقنيات الذكاء الاصطناعي على تحسين جودة التعليم العالي والبحث العلمي.",
        "query": "يتناول هذا البحث أثر أدوات الحوسبة الذكية في تطوير كفاءة التعليم الجامعي والنشاط البحثي.",
    },
    {
        "label": False,
        "type": "original",
        "source": "تؤثر التغيرات المناخية وارتفاع درجات الحرارة على معدلات هطول الأمطار ومخزون المياه الجوفية في المناطق الصحراوية.",
        "query": "تستخدم الخوارزميات التشفيرية الحديثة مفاتيح رياضية معقدة لحماية المعاملات المصرفية الإلكترونية عبر الشبكات الموزعة.",
    },
    {
        "label": False,
        "type": "original",
        "source": "أظهرت التحاليل المخبرية تحسناً ملحوظاً في مقاومة الخرسانة المسلحة عند إضافة ألياف البازلت بنسب وزنية محددة.",
        "query": "يتناول النقد الأدبي المعاصر تطور البنية السردية والرمزية في الرواية العربية خلال النصف الثاني من القرن العشرين.",
    },
]

ENGLISH_AI_CASES = [
    {
        "label": True,
        "text": (
            "In today's rapidly evolving academic landscape, artificial intelligence plays a pivotal role in transforming research workflows. "
            "Furthermore, it is worth noting that automated tools offer a comprehensive overview of complex literature across disciplines. "
            "Moreover, these technologies foster innovation and enable seamless integration of large-scale datasets. "
            "In conclusion, understanding the multifaceted impact of intelligent systems is of paramount importance for modern institutions."
        ),
    },
    {
        "label": False,
        "text": (
            "We collected 142 soil samples along the Tigris basin between March and June 2025. "
            "Honestly, the first two transects failed because salt crust clogged our probe! "
            "After recalibrating in our lab (Table 2, n = 138, SD = 1.42, p < 0.01), electrical conductivity jumped sharply near drainage canal 4, "
            "matching what local farmers told our interviewee last autumn."
        ),
    },
]

ARABIC_AI_CASES = [
    {
        "label": True,
        "text": (
            "في عالمنا المعاصر وفي ظل التطورات المتسارعة، يلعب الذكاء الاصطناعي دوراً محورياً في تطوير البحث العلمي. "
            "علاوة على ذلك، من الجدير بالذكر أن هذه التقنيات تسهم بشكل كبير في تحسين كفاءة التحليل الأكاديمي. "
            "بالإضافة إلى ذلك، يمكن القول أن دمج الأدوات الذكية يمثل نقلة نوعية تفتح آفاقاً مستقبلية واسعة. "
            "في الختام، مما لا شك فيه أن تحقيق النزاهة العلمية يعد ركيزة أساسية في العصر الرقمي."
        ),
    },
    {
        "label": False,
        "text": (
            "قام الباحث بتوزيع الاستبانة على العينة المبحوثة من طلبة الدراسات العليا في ثلاث كليات خلال الفصل الدراسي الثاني. "
            "وقد أظهر جدول 3 أن المتوسط الحسابي بلغ 3.84 بينما سجل الانحراف المعياري 0.67 على مقياس ليكرت الخماسي! "
            "وبخلاف توقعاتنا الأولية، رفض قرابة ثلث المشاركين الاعتماد الكلي على الفحص الآلي دون مراجعة المشرف العلمي."
        ),
    },
]


def _compute_metrics(tp: int, fp: int, tn: int, fn: int) -> dict[str, float]:
    precision = tp / max(1, tp + fp)
    recall = tp / max(1, tp + fn)
    f1 = (2 * precision * recall) / max(1e-9, precision + recall)
    fpr = fp / max(1, fp + tn)
    fnr = fn / max(1, fn + tp)
    return {
        "precision": round(precision * 100, 1),
        "recall": round(recall * 100, 1),
        "f1_score": round(f1 * 100, 1),
        "false_positive_rate": round(fpr * 100, 1),
        "false_negative_rate": round(fnr * 100, 1),
        "samples_tested": tp + fp + tn + fn,
    }


def _evaluate_plagiarism_suite(cases: list[dict[str, Any]]) -> dict[str, float]:
    exact = ExactMatchEngine()
    partial = PartialMatchEngine()
    semantic = SemanticMatchEngine()
    paraphrase = ParaphraseEngine()

    tp = fp = tn = fn = 0
    for c in cases:
        doc_text = c["query"]
        src_text = c["source"]
        tokens = tokenize_with_spans(doc_text)
        sents = split_sentences_with_spans(doc_text)

        detected = bool(
            exact.compare(doc_text, tokens, "bench", src_text, min_words=5)
            or partial.compare(sents, "bench", src_text, min_words=5)
            or paraphrase.compare(sents, "bench", src_text, min_words=5)
            or semantic.compare(sents, "bench", src_text, min_words=5, threshold=0.45)
        )
        truth = bool(c["label"])
        if truth and detected:
            tp += 1
        elif not truth and detected:
            fp += 1
        elif not truth and not detected:
            tn += 1
        else:
            fn += 1
    return _compute_metrics(tp, fp, tn, fn)


def _evaluate_ai_suite(cases: list[dict[str, Any]], lang: str) -> dict[str, Any]:
    detector = AIDetectionEngine()
    tp = fp = tn = fn = 0
    scores: list[dict[str, Any]] = []
    for c in cases:
        res = detector.analyze(c["text"], language=lang)
        pred_ai = res["ai_indicator"] >= 50.0
        truth = bool(c["label"])
        if truth and pred_ai:
            tp += 1
        elif not truth and pred_ai:
            fp += 1
        elif not truth and not pred_ai:
            tn += 1
        else:
            fn += 1
        scores.append({"expected_ai": truth, "ai_indicator": res["ai_indicator"]})
    metrics = _compute_metrics(tp, fp, tn, fn)
    metrics["calibration_samples"] = scores
    return metrics


def run_scientific_benchmarks() -> dict[str, Any]:
    return {
        "methodology_note_ar": "يتم اختبار وتقييم المحركات بصورة مستقلة للغتين العربية والإنجليزية دون تعميم نتائج لغة على أخرى.",
        "methodology_note_en": "Engines are evaluated independently for Arabic and English reference suites without cross-language generalization.",
        "arabic": {
            "plagiarism_engines": _evaluate_plagiarism_suite(ARABIC_PLAGIARISM_CASES),
            "ai_detection_engine": _evaluate_ai_suite(ARABIC_AI_CASES, "ar"),
        },
        "english": {
            "plagiarism_engines": _evaluate_plagiarism_suite(ENGLISH_PLAGIARISM_CASES),
            "ai_detection_engine": _evaluate_ai_suite(ENGLISH_AI_CASES, "en"),
        },
        "source_coverage": {
            "open_apis_integrated": ["OpenAlex", "Crossref", "Semantic Scholar", "DOAJ", "OpenAIRE", "arXiv", "Wikipedia (AR/EN)", "CORE (Optional Free Key)"],
            "internal_repository": True,
            "transparent_restricted_disclosure": ["Scopus (Elsevier)", "Clarivate Web of Science"],
        },
    }


if __name__ == "__main__":
    import json

    print(json.dumps(run_scientific_benchmarks(), ensure_ascii=False, indent=2))
