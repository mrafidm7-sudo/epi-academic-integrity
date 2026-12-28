"""Engine 5: Multi-Source Free Academic & Web Search Engine (محرك البحث الأكاديمي).

Connects asynchronously to legal, free, open academic APIs and the opted-in
EPI internal repository, while transparently reporting bibliographic-only and
license-restricted databases (e.g., Scopus, Clarivate Web of Science).
"""
from __future__ import annotations

import asyncio
import hashlib
import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import quote

import httpx

from backend.config import (
    ACADEMIC_API_TIMEOUT,
    CORE_API_KEY,
    OPENALEX_MAILTO,
    SEMANTIC_SCHOLAR_API_KEY,
)
from backend.database import db_session
from backend.engines.text_utils import extract_search_queries

HTML_TAG_RE = re.compile(r"<[^>]+>")


@dataclass
class CandidateSource:
    source_id: str
    title: str
    authors: str
    year: str
    url: str
    doi: str
    provider: str  # OpenAlex, Crossref, Semantic Scholar, DOAJ, OpenAIRE, CORE, arXiv, Wikipedia, Internal Repository
    source_category: str  # journal | thesis | web | preprint | internal_repository
    access_level: str  # full_text | abstract_and_metadata | bibliographic_only
    text: str


@dataclass
class SourceAccessReport:
    provider: str
    category: str
    status: str  # queried_success | queried_empty | restricted_license | api_key_optional | timeout_or_network
    access_level: str  # full_text | abstract_and_metadata | bibliographic_only
    candidates_found: int = 0
    note_ar: str = ""
    note_en: str = ""


@dataclass
class AcademicSearchResult:
    candidates: list[CandidateSource] = field(default_factory=list)
    access_audit: list[SourceAccessReport] = field(default_factory=list)
    queries_used: list[str] = field(default_factory=list)


def _make_source_id(provider: str, url: str, title: str) -> str:
    raw = f"{provider}|{(url or '').strip().lower()}|{(title or '').strip().lower()}"
    return hashlib.sha1(raw.encode("utf-8")).hexdigest()[:12]


def _reconstruct_openalex_abstract(inverted_index: dict[str, list[int]] | None) -> str:
    if not inverted_index or not isinstance(inverted_index, dict):
        return ""
    pos_map: dict[int, str] = {}
    for word, positions in inverted_index.items():
        for pos in positions:
            pos_map[pos] = word
    if not pos_map:
        return ""
    return " ".join(pos_map[i] for i in sorted(pos_map.keys()))


def _strip_tags(text: str | None) -> str:
    if not text:
        return ""
    return re.sub(r"\s+", " ", HTML_TAG_RE.sub(" ", text)).strip()


