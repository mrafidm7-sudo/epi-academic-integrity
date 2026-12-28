"""Bilingual (Arabic & English) NLP normalization, stemming, and segmentation utilities."""
from __future__ import annotations

import re
from dataclasses import dataclass

ARABIC_DIACRITICS_RE = re.compile(r"[\u0617-\u061A\u064B-\u0652\u0670\u0640]")
NON_WORD_RE = re.compile(r"[^\u0600-\u06FFa-zA-Z0-9\s]")
WORD_SPAN_RE = re.compile(r"[\u0600-\u06FFa-zA-Z0-9]+")
SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!؟?\n])\s+")

ARABIC_STOPWORDS = {
    "في", "من", "على", "الى", "إلى", "عن", "مع", "هذا", "هذه", "ذلك", "تلك",
    "التي", "الذي", "الذين", "اللذين", "اللواتي", "ان", "أن", "إن", "كان", "كانت",
    "يكون", "تكون", "هو", "هي", "هم", "هن", "نحن", "انا", "أنا", "ما", "لا",
    "لم", "لن", "قد", "لقد", "او", "أو", "ثم", "بل", "لكن", "ولكن", "كما",
    "بين", "عند", "بعد", "قبل", "خلال", "حول", "ضمن", "عبر", "ضد", "نحو",
    "كل", "بعض", "جميع", "غير", "فقط", "ايضا", "أيضا", "حيث", "اذا", "إذا",
    "اذ", "إذ", "حتى", "منذ", "لدى", "له", "لها", "لهم", "فيه", "فيها", "منه",
    "منها", "عليه", "عليها", "بها", "به", "وهو", "وهي", "وفي", "ومن", "وعلى",
    "وان", "وأن", "التى", "الذى", "تم", "يتم", "تتم", "يمكن", "يجب", "بشكل",
}

ENGLISH_STOPWORDS = {
    "the", "be", "to", "of", "and", "a", "in", "that", "have", "i", "it", "for",
    "not", "on", "with", "he", "as", "you", "do", "at", "this", "but", "his",
    "by", "from", "they", "we", "say", "her", "she", "or", "an", "will", "my",
    "one", "all", "would", "there", "their", "what", "so", "up", "out", "if",
    "about", "who", "get", "which", "go", "me", "when", "make", "can", "like",
    "time", "no", "just", "him", "know", "take", "into", "year", "your", "good",
    "some", "could", "them", "see", "other", "than", "then", "now", "look",
    "only", "come", "its", "over", "also", "use", "two", "how", "our", "work",
    "first", "well", "way", "even", "new", "want", "because", "any", "these",
    "give", "day", "most", "us", "is", "are", "was", "were", "been", "being",
    "has", "had", "does", "did", "may", "might", "must", "shall", "should",
    "such", "more", "very", "between", "through", "during", "while", "where",
}

ALL_STOPWORDS = ARABIC_STOPWORDS | ENGLISH_STOPWORDS

ARABIC_PREFIXES = ("وال", "بال", "كال", "فال", "لل", "ال", "و", "ف", "ب", "ك", "ل")
ARABIC_SUFFIXES = ("هما", "كم", "كن", "هم", "هن", "ها", "ون", "ين", "ات", "ان", "تان", "تين", "ية", "يه", "ة", "ه", "ي", "ك")
ENGLISH_SUFFIXES = ("ational", "tional", "ization", "fulness", "ousness", "iveness", "ements", "ement", "ments", "ment", "ities", "ality", "ingly", "edly", "tions", "ation", "ition", "ness", "less", "able", "ible", "ings", "ing", "ies", "ied", "ion", "ity", "ous", "ive", "ize", "ise", "ers", "est", "ed", "er", "es", "ly", "al", "s")


@dataclass
class TokenSpan:
    raw: str
    norm: str
    stem: str
    start: int
    end: int


@dataclass
class SentenceSpan:
    index: int
    text: str
    norm: str
    start: int
    end: int
    word_count: int


def normalize_arabic(text: str) -> str:
    text = ARABIC_DIACRITICS_RE.sub("", text)
    text = text.replace("أ", "ا").replace("إ", "ا").replace("آ", "ا").replace("ٱ", "ا")
    text = text.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return text


def normalize_text(text: str) -> str:
    text = normalize_arabic(text.lower())
    text = NON_WORD_RE.sub(" ", text)
    return re.sub(r"\s+", " ", text).strip()


def light_stem(word: str) -> str:
    w = normalize_arabic(word.lower())
    if not w:
        return ""
    if re.search(r"[\u0600-\u06FF]", w):
        if len(w) <= 3:
            return w
        for pref in ARABIC_PREFIXES:
            if w.startswith(pref) and len(w) - len(pref) >= 3:
                w = w[len(pref) :]
                break
        for suff in ARABIC_SUFFIXES:
            if w.endswith(suff) and len(w) - len(suff) >= 3:
                w = w[: -len(suff)]
                break
        return w
    # English light stemmer
    if len(w) <= 3:
        return w
    for suff in ENGLISH_SUFFIXES:
        if w.endswith(suff) and len(w) - len(suff) >= 3:
            w = w[: -len(suff)]
            break
    return w


def tokenize_with_spans(text: str) -> list[TokenSpan]:
    tokens: list[TokenSpan] = []
    for m in WORD_SPAN_RE.finditer(text):
        raw = m.group(0)
        norm = normalize_arabic(raw.lower())
        if not norm:
            continue
        tokens.append(
            TokenSpan(
                raw=raw,
                norm=norm,
                stem=light_stem(norm),
                start=m.start(),
                end=m.end(),
            )
        )
    return tokens


def split_sentences_with_spans(text: str) -> list[SentenceSpan]:
    sentences: list[SentenceSpan] = []
    if not text.strip():
        return sentences

    # Split by punctuation or paragraph breaks while preserving exact offsets
    pattern = re.compile(r"[^.!؟?\n]+(?:[.!؟?]+|$)")
    idx = 0
    for m in pattern.finditer(text):
        raw = m.group(0)
        stripped = raw.strip()
        if not stripped:
            continue
        leading_ws = len(raw) - len(raw.lstrip())
        start = m.start() + leading_ws
        end = start + len(stripped)
        norm = normalize_text(stripped)
        wc = len(norm.split())
        if wc >= 3:
            sentences.append(
                SentenceSpan(
                    index=idx,
                    text=stripped,
                    norm=norm,
                    start=start,
                    end=end,
                    word_count=wc,
                )
            )
            idx += 1
    return sentences


def split_paragraphs_with_spans(text: str) -> list[dict]:
    paragraphs: list[dict] = []
    cursor = 0
    for raw_block in re.split(r"(\n\s*\n)", text):
        if raw_block and not re.fullmatch(r"\n\s*\n", raw_block):
            stripped = raw_block.strip()
            if stripped:
                lead = len(raw_block) - len(raw_block.lstrip())
                start = cursor + lead
                end = start + len(stripped)
                wc = len(WORD_SPAN_RE.findall(stripped))
                if wc >= 6:
                    paragraphs.append(
                        {
                            "index": len(paragraphs),
                            "text": stripped,
                            "start": start,
                            "end": end,
                            "word_count": wc,
                        }
                    )
        cursor += len(raw_block)
    if not paragraphs and text.strip():
        paragraphs.append(
            {
                "index": 0,
                "text": text.strip(),
                "start": 0,
                "end": len(text.strip()),
                "word_count": len(WORD_SPAN_RE.findall(text)),
            }
        )
    return paragraphs


def extract_search_queries(text: str, paper_title: str = "", max_queries: int = 5) -> list[str]:
    """Extract representative academic search queries from title and body sentences."""
    queries: list[str] = []
    clean_title = re.sub(r"\s+", " ", paper_title).strip()
    if clean_title and len(clean_title.split()) >= 3 and clean_title.lower() not in {"untitled", "pasted text"}:
        queries.append(" ".join(clean_title.split()[:12]))

    sentences = split_sentences_with_spans(text)
    if not sentences:
        return queries

    # Score sentences by informative content words (length >= 4, non-stopword)
    scored: list[tuple[float, SentenceSpan]] = []
    for s in sentences:
        if not (8 <= s.word_count <= 45):
            continue
        words = [w for w in s.norm.split() if len(w) >= 3 and w not in ALL_STOPWORDS]
        if len(words) < 4:
            continue
        richness = len(set(words)) / max(1, len(words))
        scored.append((len(words) * richness, s))

    scored.sort(key=lambda x: x[0], reverse=True)

    # Pick diverse queries spread across the document
    chosen_indices: list[int] = []
    for _, s in scored:
        if len(queries) >= max_queries:
            break
        if any(abs(s.index - ci) <= 1 for ci in chosen_indices):
            continue
        # Extract top distinctive keywords preserving order
        words = [w for w in s.text.split() if normalize_text(w) not in ALL_STOPWORDS and len(normalize_text(w)) >= 2]
        q = " ".join(words[:10]).strip(" ,.;:()[]{}\"'«»")
        if len(q.split()) >= 4 and q not in queries:
            queries.append(q)
            chosen_indices.append(s.index)

    if not queries and sentences:
        q = " ".join(sentences[0].text.split()[:10])
        if q:
            queries.append(q)

    return queries[:max_queries]