class AcademicSearchEngine:
    """Queries open academic repositories and the opted-in internal repository."""

    ENGINE_NAME = "AcademicSearchEngine"

    async def search(
        self,
        doc_text: str,
        paper_title: str,
        language: str,
        enabled_sources: dict[str, bool],
        scan_scope: str = "comprehensive",
        exclude_scan_id: str | None = None,
    ) -> AcademicSearchResult:
        queries = extract_search_queries(doc_text, paper_title=paper_title, max_queries=4)
        candidates: list[CandidateSource] = []
        audit: list[SourceAccessReport] = []

        # 1. Always check Internal Repository if enabled
        if enabled_sources.get("internal_db", True):
            internal_cands = self._search_internal_repository(exclude_scan_id=exclude_scan_id)
            candidates.extend(internal_cands)
            audit.append(
                SourceAccessReport(
                    provider="EPI Internal Repository",
                    category="internal_repository",
                    status="queried_success" if internal_cands else "queried_empty",
                    access_level="full_text",
                    candidates_found=len(internal_cands),
                    note_ar=f"تمت مقارنة النص الكامل مع {len(internal_cands)} بحثاً مدرجاً بموافقة أصحابها في القاعدة الداخلية.",
                    note_en=f"Compared full text against {len(internal_cands)} opted-in documents in the EPI internal repository.",
                )
            )

        # If internal-only scan scope was selected, stop after internal DB
        if scan_scope == "internal_only" or not queries:
            self._append_restricted_disclosures(audit)
            return AcademicSearchResult(candidates=candidates, access_audit=audit, queries_used=queries)

        primary_queries = queries[:3]
        headers = {
            "User-Agent": f"EPI-Academic-Integrity/1.0 (mailto:{OPENALEX_MAILTO})",
            "Accept": "application/json",
        }

        async with httpx.AsyncClient(timeout=ACADEMIC_API_TIMEOUT, headers=headers, follow_redirects=True) as client:
            tasks: list[tuple[str, Any]] = []
            if enabled_sources.get("openalex", True):
                tasks.append(("OpenAlex", self._query_openalex(client, primary_queries)))
            if enabled_sources.get("crossref", True):
                tasks.append(("Crossref", self._query_crossref(client, primary_queries[:2])))
            if enabled_sources.get("semantic_scholar", True):
                tasks.append(("Semantic Scholar", self._query_semantic_scholar(client, primary_queries[:2])))
            if enabled_sources.get("doaj", True):
                tasks.append(("DOAJ", self._query_doaj(client, primary_queries[:2])))
            if enabled_sources.get("openaire", True):
                tasks.append(("OpenAIRE", self._query_openaire(client, primary_queries[:1])))
            if enabled_sources.get("arxiv", True):
                tasks.append(("arXiv", self._query_arxiv(client, primary_queries[:2])))
            if enabled_sources.get("wikipedia", True):
                tasks.append(("Wikipedia", self._query_wikipedia(client, primary_queries[:2], language)))
            if enabled_sources.get("core", True):
                tasks.append(("CORE", self._query_core(client, primary_queries[:1])))

            results = await asyncio.gather(*(t[1] for t in tasks), return_exceptions=True)

            for (provider, _), res in zip(tasks, results):
                if isinstance(res, Exception):
                    audit.append(
                        SourceAccessReport(
                            provider=provider,
                            category="journal",
                            status="timeout_or_network",
                            access_level="abstract_and_metadata",
                            candidates_found=0,
                            note_ar=f"تعذّر الوصول المؤقت إلى {provider} أثناء الفحص (قيود شبكة أو مهلة استجابة).",
                            note_en=f"Temporary network/timeout issue reaching {provider} during this scan.",
                        )
                    )
                else:
                    found_cands, report = res
                    candidates.extend(found_cands)
                    audit.append(report)

        # Deduplicate candidates by source_id
        deduped: dict[str, CandidateSource] = {}
        for c in candidates:
            if c.source_id not in deduped or len(c.text) > len(deduped[c.source_id].text):
                deduped[c.source_id] = c

        # Append transparent disclosure for paywalled databases (Scopus & Web of Science)
        self._append_restricted_disclosures(audit)

        return AcademicSearchResult(
            candidates=list(deduped.values()),
            access_audit=audit,
            queries_used=queries,
        )

    def _search_internal_repository(self, exclude_scan_id: str | None = None) -> list[CandidateSource]:
        out: list[CandidateSource] = []
        with db_session() as conn:
            rows = conn.execute(
                """
                SELECT id, scan_id, paper_title, researcher_name, content_text, consent_granted_at
                FROM internal_repository
                ORDER BY consent_granted_at DESC
                LIMIT 200
                """
            ).fetchall()
        for r in rows:
            if exclude_scan_id and r["scan_id"] == exclude_scan_id:
                continue
            out.append(
                CandidateSource(
                    source_id=f"internal-{r['id'][:10]}",
                    title=r["paper_title"],
                    authors=r["researcher_name"],
                    year=(r["consent_granted_at"] or "")[:4],
                    url=f"#internal-repo/{r['id']}",
                    doi="",
                    provider="EPI Internal Repository",
                    source_category="internal_repository",
                    access_level="full_text",
                    text=r["content_text"],
                )
            )
        return out

    async def _query_openalex(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        for q in queries:
            resp = await client.get(
                "https://api.openalex.org/works",
                params={"search": q, "per-page": 6, "mailto": OPENALEX_MAILTO},
            )
            if resp.status_code != 200:
                continue
            data = resp.json()
            for item in data.get("results", []):
                title = (item.get("title") or "").strip()
                abstract = _reconstruct_openalex_abstract(item.get("abstract_inverted_index"))
                combined = f"{title}. {abstract}".strip()
                if len(combined.split()) < 8:
                    continue
                authors = ", ".join(
                    a.get("author", {}).get("display_name", "")
                    for a in (item.get("authorships") or [])[:4]
                    if a.get("author", {}).get("display_name")
                )
                doi = item.get("doi") or ""
                oa_url = (item.get("open_access") or {}).get("oa_url") or ""
                url = oa_url or doi or item.get("id") or ""
                work_type = (item.get("type") or "article").lower()
                category = "thesis" if "dissertation" in work_type or "thesis" in work_type else "journal"
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("OpenAlex", url, title),
                        title=title or "OpenAlex Record",
                        authors=authors or "Unknown Authors",
                        year=str(item.get("publication_year") or ""),
                        url=url,
                        doi=doi,
                        provider="OpenAlex",
                        source_category=category,
                        access_level="abstract_and_metadata",
                        text=combined,
                    )
                )

        report = SourceAccessReport(
            provider="OpenAlex",
            category="journal",
            status="queried_success" if found else "queried_empty",
            access_level="abstract_and_metadata",
            candidates_found=len(found),
            note_ar="تم البحث في الفهرس الأكاديمي المفتوح OpenAlex (العناوين والملخصات والبيانات الببليوغرافية المتاحة).",
            note_en="Queried OpenAlex open scholarly catalog (titles, reconstructed abstracts, and OA metadata).",
        )
        return found, report

    async def _query_crossref(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        for q in queries:
            resp = await client.get(
                "https://api.crossref.org/works",
                params={"query": q, "rows": 5, "mailto": OPENALEX_MAILTO},
            )
            if resp.status_code != 200:
                continue
            items = resp.json().get("message", {}).get("items", [])
            for item in items:
                titles = item.get("title") or []
                title = titles[0] if titles else ""
                abstract = _strip_tags(item.get("abstract"))
                combined = f"{title}. {abstract}".strip()
                if len(combined.split()) < 8:
                    continue
                authors = ", ".join(
                    f"{a.get('given', '')} {a.get('family', '')}".strip()
                    for a in (item.get("author") or [])[:4]
                )
                doi = item.get("DOI") or ""
                url = item.get("URL") or (f"https://doi.org/{doi}" if doi else "")
                year = ""
                issued = (item.get("issued") or {}).get("date-parts")
                if issued and issued[0]:
                    year = str(issued[0][0])
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("Crossref", url, title),
                        title=title or "Crossref Record",
                        authors=authors or "Unknown Authors",
                        year=year,
                        url=url,
                        doi=doi,
                        provider="Crossref",
                        source_category="journal",
                        access_level="abstract_and_metadata" if abstract else "bibliographic_only",
                        text=combined,
                    )
                )

        report = SourceAccessReport(
            provider="Crossref",
            category="journal",
            status="queried_success" if found else "queried_empty",
            access_level="abstract_and_metadata",
            candidates_found=len(found),
            note_ar="تم فحص بيانات DOI والملخصات المتاحة عبر Crossref (لا يشمل النصوص الكاملة المغلقة).",
            note_en="Queried Crossref DOI registry and publisher-supplied abstracts (excludes paywalled full text).",
        )
        return found, report

    async def _query_semantic_scholar(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        extra_headers = {"x-api-key": SEMANTIC_SCHOLAR_API_KEY} if SEMANTIC_SCHOLAR_API_KEY else {}
        for q in queries:
            resp = await client.get(
                "https://api.semanticscholar.org/graph/v1/paper/search",
                params={"query": q, "limit": 5, "fields": "title,abstract,url,year,authors,externalIds"},
                headers=extra_headers,
            )
            if resp.status_code != 200:
                continue
            for item in resp.json().get("data", []):
                title = (item.get("title") or "").strip()
                abstract = (item.get("abstract") or "").strip()
                combined = f"{title}. {abstract}".strip()
                if len(combined.split()) < 8:
                    continue
                authors = ", ".join(a.get("name", "") for a in (item.get("authors") or [])[:4])
                doi = (item.get("externalIds") or {}).get("DOI") or ""
                url = item.get("url") or (f"https://doi.org/{doi}" if doi else "")
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("Semantic Scholar", url, title),
                        title=title,
                        authors=authors or "Unknown Authors",
                        year=str(item.get("year") or ""),
                        url=url,
                        doi=doi,
                        provider="Semantic Scholar",
                        source_category="journal",
                        access_level="abstract_and_metadata",
                        text=combined,
                    )
                )

        report = SourceAccessReport(
            provider="Semantic Scholar",
            category="journal",
            status="queried_success" if found else "queried_empty",
            access_level="abstract_and_metadata",
            candidates_found=len(found),
            note_ar="تم البحث في Semantic Scholar لاستخراج العناوين والملخصات وروابط الأبحاث المتاحة.",
            note_en="Queried Semantic Scholar for scholarly titles, abstracts, and open-access links.",
        )
        return found, report

    async def _query_doaj(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        for q in queries:
            encoded = quote(q[:120], safe="")
            resp = await client.get(
                f"https://doaj.org/api/search/articles/{encoded}",
                params={"pageSize": 5},
            )
            if resp.status_code != 200:
                continue
            for item in resp.json().get("results", []):
                bib = item.get("bibjson") or {}
                title = (bib.get("title") or "").strip()
                abstract = _strip_tags(bib.get("abstract"))
                combined = f"{title}. {abstract}".strip()
                if len(combined.split()) < 8:
                    continue
                authors = ", ".join(a.get("name", "") for a in (bib.get("author") or [])[:4])
                links = bib.get("link") or []
                url = links[0].get("url", "") if links else ""
                doi = ""
                for ident in bib.get("identifier") or []:
                    if ident.get("type") == "doi":
                        doi = ident.get("id", "")
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("DOAJ", url, title),
                        title=title,
                        authors=authors or "Unknown Authors",
                        year=str(bib.get("year") or ""),
                        url=url or (f"https://doi.org/{doi}" if doi else ""),
                        doi=doi,
                        provider="DOAJ",
                        source_category="journal",
                        access_level="abstract_and_metadata",
                        text=combined,
                    )
                )

        report = SourceAccessReport(
            provider="DOAJ",
            category="journal",
            status="queried_success" if found else "queried_empty",
            access_level="abstract_and_metadata",
            candidates_found=len(found),
            note_ar="تم البحث في دليل المجلات العلمية المفتوحة DOAJ (مجلات محكّمة مفتوحة الوصول).",
            note_en="Queried Directory of Open Access Journals (DOAJ) open peer-reviewed articles.",
        )
        return found, report

    async def _query_openaire(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        for q in queries:
            resp = await client.get(
                "https://api.openaire.eu/search/publications",
                params={"keywords": q[:100], "size": 5, "format": "json"},
            )
            if resp.status_code != 200:
                continue
            results = (
                resp.json()
                .get("response", {})
                .get("results", {})
                .get("result", [])
            )
            if isinstance(results, dict):
                results = [results]
            for item in results:
                oaf = (
                    item.get("metadata", {})
                    .get("oaf:entity", {})
                    .get("oaf:result", {})
                )
                raw_title = oaf.get("title")
                if isinstance(raw_title, list):
                    title = raw_title[0].get("$", "") if isinstance(raw_title[0], dict) else str(raw_title[0])
                elif isinstance(raw_title, dict):
                    title = raw_title.get("$", "")
                else:
                    title = str(raw_title or "")

                raw_desc = oaf.get("description")
                if isinstance(raw_desc, list):
                    desc = " ".join(
                        d.get("$", "") if isinstance(d, dict) else str(d) for d in raw_desc[:2]
                    )
                elif isinstance(raw_desc, dict):
                    desc = raw_desc.get("$", "")
                else:
                    desc = str(raw_desc or "")

                combined = f"{_strip_tags(title)}. {_strip_tags(desc)}".strip()
                if len(combined.split()) < 8:
                    continue
                url = ""
                children = oaf.get("children", {})
                instances = children.get("instance", []) if isinstance(children, dict) else []
                if isinstance(instances, dict):
                    instances = [instances]
                for inst in instances:
                    wr = inst.get("webresource")
                    if isinstance(wr, list) and wr:
                        url = wr[0].get("url", {}).get("$", "")
                    elif isinstance(wr, dict):
                        url = wr.get("url", {}).get("$", "")
                    if url:
                        break
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("OpenAIRE", url, title),
                        title=_strip_tags(title) or "OpenAIRE Publication",
                        authors="OpenAIRE Repository",
                        year=str((oaf.get("dateofacceptance") or {}).get("$", ""))[:4],
                        url=url or "https://explore.openaire.eu/",
                        doi="",
                        provider="OpenAIRE",
                        source_category="thesis",
                        access_level="abstract_and_metadata",
                        text=combined,
                    )
                )

        report = SourceAccessReport(
            provider="OpenAIRE",
            category="thesis",
            status="queried_success" if found else "queried_empty",
            access_level="abstract_and_metadata",
            candidates_found=len(found),
            note_ar="تم البحث في مستودع OpenAIRE للأبحاث والرسائل الجامعية المفتوحة.",
            note_en="Queried OpenAIRE open-science repository covering papers and academic theses.",
        )
        return found, report

    async def _query_arxiv(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        ns = {"atom": "http://www.w3.org/2005/Atom"}
        for q in queries:
            resp = await client.get(
                "https://export.arxiv.org/api/query",
                params={"search_query": f"all:{q[:100]}", "start": 0, "max_results": 4},
                headers={"Accept": "application/atom+xml"},
            )
            if resp.status_code != 200:
                continue
            try:
                root = ET.fromstring(resp.text)
            except ET.ParseError:
                continue
            for entry in root.findall("atom:entry", ns):
                title = _strip_tags(entry.findtext("atom:title", default="", namespaces=ns))
                summary = _strip_tags(entry.findtext("atom:summary", default="", namespaces=ns))
                url = (entry.findtext("atom:id", default="", namespaces=ns) or "").strip()
                published = (entry.findtext("atom:published", default="", namespaces=ns) or "")[:4]
                authors = ", ".join(
                    (a.findtext("atom:name", default="", namespaces=ns) or "").strip()
                    for a in entry.findall("atom:author", ns)[:4]
                )
                combined = f"{title}. {summary}".strip()
                if len(combined.split()) < 8:
                    continue
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("arXiv", url, title),
                        title=title,
                        authors=authors or "arXiv Authors",
                        year=published,
                        url=url,
                        doi="",
                        provider="arXiv",
                        source_category="preprint",
                        access_level="abstract_and_metadata",
                        text=combined,
                    )
                )

        report = SourceAccessReport(
            provider="arXiv",
            category="preprint",
            status="queried_success" if found else "queried_empty",
            access_level="abstract_and_metadata",
            candidates_found=len(found),
            note_ar="تم البحث في أرشيف الأبحاث العلمية المفتوحة arXiv.",
            note_en="Queried arXiv open preprint archive.",
        )
        return found, report

    async def _query_wikipedia(
        self, client: httpx.AsyncClient, queries: list[str], language: str
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        found: list[CandidateSource] = []
        langs = ["ar", "en"] if language == "mixed" else (["ar"] if language == "ar" else ["en"])

        for lang in langs:
            api_url = f"https://{lang}.wikipedia.org/w/api.php"
            for q in queries[:1]:
                search_resp = await client.get(
                    api_url,
                    params={
                        "action": "query",
                        "list": "search",
                        "srsearch": q[:100],
                        "srlimit": 3,
                        "format": "json",
                    },
                )
                if search_resp.status_code != 200:
                    continue
                hits = search_resp.json().get("query", {}).get("search", [])
                page_ids = [str(h["pageid"]) for h in hits if h.get("pageid")]
                if not page_ids:
                    continue

                extract_resp = await client.get(
                    api_url,
                    params={
                        "action": "query",
                        "prop": "extracts|info",
                        "inprop": "url",
                        "explaintext": 1,
                        "exchars": 2500,
                        "pageids": "|".join(page_ids),
                        "format": "json",
                    },
                )
                if extract_resp.status_code != 200:
                    continue
                pages = extract_resp.json().get("query", {}).get("pages", {})
                for p in pages.values():
                    title = (p.get("title") or "").strip()
                    extract = (p.get("extract") or "").strip()
                    url = p.get("fullurl") or f"https://{lang}.wikipedia.org/wiki/{quote(title)}"
                    if len(extract.split()) < 15:
                        continue
                    found.append(
                        CandidateSource(
                            source_id=_make_source_id(f"Wikipedia-{lang}", url, title),
                            title=f"{title} (Wikipedia {lang.upper()})",
                            authors="Wikipedia Contributors",
                            year="",
                            url=url,
                            doi="",
                            provider="Wikipedia Web",
                            source_category="web",
                            access_level="full_text",
                            text=extract,
                        )
                    )

        report = SourceAccessReport(
            provider="Web & Open Knowledge (Wikipedia)",
            category="web",
            status="queried_success" if found else "queried_empty",
            access_level="full_text",
            candidates_found=len(found),
            note_ar="تم البحث في المصادر الإلكترونية المفتوحة باللغتين العربية والإنجليزية.",
            note_en="Queried open web reference articles in Arabic and English.",
        )
        return found, report

    async def _query_core(
        self, client: httpx.AsyncClient, queries: list[str]
    ) -> tuple[list[CandidateSource], SourceAccessReport]:
        if not CORE_API_KEY:
            return [], SourceAccessReport(
                provider="CORE",
                category="thesis",
                status="api_key_optional",
                access_level="bibliographic_only",
                candidates_found=0,
                note_ar="مستودع CORE المفتوح يدعم مفتاح API مجاني (CORE_API_KEY)؛ لم يُضبط مفتاح حالياً فتم تخطيه بشفافية.",
                note_en="CORE open repository supports a free API key (CORE_API_KEY); skipped transparently while unconfigured.",
            )

        found: list[CandidateSource] = []
        for q in queries:
            resp = await client.get(
                "https://api.core.ac.uk/v3/search/works",
                params={"q": q[:120], "limit": 5},
                headers={"Authorization": f"Bearer {CORE_API_KEY}"},
            )
            if resp.status_code != 200:
                continue
            for item in resp.json().get("results", []):
                title = (item.get("title") or "").strip()
                text = (item.get("fullText") or item.get("abstract") or "").strip()
                if len(text.split()) < 10:
                    continue
                url = item.get("downloadUrl") or (item.get("links") or [{}])[0].get("url", "")
                found.append(
                    CandidateSource(
                        source_id=_make_source_id("CORE", url, title),
                        title=title or "CORE Open Repository",
                        authors=", ".join(a.get("name", "") for a in (item.get("authors") or [])[:4]),
                        year=str(item.get("yearPublished") or ""),
                        url=url or "https://core.ac.uk/",
                        doi=item.get("doi") or "",
                        provider="CORE",
                        source_category="thesis",
                        access_level="full_text" if item.get("fullText") else "abstract_and_metadata",
                        text=text[:6000],
                    )
                )

        return found, SourceAccessReport(
            provider="CORE",
            category="thesis",
            status="queried_success" if found else "queried_empty",
            access_level="full_text",
            candidates_found=len(found),
            note_ar="تم البحث في مستودع CORE للأبحاث والرسائل الجامعية مفتوحة الوصول.",
            note_en="Queried CORE open-access repository for scholarly papers and theses.",
        )

    def _append_restricted_disclosures(self, audit: list[SourceAccessReport]) -> None:
        """Transparently disclose licensed/paywalled databases without making false access claims."""
        audit.append(
            SourceAccessReport(
                provider="Scopus (Elsevier)",
                category="journal",
                status="restricted_license",
                access_level="bibliographic_only",
                candidates_found=0,
                note_ar="قاعدة بيانات Scopus مغلقة وتتطلب ترخيصاً مؤسسياً للوصول إلى النصوص الكاملة؛ يتم تغطية البيانات المفتوحة عبر OpenAlex وCrossref بشفافية.",
                note_en="Scopus full-text access requires an institutional license; EPI never claims unauthorized access and covers open metadata via OpenAlex & Crossref.",
            )
        )
        audit.append(
            SourceAccessReport(
                provider="Clarivate Web of Science",
                category="journal",
                status="restricted_license",
                access_level="bibliographic_only",
                candidates_found=0,
                note_ar="قاعدة بيانات Web of Science تتطلب اشتراكاً رسمياً للوصول إلى النص الكامل؛ لم يتم الوصول لنصوصها المغلقة وتمت الإشارة إليها بشفافية في التقرير.",
                note_en="Web of Science full-text content requires institutional licensing; transparently reported as inaccessible without license.",
            )
        )
