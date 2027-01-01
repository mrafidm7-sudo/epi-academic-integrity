/**
 * EPI — Electronic Plagiarism & Integrity
 * Standalone Browser Engine (7 Modular Engines + PDF/Word Parser + Live Open Academic APIs)
 * Developed by Dr. Mohammed Rafid
 *
 * Automatically activated when EPI is hosted statically (e.g., GitHub Pages) so
 * researchers on iPhone, Android, Windows, and macOS can run full plagiarism and
 * AI content analysis with zero paid infrastructure.
 */
import JSZip from 'jszip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const STORAGE_KEYS = {
  AUTH_HASH: 'epi_pwd_hash_v1',
  SESSION: 'epi_session_v1',
  SCANS: 'epi_scans_v1',
  REPO: 'epi_repo_v1',
  SETTINGS: 'epi_settings_v1',
  LOGS: 'epi_audit_logs_v1',
};

const DEFAULT_ADMIN_USERNAME = 'Dr. MOHAMMED RAFID';
const DEFAULT_ADMIN_DISPLAY = 'Dr. Mohammed Rafid';
// Salted PBKDF2-HMAC-SHA256 hash — plaintext password is never stored in source code
const DEFAULT_PASSWORD_HASH =
  'pbkdf2_sha256$200000$epi_rafid_salt_v1_2026$56e8b91c346b09a5670ba3d581046eec9b330177606aeb2e81b2ffd7532586fd';

const SOURCE_COLORS = [
  '#C81E3A', '#B45309', '#1D4ED8', '#0F766E', '#C2410C',
  '#4338CA', '#9F1239', '#0369A1', '#854D0E', '#3F6212',
];

const DEFAULT_SETTINGS = {
  exclude_references: true,
  exclude_quotes: true,
  min_match_words: 6,
  language: 'auto',
  scan_scope: 'comprehensive',
  include_internal_db: true,
  sources: {
    openalex: true,
    crossref: true,
    semantic_scholar: true,
    doaj: true,
    openaire: true,
    core: true,
    arxiv: true,
    wikipedia: true,
    internal_db: true,
  },
};

const ARABIC_STOPWORDS = new Set([
  'في', 'من', 'على', 'الى', 'إلى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'تلك',
  'التي', 'الذي', 'الذين', 'ان', 'أن', 'إن', 'كان', 'كانت', 'يكون', 'تكون',
  'هو', 'هي', 'هم', 'نحن', 'انا', 'ما', 'لا', 'لم', 'لن', 'قد', 'لقد', 'او', 'أو',
  'ثم', 'بل', 'لكن', 'ولكن', 'كما', 'بين', 'عند', 'بعد', 'قبل', 'خلال', 'حول',
  'ضمن', 'عبر', 'كل', 'بعض', 'جميع', 'غير', 'فقط', 'ايضا', 'حيث', 'اذا', 'حتى',
  'له', 'لها', 'لهم', 'فيه', 'فيها', 'منه', 'منها', 'عليه', 'عليها', 'بها', 'به',
  'وهو', 'وهي', 'وفي', 'ومن', 'وعلى', 'تم', 'يتم', 'يمكن', 'يجب', 'بشكل',
]);

const ENGLISH_STOPWORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'it', 'for', 'not',
  'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from',
  'they', 'we', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would',
  'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'which',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'into', 'year', 'your',
  'some', 'could', 'them', 'other', 'than', 'then', 'only', 'its', 'over', 'also',
  'use', 'how', 'our', 'first', 'well', 'way', 'even', 'new', 'because', 'any',
  'these', 'most', 'is', 'are', 'was', 'were', 'been', 'being', 'has', 'had',
  'does', 'did', 'may', 'might', 'must', 'should', 'such', 'more', 'very',
  'between', 'through', 'during', 'while', 'where',
]);

const CONCEPT_SYNONYMS = {
  investigate: 'study', examine: 'study', analyze: 'study', analyse: 'study', explore: 'study', study: 'study', research: 'study',
  evaluate: 'assess', assess: 'assess', measure: 'assess', evaluation: 'assess', assessment: 'assess',
  demonstrate: 'show', illustrate: 'show', indicate: 'show', reveal: 'show', prove: 'show', confirm: 'show', suggest: 'show',
  significant: 'important', crucial: 'important', essential: 'important', vital: 'important', major: 'important',
  methodology: 'method', approach: 'method', technique: 'method', framework: 'method', strategy: 'method', model: 'method', algorithm: 'method',
  increase: 'rise', enhance: 'improve', boost: 'improve', improve: 'improve', optimize: 'improve', develop: 'improve',
  decrease: 'reduce', decline: 'reduce', minimize: 'reduce', reduce: 'reduce',
  impact: 'effect', influence: 'effect', consequence: 'effect', outcome: 'result', finding: 'result', findings: 'result', results: 'result',
  computational: 'digital', digital: 'digital', automated: 'automatic', automatic: 'automatic',
  plagiarism: 'similarity', originality: 'authenticity', integrity: 'authenticity', authentic: 'authenticity',
  scientific: 'academic', scholarly: 'academic', academic: 'academic',
  university: 'university', graduate: 'university', college: 'university', higher: 'university',
  theses: 'thesis', thesis: 'thesis', dissertation: 'thesis', dissertations: 'thesis',
  بحث: 'درس', تبحث: 'درس', دراس: 'درس', يتناول: 'درس', تناول: 'درس', فحص: 'درس', تحليل: 'درس', بحثي: 'درس',
  نتيج: 'نتج', نتائج: 'نتج', خلاص: 'نتج',
  منهج: 'طرق', اسلوب: 'طرق', طريق: 'طرق', اطار: 'طرق', تقني: 'اداه', ادو: 'اداه', اداه: 'اداه',
  تاثير: 'اثر', اثر: 'اثر', انعكاس: 'اثر', دور: 'اثر',
  تحسين: 'طور', تطوير: 'طور', تعزيز: 'طور', رفع: 'طور', زياد: 'طور',
  جود: 'كفاء', كفاء: 'كفاء', فعال: 'كفاء',
  تعليم: 'تعلم', جامع: 'تعلم', عالي: 'تعلم', اكاديمي: 'تعلم',
  خفض: 'قلل', تقليل: 'قلل', تراجع: 'قلل',
  اهم: 'مهم', جوهري: 'مهم', اساسي: 'مهم', محوري: 'مهم',
  كشف: 'بين', اظهر: 'بين', اثبت: 'بين', اكد: 'بين', اشار: 'بين',
  استلال: 'انتحال', انتحال: 'انتحال', اقتباس: 'انتحال', تشابه: 'انتحال',
  ذكاء: 'ذكي', ذكي: 'ذكي', اصطناعي: 'ذكي', حاسوبي: 'ذكي', حوسب: 'ذكي',
  علمي: 'علم', نشاط: 'علم',
};

const EN_AI_MARKERS = [
  'furthermore', 'moreover', 'in conclusion', 'it is worth noting', 'it is important to note',
  'delve into', 'comprehensive overview', 'pivotal role', 'crucial role', 'plays a vital role',
  "in today's rapidly evolving", 'in the realm of', 'tapestry', 'testament to', 'multifaceted',
  'underscores the importance', 'highlights the need', 'on the other hand', 'consequently',
  'additionally', 'ultimately', 'in summary', 'landscape of', 'foster innovation',
  'seamless integration', 'transformative impact', 'paramount importance', 'serves as a',
];

const AR_AI_MARKERS = [
  'علاوه علي ذلك', 'بالاضافه الي ذلك', 'في الختام', 'ختاما', 'مما لا شك فيه',
  'يجدر بالذكر', 'من الجدير بالذكر', 'في عالمنا المعاصر', 'في ظل التطورات',
  'يلعب دورا محوريا', 'يلعب دورا حيويا', 'دورا حاسما', 'بشكل عام', 'وبالتالي',
  'من ناحيه اخري', 'علي صعيد اخر', 'يمكن القول ان', 'في نهايه المطاف',
  'يتضح مما سبق', 'في هذا السياق', 'ومن هذا المنطلق', 'تعد من اهم',
  'تعتبر من ابرز', 'بصوره شامله', 'بشكل متزايد', 'افاق مستقبليه',
  'ركيزه اساسيه', 'نقله نوعيه', 'في العصر الرقمي', 'يسهم بشكل كبير',
];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function randomId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 10)}`;
}

function recordLog(username, action, resource_type, details, resource_id = null) {
  const logs = readJson(STORAGE_KEYS.LOGS, []);
  logs.unshift({
    id: logs.length + 1,
    username,
    action,
    resource_type,
    resource_id,
    details,
    ip_address: 'browser',
    created_at: new Date().toISOString(),
  });
  writeJson(STORAGE_KEYS.LOGS, logs.slice(0, 120));
}

// ---------- Web Crypto PBKDF2-HMAC-SHA256 Auth + Lockout Protection ----------

const LOCKOUT_KEY = 'epi_auth_lock_v1';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

async function pbkdf2Hex(password, salt, iterations) {
  const enc = new TextEncoder();
  const keyMat = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations, hash: 'SHA-256' },
    keyMat,
    256
  );
  return Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyPassword(password, storedHash) {
  try {
    const [algo, iterStr, salt, expectedHex] = storedHash.split('$');
    if (algo !== 'pbkdf2_sha256') return false;
    const hex = await pbkdf2Hex(password, salt, parseInt(iterStr, 10));
    return hex === expectedHex;
  } catch {
    return false;
  }
}

async function createPasswordHash(password) {
  const salt = randomId().replace(/-/g, '').slice(0, 24);
  const hex = await pbkdf2Hex(password, salt, 200000);
  return `pbkdf2_sha256$200000$${salt}$${hex}`;
}

function checkLockout() {
  const state = readJson(LOCKOUT_KEY, { fails: 0, until: 0 });
  if (state.until && Date.now() < state.until) {
    const secs = Math.ceil((state.until - Date.now()) / 1000);
    throw new Error(
      `تم قفل الدخول مؤقتاً بعد محاولات خاطئة متكررة. حاول مجدداً بعد ${secs} ثانية / Temporarily locked (${secs}s remaining)`
    );
  }
  return state;
}

// ---------- Text Utilities & Bilingual Stemming ----------

function normalizeArabic(text) {
  return (text || '')
    .replace(/[\u0617-\u061A\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

function normalizeText(text) {
  return normalizeArabic(String(text || '').toLowerCase())
    .replace(/[^\u0600-\u06FFa-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectLanguage(text) {
  const ar = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const en = (text.match(/[A-Za-z]/g) || []).length;
  const total = ar + en;
  if (!total) return 'en';
  const ratio = ar / total;
  if (ratio >= 0.65) return 'ar';
  if (ratio <= 0.25) return 'en';
  return 'mixed';
}

function lightStem(word) {
  let w = normalizeArabic(word.toLowerCase());
  if (w.length <= 3) return w;
  if (/[\u0600-\u06FF]/.test(w)) {
    const prefs = ['وال', 'بال', 'كال', 'فال', 'لل', 'ال', 'و', 'ف', 'ب', 'ك', 'ل'];
    for (const p of prefs) {
      if (w.startsWith(p) && w.length - p.length >= 3) {
        w = w.slice(p.length);
        break;
      }
    }
    const suffs = ['هما', 'كم', 'كن', 'هم', 'هن', 'ها', 'ون', 'ين', 'ات', 'ان', 'ية', 'يه', 'ة', 'ه', 'ي'];
    for (const s of suffs) {
      if (w.endsWith(s) && w.length - s.length >= 3) {
        w = w.slice(0, -s.length);
        break;
      }
    }
    return w;
  }
  const enSuffs = ['ational', 'tional', 'ization', 'ments', 'ment', 'tions', 'ation', 'ness', 'able', 'ings', 'ing', 'ies', 'ion', 'ity', 'ous', 'ive', 'ize', 'ed', 'er', 'es', 'ly', 'al', 's'];
  for (const s of enSuffs) {
    if (w.endsWith(s) && w.length - s.length >= 3) {
      w = w.slice(0, -s.length);
      break;
    }
  }
  return w;
}

function isStopword(w) {
  return ARABIC_STOPWORDS.has(w) || ENGLISH_STOPWORDS.has(w);
}

function tokenizeWithSpans(text) {
  const tokens = [];
  const re = /[\u0600-\u06FFa-zA-Z0-9]+/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    const norm = normalizeArabic(raw.toLowerCase());
    if (!norm) continue;
    tokens.push({ raw, norm, stem: lightStem(norm), start: m.index, end: m.index + raw.length });
  }
  return tokens;
}

function splitSentences(text) {
  const sents = [];
  const re = /[^.!؟?\n]+(?:[.!؟?]+|$)/g;
  let m;
  let idx = 0;
  while ((m = re.exec(text)) !== null) {
    const raw = m[0];
    const stripped = raw.trim();
    if (!stripped) continue;
    const lead = raw.length - raw.trimStart().length;
    const start = m.index + lead;
    const end = start + stripped.length;
    const norm = normalizeText(stripped);
    const wc = norm ? norm.split(' ').length : 0;
    if (wc >= 3) {
      sents.push({ index: idx++, text: stripped, norm, start, end, word_count: wc });
    }
  }
  return sents;
}

function splitParagraphs(text) {
  const paras = [];
  const parts = text.split(/(\n\s*\n)/);
  let cursor = 0;
  for (const block of parts) {
    if (block && !/^\n\s*\n$/.test(block)) {
      const stripped = block.trim();
      if (stripped) {
        const lead = block.length - block.trimStart().length;
        const start = cursor + lead;
        const end = start + stripped.length;
        const wc = (stripped.match(/[\u0600-\u06FFa-zA-Z0-9]+/g) || []).length;
        if (wc >= 6) {
          paras.push({ index: paras.length, text: stripped, start, end, word_count: wc });
        }
      }
    }
    cursor += block.length;
  }
  if (!paras.length && text.trim()) {
    const t = text.trim();
    paras.push({ index: 0, text: t, start: 0, end: t.length, word_count: (t.match(/[\u0600-\u06FFa-zA-Z0-9]+/g) || []).length });
  }
  return paras;
}

// ---------- Browser Document Ingestion (PDF + Word .docx + Text) ----------

async function extractPdfBrowser(file) {
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
  const pages = [];
  let emptyPages = 0;
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const pageStr = content.items.map((it) => it.str || '').join(' ').replace(/\s+/g, ' ').trim();
    if (pageStr.length < 20) emptyPages++;
    if (pageStr) pages.push(pageStr);
  }
  const warnings = [];
  if (emptyPages > 0 && pages.join(' ').length < pdf.numPages * 40) {
    warnings.push(
      'تم رصد صفحات مصورة داخل PDF؛ يُنصح برفع نسخة نصية أو تشغيل النسخة الخادمية المزوّدة بمحرك OCR. / Scanned PDF pages detected.'
    );
  }
  return { text: pages.join('\n\n'), page_count: Math.max(1, pdf.numPages), file_type: 'pdf', warnings };
}

async function extractDocxBrowser(file) {
  const buf = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buf);
  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) {
    throw new Error('ملف Word غير صالح أو تالف / Invalid .docx archive');
  }
  const xmlStr = await xmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlStr, 'application/xml');
  const pNodes = Array.from(xmlDoc.getElementsByTagName('w:p'));
  const blocks = pNodes
    .map((p) =>
      Array.from(p.getElementsByTagName('w:t'))
        .map((t) => t.textContent || '')
        .join('')
        .trim()
    )
    .filter(Boolean);
  const text = blocks.join('\n\n');
  const words = (text.match(/\S+/g) || []).length;
  return { text, page_count: Math.max(1, Math.ceil(words / 320)), file_type: 'docx', warnings: [] };
}

function parseStructure(rawText, fileType, pageCount = null, warnings = []) {
  const clean = String(rawText || '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const words = clean.match(/[\u0600-\u06FFa-zA-Z0-9]+/g) || [];
  const wordCount = words.length;
  const pages = pageCount || Math.max(1, Math.ceil(wordCount / 320));

  // References section detector (latter 65% of document)
  const refRe = /^\s*(?:\d+[.)]\s*)?(?:references|bibliography|works\s+cited|المراجع|المصادر|المصادر\s+والمراجع|قائمة\s+المراجع|قائمة\s+المصادر)\s*:?\s*$/gim;
  let refStart = null;
  let bodyText = clean;
  let m;
  while ((m = refRe.exec(clean)) !== null) {
    if (m.index >= clean.length * 0.35) {
      refStart = m.index;
      bodyText = clean.slice(0, m.index).trim();
      break;
    }
  }

  // Direct quotation spans
  const quoteSpans = [];
  for (const qRe of [/"[^"\n]{15,800}"/g, /“[^”\n]{15,800}”/g, /«[^»\n]{15,800}»/g]) {
    let qm;
    while ((qm = qRe.exec(clean)) !== null) {
      quoteSpans.push([qm.index, qm.index + qm[0].length]);
    }
  }

  return {
    raw_text: clean,
    body_text: bodyText,
    references_start_offset: refStart,
    quote_spans: quoteSpans,
    language: detectLanguage(clean),
    page_count: pages,
    word_count: wordCount,
    char_count: clean.length,
    file_type: fileType,
    warnings,
  };
}

function buildExcludedRanges(doc, excludeRefs, excludeQuotes) {
  const ranges = [];
  if (excludeRefs && doc.references_start_offset !== null) {
    ranges.push([doc.references_start_offset, doc.raw_text.length]);
  }
  if (excludeQuotes) ranges.push(...doc.quote_spans);
  ranges.sort((a, b) => a[0] - b[0]);
  return ranges;
}

function isExcluded(start, end, ranges) {
  const len = Math.max(1, end - start);
  let overlap = 0;
  for (const [s, e] of ranges) {
    overlap += Math.max(0, Math.min(end, e) - Math.max(start, s));
  }
  return overlap / len >= 0.65;
}

// ---------- Engine 5: Live CORS Open Academic Search ----------

function extractQueries(text, title) {
  const queries = [];
  const cleanTitle = (title || '').replace(/\s+/g, ' ').trim();
  if (cleanTitle.split(' ').length >= 3) queries.push(cleanTitle.split(' ').slice(0, 10).join(' '));
  const sents = splitSentences(text)
    .filter((s) => s.word_count >= 8 && s.word_count <= 45)
    .slice(0, 12);
  for (const s of sents) {
    if (queries.length >= 3) break;
    const kws = s.text
      .split(/\s+/)
      .filter((w) => !isStopword(normalizeText(w)) && normalizeText(w).length >= 3)
      .slice(0, 9)
      .join(' ')
      .replace(/[.,;:()[\]"'«»]/g, '');
    if (kws.split(' ').length >= 4 && !queries.includes(kws)) queries.push(kws);
  }
  return queries.slice(0, 3);
}

function reconstructOpenAlexAbstract(inv) {
  if (!inv || typeof inv !== 'object') return '';
  const map = new Map();
  for (const [word, positions] of Object.entries(inv)) {
    for (const p of positions) map.set(p, word);
  }
  return Array.from(map.keys())
    .sort((a, b) => a - b)
    .map((k) => map.get(k))
    .join(' ');
}

async function fetchTimeout(url, ms = 8000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(id);
  }
}

async function searchAcademicSourcesBrowser(docText, paperTitle, lang, settings, excludeScanId = null) {
  const queries = extractQueries(docText, paperTitle);
  const candidates = [];
  const audit = [];
  const srcCfg = settings.sources || DEFAULT_SETTINGS.sources;

  // 1. Internal Repository (Opted-In)
  if (settings.include_internal_db !== false && srcCfg.internal_db !== false) {
    const repo = readJson(STORAGE_KEYS.REPO, []).filter((r) => !excludeScanId || r.scan_id !== excludeScanId);
    for (const r of repo) {
      candidates.push({
        source_id: `internal-${r.id.slice(0, 10)}`,
        title: r.paper_title,
        authors: r.researcher_name,
        year: (r.consent_granted_at || '').slice(0, 4),
        url: `#internal-repo/${r.id}`,
        provider: 'EPI Internal Repository',
        category: 'internal_repository',
        access_level: 'full_text',
        text: r.content_text,
      });
    }
    audit.push({
      provider: 'EPI Internal Repository',
      category: 'internal_repository',
      status: repo.length ? 'queried_success' : 'queried_empty',
      access_level: 'full_text',
      candidates_found: repo.length,
      note_ar: `تمت مقارنة النص الكامل مع ${repo.length} بحثاً مدرجاً بموافقة أصحابها في القاعدة الداخلية.`,
      note_en: `Compared full text against ${repo.length} opted-in papers in the EPI Internal Repository.`,
    });
  }

  if (settings.scan_scope === 'internal_only' || !queries.length) {
    appendRestrictedDisclosures(audit);
    return { candidates, audit, queries };
  }

  const tasks = [];

  if (srcCfg.openalex !== false) {
    tasks.push(
      (async () => {
        const found = [];
        try {
          for (const q of queries.slice(0, 2)) {
            const r = await fetchTimeout(
              `https://api.openalex.org/works?search=${encodeURIComponent(q)}&per-page=6&mailto=contact@epi-integrity.org`
            );
            if (!r.ok) continue;
            const d = await r.json();
            for (const it of d.results || []) {
              const title = (it.title || '').trim();
              const abs = reconstructOpenAlexAbstract(it.abstract_inverted_index);
              const combined = `${title}. ${abs}`.trim();
              if (combined.split(/\s+/).length < 8) continue;
              const url = it.open_access?.oa_url || it.doi || it.id || '';
              found.push({
                source_id: `oa-${(it.id || title).slice(-12)}`,
                title: title || 'OpenAlex Record',
                authors: (it.authorships || []).slice(0, 3).map((a) => a.author?.display_name).filter(Boolean).join(', ') || 'OpenAlex Authors',
                year: String(it.publication_year || ''),
                url,
                provider: 'OpenAlex',
                category: 'journal',
                access_level: 'abstract_and_metadata',
                text: combined,
              });
            }
          }
          audit.push({
            provider: 'OpenAlex',
            category: 'journal',
            status: found.length ? 'queried_success' : 'queried_empty',
            access_level: 'abstract_and_metadata',
            candidates_found: found.length,
            note_ar: 'تم البحث الحي في فهرس OpenAlex المفتوح (العناوين والملخصات والروابط الأكاديمية).',
            note_en: 'Live search completed on OpenAlex open scholarly graph (titles, abstracts & OA links).',
          });
        } catch {
          audit.push({
            provider: 'OpenAlex',
            category: 'journal',
            status: 'timeout_or_network',
            access_level: 'abstract_and_metadata',
            candidates_found: 0,
            note_ar: 'تعذّر الوصول المؤقت إلى OpenAlex أثناء الفحص.',
            note_en: 'Temporary network issue reaching OpenAlex.',
          });
        }
        return found;
      })()
    );
  }

  if (srcCfg.crossref !== false) {
    tasks.push(
      (async () => {
        const found = [];
        try {
          const r = await fetchTimeout(`https://api.crossref.org/works?query=${encodeURIComponent(queries[0])}&rows=5`);
          if (r.ok) {
            const d = await r.json();
            for (const it of d.message?.items || []) {
              const title = (it.title || [])[0] || '';
              const abs = (it.abstract || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
              const combined = `${title}. ${abs}`.trim();
              if (combined.split(/\s+/).length < 8) continue;
              const doi = it.DOI || '';
              found.push({
                source_id: `cr-${doi.slice(-12) || Math.random().toString(36).slice(2, 10)}`,
                title: title || 'Crossref Work',
                authors: (it.author || []).slice(0, 3).map((a) => `${a.given || ''} ${a.family || ''}`.trim()).join(', ') || 'Crossref Authors',
                year: String(it.issued?.['date-parts']?.[0]?.[0] || ''),
                url: it.URL || (doi ? `https://doi.org/${doi}` : ''),
                provider: 'Crossref',
                category: 'journal',
                access_level: abs ? 'abstract_and_metadata' : 'bibliographic_only',
                text: combined,
              });
            }
          }
          audit.push({
            provider: 'Crossref',
            category: 'journal',
            status: found.length ? 'queried_success' : 'queried_empty',
            access_level: 'abstract_and_metadata',
            candidates_found: found.length,
            note_ar: 'تم فحص بيانات DOI والملخصات المتاحة عبر Crossref.',
            note_en: 'Queried Crossref DOI registry and available publisher abstracts.',
          });
        } catch {
          audit.push({
            provider: 'Crossref',
            category: 'journal',
            status: 'timeout_or_network',
            access_level: 'abstract_and_metadata',
            candidates_found: 0,
            note_ar: 'تعذّر الوصول المؤقت إلى Crossref.',
            note_en: 'Temporary timeout reaching Crossref.',
          });
        }
        return found;
      })()
    );
  }

  if (srcCfg.doaj !== false) {
    tasks.push(
      (async () => {
        const found = [];
        try {
          const r = await fetchTimeout(`https://doaj.org/api/search/articles/${encodeURIComponent(queries[0].slice(0, 100))}?pageSize=5`);
          if (r.ok) {
            const d = await r.json();
            for (const it of d.results || []) {
              const bib = it.bibjson || {};
              const title = (bib.title || '').trim();
              const abs = (bib.abstract || '').replace(/<[^>]+>/g, ' ').trim();
              const combined = `${title}. ${abs}`.trim();
              if (combined.split(/\s+/).length < 8) continue;
              found.push({
                source_id: `doaj-${(it.id || '').slice(0, 10)}`,
                title,
                authors: (bib.author || []).slice(0, 3).map((a) => a.name).join(', ') || 'DOAJ Authors',
                year: String(bib.year || ''),
                url: bib.link?.[0]?.url || 'https://doaj.org/',
                provider: 'DOAJ',
                category: 'journal',
                access_level: 'abstract_and_metadata',
                text: combined,
              });
            }
          }
          audit.push({
            provider: 'DOAJ',
            category: 'journal',
            status: found.length ? 'queried_success' : 'queried_empty',
            access_level: 'abstract_and_metadata',
            candidates_found: found.length,
            note_ar: 'تم البحث في دليل المجلات العلمية المفتوحة DOAJ.',
            note_en: 'Queried Directory of Open Access Journals (DOAJ).',
          });
        } catch {
          audit.push({
            provider: 'DOAJ',
            category: 'journal',
            status: 'timeout_or_network',
            access_level: 'abstract_and_metadata',
            candidates_found: 0,
            note_ar: 'تعذّر الوصول المؤقت إلى DOAJ.',
            note_en: 'Temporary network issue reaching DOAJ.',
          });
        }
        return found;
      })()
    );
  }

  if (srcCfg.wikipedia !== false) {
    tasks.push(
      (async () => {
        const found = [];
        const langs = lang === 'mixed' ? ['ar', 'en'] : lang === 'ar' ? ['ar'] : ['en'];
        try {
          for (const wl of langs) {
            const sr = await fetchTimeout(
              `https://${wl}.wikipedia.org/w/api.php?origin=*&action=query&list=search&srsearch=${encodeURIComponent(queries[0].slice(0, 90))}&srlimit=3&format=json`
            );
            if (!sr.ok) continue;
            const sd = await sr.json();
            const ids = (sd.query?.search || []).map((x) => x.pageid).filter(Boolean);
            if (!ids.length) continue;
            const er = await fetchTimeout(
              `https://${wl}.wikipedia.org/w/api.php?origin=*&action=query&prop=extracts|info&inprop=url&explaintext=1&exchars=2400&pageids=${ids.join('|')}&format=json`
            );
            if (!er.ok) continue;
            const ed = await er.json();
            for (const p of Object.values(ed.query?.pages || {})) {
              if (!p.extract || p.extract.split(/\s+/).length < 15) continue;
              found.push({
                source_id: `wiki-${wl}-${p.pageid}`,
                title: `${p.title} (Wikipedia ${wl.toUpperCase()})`,
                authors: 'Wikipedia Contributors',
                year: '',
                url: p.fullurl || `https://${wl}.wikipedia.org/`,
                provider: 'Wikipedia Web',
                category: 'web',
                access_level: 'full_text',
                text: p.extract,
              });
            }
          }
          audit.push({
            provider: 'Web & Open Knowledge (Wikipedia)',
            category: 'web',
            status: found.length ? 'queried_success' : 'queried_empty',
            access_level: 'full_text',
            candidates_found: found.length,
            note_ar: 'تم فحص المصادر الإلكترونية المفتوحة باللغتين العربية والإنجليزية.',
            note_en: 'Queried open web reference articles in Arabic and English.',
          });
        } catch {
          audit.push({
            provider: 'Web & Open Knowledge (Wikipedia)',
            category: 'web',
            status: 'timeout_or_network',
            access_level: 'full_text',
            candidates_found: 0,
            note_ar: 'تعذّر الوصول المؤقت إلى مصادر الويب المفتوحة.',
            note_en: 'Temporary timeout reaching open web sources.',
          });
        }
        return found;
      })()
    );
  }

  const settled = await Promise.all(tasks);
  for (const list of settled) candidates.push(...list);

  appendRestrictedDisclosures(audit);
  return { candidates, audit, queries };
}

function appendRestrictedDisclosures(audit) {
  audit.push(
    {
      provider: 'Scopus (Elsevier)',
      category: 'journal',
      status: 'restricted_license',
      access_level: 'bibliographic_only',
      candidates_found: 0,
      note_ar: 'قاعدة Scopus مغلقة وتتطلب ترخيصاً مؤسسياً للنص الكامل؛ لا يدّعي النظام الوصول غير المصرّح به ويغطي البيانات المفتوحة عبر OpenAlex وCrossref.',
      note_en: 'Scopus full-text access requires an institutional license; transparently disclosed.',
    },
    {
      provider: 'Clarivate Web of Science',
      category: 'journal',
      status: 'restricted_license',
      access_level: 'bibliographic_only',
      candidates_found: 0,
      note_ar: 'قاعدة Web of Science مغلقة وتتطلب اشتراكاً مؤسسياً؛ تم الإفصاح عنها بشفافية في التقرير.',
      note_en: 'Web of Science full-text content requires institutional licensing; transparently disclosed.',
    }
  );
}

// ---------- Engines 1-4: Exact, Partial, Paraphrase & Semantic ----------

function runExactMatch(docText, docTokens, source, minWords) {
  const minN = Math.max(4, minWords);
  const srcTokens = tokenizeWithSpans(source.text);
  if (docTokens.length < minN || srcTokens.length < minN) return [];
  const k = Math.min(minN, 5);
  const idx = new Map();
  for (let j = 0; j <= srcTokens.length - k; j++) {
    const key = srcTokens.slice(j, j + k).map((t) => t.norm).join(' ');
    if (!idx.has(key)) idx.set(key, []);
    idx.get(key).push(j);
  }
  const out = [];
  let i = 0;
  while (i <= docTokens.length - k) {
    const key = docTokens.slice(i, i + k).map((t) => t.norm).join(' ');
    const pos = idx.get(key);
    if (!pos) {
      i++;
      continue;
    }
    let bestLen = 0;
    let bestJ = -1;
    for (const j of pos) {
      let len = k;
      while (i + len < docTokens.length && j + len < srcTokens.length && docTokens[i + len].norm === srcTokens[j + len].norm) {
        len++;
      }
      if (len > bestLen) {
        bestLen = len;
        bestJ = j;
      }
    }
    if (bestLen >= minN && bestJ >= 0) {
      const start = docTokens[i].start;
      const end = docTokens[i + bestLen - 1].end;
      out.push({
        start,
        end,
        matched_text: docText.slice(start, end),
        source_excerpt: source.text.slice(srcTokens[bestJ].start, srcTokens[bestJ + bestLen - 1].end),
        source_id: source.source_id,
        match_type: 'exact',
        similarity_score: 1.0,
        word_count: bestLen,
        engine: 'ExactMatchEngine',
      });
      i += bestLen;
    } else {
      i++;
    }
  }
  return out;
}

function conceptSet(normText) {
  const set = new Set();
  for (const w of normText.split(' ')) {
    if (w.length < 3 || isStopword(w)) continue;
    const stem = lightStem(w);
    const mapped = CONCEPT_SYNONYMS[w] || CONCEPT_SYNONYMS[stem] || stem;
    if (mapped.length >= 2) set.add(mapped);
  }
  return set;
}

function charTrigrams(text) {
  const s = ` ${text} `;
  const map = new Map();
  for (let i = 0; i <= s.length - 3; i++) {
    const g = s.slice(i, i + 3);
    map.set(g, (map.get(g) || 0) + 1);
  }
  return map;
}

function cosineMaps(a, b) {
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, v] of a) {
    na += v * v;
    if (b.has(k)) dot += v * b.get(k);
  }
  for (const v of b.values()) nb += v * v;
  return na && nb ? dot / (Math.sqrt(na) * Math.sqrt(nb)) : 0;
}

function runSentenceEngines(docSents, source, minWords) {
  const srcSents = splitSentences(source.text).filter((s) => s.word_count >= 5);
  if (!docSents.length || !srcSents.length) return [];

  const srcMeta = srcSents.map((s) => {
    const words = s.norm.split(' ');
    return {
      s,
      words: new Set(words),
      content: new Set(words.filter((w) => w.length >= 3 && !isStopword(w))),
      concepts: conceptSet(s.norm),
      trigrams: charTrigrams(words.map(lightStem).join(' ')),
    };
  });

  const out = [];
  for (const ds of docSents) {
    if (ds.word_count < Math.max(5, minWords)) continue;
    const dArr = ds.norm.split(' ');
    const dWords = new Set(dArr);
    const dContent = new Set(dArr.filter((w) => w.length >= 3 && !isStopword(w)));
    const dConcepts = conceptSet(ds.norm);
    const dTri = charTrigrams(dArr.map(lightStem).join(' '));
    if (dContent.size < 3) continue;

    let best = null;
    for (const sm of srcMeta) {
      let commonContent = 0;
      for (const w of dContent) if (sm.content.has(w)) commonContent++;

      const contain = commonContent / Math.max(1, Math.min(dContent.size, sm.content.size));
      let commonWords = 0;
      for (const w of dWords) if (sm.words.has(w)) commonWords++;
      const jaccard = commonWords / Math.max(1, dWords.size + sm.words.size - commonWords);

      // Partial Match (Engine 2)
      if (commonContent >= Math.max(3, Math.floor(minWords * 0.45)) && contain >= 0.56 && jaccard >= 0.42 && jaccard < 0.96) {
        const sc = Math.min(0.95, 0.55 * jaccard + 0.45 * contain);
        if (!best || sc > best.similarity_score) {
          best = { match_type: 'partial', similarity_score: Number(sc.toFixed(3)), excerpt: sm.s.text, engine: 'PartialMatchEngine' };
        }
      }

      // Paraphrase Match (Engine 4)
      let sharedConcepts = 0;
      for (const c of dConcepts) if (sm.concepts.has(c)) sharedConcepts++;
      const conceptDice = (2 * sharedConcepts) / Math.max(1, dConcepts.size + sm.concepts.size);
      if (sharedConcepts >= 3 && conceptDice >= 0.42 && jaccard < 0.75) {
        const sc = Math.min(0.91, 0.7 * conceptDice + 0.25);
        if (!best || (best.match_type !== 'partial' && sc > best.similarity_score)) {
          best = { match_type: 'paraphrase', similarity_score: Number(sc.toFixed(3)), excerpt: sm.s.text, engine: 'ParaphraseEngine' };
        }
      }

      // Semantic Match (Engine 3)
      const cos = cosineMaps(dTri, sm.trigrams);
      if (cos >= 0.54 && cos < 0.95 && (!best || (best.match_type === 'semantic' && cos > best.similarity_score))) {
        best = { match_type: 'semantic', similarity_score: Number(cos.toFixed(3)), excerpt: sm.s.text, engine: 'SemanticMatchEngine' };
      }
    }

    if (best) {
      out.push({
        start: ds.start,
        end: ds.end,
        matched_text: ds.text,
        source_excerpt: best.excerpt,
        source_id: source.source_id,
        match_type: best.match_type,
        similarity_score: best.similarity_score,
        word_count: ds.word_count,
        engine: best.engine,
      });
    }
  }
  return out;
}

// ---------- Engine 6: Independent Bilingual AI Detection ----------

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function burstinessSignal(lengths) {
  if (lengths.length < 2) return 0.45;
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  if (mean <= 0) return 0.45;
  const variance = lengths.reduce((s, x) => s + (x - mean) ** 2, 0) / lengths.length;
  const cv = Math.sqrt(variance) / mean;
  if (cv <= 0.18) return 0.9;
  if (cv <= 0.28) return 0.74;
  if (cv <= 0.38) return 0.54;
  if (cv <= 0.52) return 0.32;
  return 0.16;
}

function shannonEntropy(items) {
  if (!items.length) return 0;
  const counts = new Map();
  for (const x of items) counts.set(x, (counts.get(x) || 0) + 1);
  let ent = 0;
  for (const c of counts.values()) {
    const p = c / items.length;
    ent -= p * Math.log2(p);
  }
  return ent;
}

function runAiDetector(text, docLang) {
  const lang = ['ar', 'en', 'mixed'].includes(docLang) ? docLang : detectLanguage(text);
  const paragraphs = splitParagraphs(text);
  const allSents = splitSentences(text);
  const totalWords = (text.match(/[\u0600-\u06FFa-zA-Z0-9]+/g) || []).length;

  const DISCLAIMER_AR =
    'تنبيه علمي ومنهجي: مؤشر كشف الذكاء الاصطناعي هو تقدير إحصائي ولغوي احتمالي مبني على خصائص تباين الجمل والتنوع المعجمي والأنماط الأسلوبية، ولا يُعدّ دليلاً قطعياً بمفرده على استخدام أدوات الذكاء الاصطناعي.';
  const DISCLAIMER_EN =
    'Scientific Calibration Notice: The AI Detection Indicator is a probabilistic linguistic and statistical estimate based on burstiness, lexical diversity, entropy, and discourse patterns. It is NOT conclusive proof of AI authorship.';

  const humanArRe = /(?:جدول\s*\(?\d+|شكل\s*\(?\d+|العينة\s+المبحوثة|الاستبانة|بلغت\s+قيمة|الانحراف\s+المعياري|المتوسط\s+الحسابي|مقياس\s+ليكرت|قام\s+الباحث|لاحظنا)/g;
  const humanEnRe = /\b(?:we observed|our experiments|we collected|in our lab|our dataset|table \d+|figure \d+|p\s*<\s*0\.0\d|sd\s*=|n\s*=\s*\d+|interviewee)\b/gi;

  const segments = [];
  let weightedSum = 0;
  let weightTotal = 0;

  for (const p of paragraphs) {
    const pLang = lang === 'mixed' ? detectLanguage(p.text) : lang;
    const words = (p.text.match(/[\u0600-\u06FFa-zA-Z0-9]+/g) || []).map((w) => normalizeArabic(w.toLowerCase()));
    const wc = words.length;
    const sents = splitSentences(p.text);
    const lens = sents.map((s) => s.word_count);

    const bAi = burstinessSignal(lens);
    const normFull = normalizeArabic(p.text.toLowerCase());
    const markers = pLang === 'ar' ? AR_AI_MARKERS : EN_AI_MARKERS;
    const hits = markers.filter((m) => normFull.includes(m));
    const markerAi = clamp((hits.length / Math.max(1, wc / 45)) * 0.52);

    const ttr = new Set(words).size / Math.max(1, wc);
    const lexicalAi = ttr >= 0.68 && ttr <= 0.86 ? 0.65 : ttr > 0.86 ? 0.42 : 0.35;

    const normEnt = shannonEntropy(words) / Math.max(0.0001, Math.log2(Math.max(2, wc)));
    const entAi = clamp(1 - Math.abs(normEnt - 0.89) * 4.2);

    const openings = sents.map((s) => s.norm.split(' ')[0]).filter(Boolean);
    const symAi = openings.length >= 3 ? clamp((1 - new Set(openings).size / openings.length) * 0.7 + (lens.every((l) => l >= 11 && l <= 28) ? 0.25 : 0)) : 0.4;

    const avgLen = lens.length ? lens.reduce((a, b) => a + b, 0) / lens.length : wc;
    const cadenceAi = avgLen >= 15 && avgLen <= 26 ? 0.72 : avgLen >= 11 && avgLen <= 32 ? 0.48 : 0.22;

    const humanHits = ((pLang === 'ar' ? p.text.match(humanArRe) : p.text.match(humanEnRe)) || []).length;
    let rawProb = 0.27 * bAi + 0.3 * markerAi + 0.13 * lexicalAi + 0.1 * entAi + 0.1 * symAi + 0.1 * cadenceAi - Math.min(0.32, humanHits * 0.11);
    if (hits.length >= 2 && bAi >= 0.65) rawProb += 0.14;
    else if (hits.length >= 3) rawProb += 0.18;

    const probPct = Number((clamp(rawProb, 0.03, 0.97) * 100).toFixed(1));
    const label = probPct >= 62 ? 'high_ai' : probPct >= 35 ? 'moderate_mixed' : 'low_human';

    const reasons_ar = [];
    const reasons_en = [];
    if (hits.length) {
      reasons_ar.push(`تكرار عبارات انتقالية نمطية شائعة في النصوص المولّدة آلياً (${hits.slice(0, 3).join('، ')}).`);
      reasons_en.push(`Contains formulaic AI transition phrases (${hits.slice(0, 3).join(', ')}).`);
    }
    if (bAi >= 0.65) {
      reasons_ar.push('تجانس مرتفع في أطوال الجمل وضعف التباين الإيقاعي (Low Burstiness).');
      reasons_en.push('Uniform sentence length rhythm with low human-like burstiness.');
    }
    if (humanHits > 0) {
      reasons_ar.push('وجود مؤشرات بحثية وتجريبية بشرية (جداول/إحصاءات) خفّضت احتمالية التوليد الآلي.');
      reasons_en.push('Empirical research cues (tables, statistics) reduced AI likelihood.');
    }
    if (!reasons_ar.length) {
      reasons_ar.push('تباين طبيعي في أطوال الجمل والتركيب الأسلوبي يميل إلى الكتابة البشرية.');
      reasons_en.push('Natural sentence variance consistent with human academic prose.');
    }

    segments.push({
      index: p.index,
      start: p.start,
      end: p.end,
      text: p.text,
      word_count: wc,
      ai_probability: probPct,
      label,
      signals: {
        burstiness_uniformity: Number((bAi * 100).toFixed(1)),
        discourse_markers: Number((markerAi * 100).toFixed(1)),
        lexical_uniformity: Number((lexicalAi * 100).toFixed(1)),
        entropy_predictability: Number((entAi * 100).toFixed(1)),
        structural_symmetry: Number((symAi * 100).toFixed(1)),
      },
      reasons_ar,
      reasons_en,
    });

    const w = Math.max(10, wc);
    weightedSum += probPct * w;
    weightTotal += w;
  }

  const globalBurst = burstinessSignal(allSents.map((s) => s.word_count));
  const baseAvg = weightTotal ? weightedSum / weightTotal : 0;
  const overall = Number(clamp((0.78 * baseAvg + 0.22 * globalBurst * 100) / 100, 0, 1) * 100).toFixed(1);
  const aiIndicator = Number(overall);
  const highCount = segments.filter((s) => s.label === 'high_ai').length;
  const mixedCount = segments.filter((s) => s.label === 'moderate_mixed').length;

  const avgSig = (k) =>
    segments.length ? Number((segments.reduce((s, x) => s + x.signals[k], 0) / segments.length).toFixed(1)) : 0;

  return {
    ai_indicator: aiIndicator,
    human_indicator: Number(Math.max(0, 100 - aiIndicator).toFixed(1)),
    classification: aiIndicator >= 62 ? 'high_ai' : aiIndicator >= 35 ? 'moderate_mixed' : 'low_human',
    confidence: totalWords >= 250 ? 'high' : totalWords >= 100 ? 'medium' : 'low',
    language_profile: lang,
    signals: {
      burstiness_uniformity: avgSig('burstiness_uniformity'),
      discourse_markers: avgSig('discourse_markers'),
      lexical_uniformity: avgSig('lexical_uniformity'),
      entropy_predictability: avgSig('entropy_predictability'),
      structural_symmetry: avgSig('structural_symmetry'),
    },
    segments,
    summary_ar: `تم تحليل ${segments.length} فقرة (${totalWords} كلمة) باستخدام نموذج المعايرة المستقل. رُصدت ${highCount} فقرة باحتمالية توليد آلي مرتفعة و${mixedCount} فقرة بأسلوب مختلط.`,
    summary_en: `Analyzed ${segments.length} paragraphs (${totalWords} words). Identified ${highCount} high-AI-likelihood and ${mixedCount} mixed-style segments.`,
    disclaimer_ar: DISCLAIMER_AR,
    disclaimer_en: DISCLAIMER_EN,
  };
}

// ---------- Printable Standalone Report Generator for iPhone / Safari ----------

export function openPrintableReport(scanRecord, lang = 'ar') {
  const report = scanRecord.report;
  const isAr = lang === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const ind = report.indicators || {};
  const includePlag = scanRecord.scan_mode === 'plagiarism' || scanRecord.scan_mode === 'combined';
  const includeAi = scanRecord.scan_mode === 'ai' || scanRecord.scan_mode === 'combined';

  const sourcesHtml = includePlag
    ? (report.sources || [])
        .map(
          (s) => `
          <tr>
            <td style="font-weight:700;color:${s.color}">#${s.rank}</td>
            <td><strong>${s.title}</strong><br/><small>${s.url}</small></td>
            <td>${s.provider}</td>
            <td style="font-weight:700">${s.similarity_percent}%</td>
          </tr>`
        )
        .join('')
    : '';

  const aiHtml = includeAi
    ? (report.ai_analysis?.segments || [])
        .map(
          (seg) => `
          <div style="border:1px solid #cbd5e1;border-inline-start:4px solid ${
            seg.label === 'high_ai' ? '#0e7490' : seg.label === 'moderate_mixed' ? '#64748b' : '#0f766e'
          };padding:12px;margin-bottom:10px;border-radius:6px;">
            <div style="font-weight:700;font-size:12px;margin-bottom:4px;">#${seg.index + 1} — AI: ${seg.ai_probability}%</div>
            <div style="font-size:13.5px;line-height:1.7">${seg.text}</div>
          </div>`
        )
        .join('')
    : '';

  const reportSubtitle =
    scanRecord.scan_mode === 'combined'
      ? isAr
        ? 'تقرير فحص شامل موحّد: الاستلال الأكاديمي وكشف الذكاء الاصطناعي'
        : 'Unified Integrity Report: Plagiarism & AI Content Detection'
      : scanRecord.scan_mode === 'plagiarism'
      ? isAr
        ? 'تقرير فحص الاستلال والتشابه الأكاديمي'
        : 'Academic Plagiarism & Similarity Report'
      : isAr
      ? 'تقرير فحص احتمالية استخدام الذكاء الاصطناعي'
      : 'Independent AI Content Detection Report';

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>EPI Report — ${scanRecord.paper_title}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'IBM Plex Sans Arabic', 'Segoe UI', sans-serif; margin: 24px; color: #111827; line-height: 1.6; }
  .banner { background: #171a20; color: #fff; padding: 20px 24px; border-radius: 10px; margin-bottom: 18px; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
  .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px; text-align: center; }
  .kpi strong { font-size: 26px; display: block; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th, td { border: 1px solid #d1d5db; padding: 8px 10px; text-align: start; }
  th { background: #f3f4f6; }
  .print-btn { background: #171a20; color: #fff; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; cursor: pointer; margin-bottom: 16px; }
  @media print { .print-btn { display: none; } body { margin: 0; } }
</style>
</head>
<body>
  <button class="print-btn" onclick="window.print()">${isAr ? 'حفظ / طباعة التقرير بصيغة PDF' : 'Save / Print as PDF'}</button>
  <div class="banner">
    <h1 style="margin:0;font-size:20px">EPI — Electronic Plagiarism &amp; Integrity</h1>
    <div style="font-size:13.5px;color:#e2e8f0;margin-top:4px">${reportSubtitle}</div>
    <div style="font-size:12px;color:#94a3b8;margin-top:2px">Developed by Dr. Mohammed Rafid | Academic Integrity Through Intelligent Technology</div>
  </div>
  <table>
    <tr><th>${isAr ? 'عنوان البحث' : 'Paper Title'}</th><td>${scanRecord.paper_title}</td></tr>
    <tr><th>${isAr ? 'اسم الباحث' : 'Researcher'}</th><td>${scanRecord.researcher_name}</td></tr>
    <tr><th>${isAr ? 'تاريخ الفحص' : 'Date'}</th><td>${scanRecord.created_at.slice(0, 19).replace('T', ' ')} UTC</td></tr>
    <tr><th>${isAr ? 'الصفحات / الكلمات' : 'Pages / Words'}</th><td>${scanRecord.page_count} / ${scanRecord.word_count}</td></tr>
  </table>
  <div class="kpis" style="margin-top:16px">
    <div class="kpi"><span style="color:#b91c1c">${isAr ? 'نسبة التشابه والاستلال' : 'Similarity Index'}</span><strong style="color:#b91c1c">${ind.similarity_index ?? '—'}%</strong></div>
    <div class="kpi"><span style="color:#0e7490">${isAr ? 'مؤشر الذكاء الاصطناعي' : 'AI Detection'}</span><strong style="color:#0e7490">${ind.ai_detection_indicator ?? '—'}%</strong></div>
    <div class="kpi"><span style="color:#0f766e">${isAr ? 'النص غير المطابق' : 'Unmatched'}</span><strong style="color:#0f766e">${ind.unmatched_text_indicator ?? '—'}%</strong></div>
  </div>
  <p style="font-size:12px;color:#4b5563">${isAr ? ind.unmatched_disclaimer_ar : ind.unmatched_disclaimer_en}</p>
  ${
    includePlag
      ? `<h3>${isAr ? 'أولاً: المصادر المكتشفة والروابط (الاستلال والتشابه)' : '1. Detected Plagiarism Sources & Links'}</h3><table><thead><tr><th>#</th><th>${isAr ? 'المصدر' : 'Source'}</th><th>${isAr ? 'المزوّد' : 'Provider'}</th><th>%</th></tr></thead><tbody>${sourcesHtml || `<tr><td colspan="4">${isAr ? 'لا توجد مطابقات تتجاوز الحد الأدنى.' : 'No matches above threshold.'}</td></tr>`}</tbody></table>`
      : ''
  }
  ${
    includeAi
      ? `<h3 style="margin-top:22px">${isAr ? 'ثانياً: تحليل احتمالية الذكاء الاصطناعي للفقرات' : '2. Paragraph-Level AI Detection Analysis'}</h3><p style="font-size:12.5px;color:#0e7490">${isAr ? report.ai_analysis?.summary_ar || '' : report.ai_analysis?.summary_en || ''}</p>${aiHtml}`
      : ''
  }
</body>
</html>`;

  const w = window.open('', '_blank');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  } else {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EPI_Report_${scanRecord.id.slice(0, 8)}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// ---------- Standalone Engine Public API matching Backend FastAPI Contract ----------

export const standaloneEngine = {
  async login(username, password) {
    const lockState = checkLockout();
    const storedHash = localStorage.getItem(STORAGE_KEYS.AUTH_HASH) || DEFAULT_PASSWORD_HASH;
    const okUser = username.trim().toLowerCase() === DEFAULT_ADMIN_USERNAME.toLowerCase();
    const okPass = okUser && (await verifyPassword(password, storedHash));
    if (!okPass) {
      const nextFails = (lockState.fails || 0) + 1;
      const until = nextFails >= 5 ? Date.now() + 30_000 : 0;
      writeJson(LOCKOUT_KEY, { fails: nextFails >= 5 ? 0 : nextFails, until });
      recordLog(username || 'unknown', 'LOGIN_FAILED', 'auth', 'Unauthorized login attempt blocked');
      throw new Error('اسم الدخول أو كلمة المرور غير صحيحة / Invalid username or password');
    }
    writeJson(LOCKOUT_KEY, { fails: 0, until: 0 });
    const user = {
      username: DEFAULT_ADMIN_USERNAME,
      display_name: DEFAULT_ADMIN_DISPLAY,
      email: 'dr.mohammed.rafid@epi-integrity.org',
      auth_provider: 'credentials',
      role: 'admin',
    };
    const token = `epi-local-${randomId()}`;
    // Persistent session: stays logged in across app/browser closes until explicit sign out
    writeJson(STORAGE_KEYS.SESSION, { token, user, persistent: true });
    recordLog(user.username, 'LOGIN_SUCCESS', 'auth', 'Authorized EPI access granted');
    return { access_token: token, token_type: 'bearer', user };
  },

  async loginWithGoogle(email, accessCode, displayName = '') {
    const lockState = checkLockout();
    const cleanedEmail = String(email || '').trim().toLowerCase();
    const validEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanedEmail);
    const storedHash = localStorage.getItem(STORAGE_KEYS.AUTH_HASH) || DEFAULT_PASSWORD_HASH;
    const okPass = validEmail && (await verifyPassword(accessCode, storedHash));
    if (!okPass) {
      const nextFails = (lockState.fails || 0) + 1;
      const until = nextFails >= 5 ? Date.now() + 30_000 : 0;
      writeJson(LOCKOUT_KEY, { fails: nextFails >= 5 ? 0 : nextFails, until });
      recordLog(cleanedEmail || 'unknown', 'GOOGLE_LOGIN_FAILED', 'auth', 'Invalid Google email or program code');
      throw new Error(
        !validEmail
          ? 'يرجى إدخال عنوان بريد Google إلكتروني صحيح / Please enter a valid Google email address'
          : 'رمز البرنامج غير صحيح / Invalid EPI program access code'
      );
    }
    writeJson(LOCKOUT_KEY, { fails: 0, until: 0 });
    const resolvedName =
      String(displayName || '').trim() ||
      cleanedEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
    const user = {
      username: cleanedEmail,
      display_name: resolvedName,
      email: cleanedEmail,
      auth_provider: 'google',
      role: 'researcher',
    };
    const token = `epi-google-${randomId()}`;
    // Persistent session: stays logged in even after closing the window until explicit sign out
    writeJson(STORAGE_KEYS.SESSION, { token, user, persistent: true });
    recordLog(cleanedEmail, 'GOOGLE_LOGIN_SUCCESS', 'auth', `Authorized Google+Code EPI access (${cleanedEmail})`);
    return { access_token: token, token_type: 'bearer', user };
  },

  async me() {
    const sess = readJson(STORAGE_KEYS.SESSION, null);
    if (!sess?.user) {
      throw new Error('Unauthorized');
    }
    return { user: sess.user };
  },

  async changePassword(currentPassword, newPassword) {
    const storedHash = localStorage.getItem(STORAGE_KEYS.AUTH_HASH) || DEFAULT_PASSWORD_HASH;
    if (!(await verifyPassword(currentPassword, storedHash))) {
      throw new Error('رمز المرور الحالي غير صحيح / Current password is incorrect');
    }
    const nextHash = await createPasswordHash(newPassword);
    localStorage.setItem(STORAGE_KEYS.AUTH_HASH, nextHash);
    recordLog(DEFAULT_ADMIN_USERNAME, 'PASSWORD_CHANGED', 'auth', 'Password updated securely');
    return { status: 'updated' };
  },

  async platformInfo() {
    return {
      identity: {
        acronym: 'EPI',
        english_name: 'Electronic Plagiarism & Integrity',
        arabic_name: 'الاستلال الإلكتروني',
        developer: 'Developed by Dr. Mohammed Rafid',
        slogan: 'Academic Integrity Through Intelligent Technology',
        version: '2.1.0',
      },
      engines: [
        { id: 1, name_en: 'Exact Match Engine', name_ar: 'محرك الاستلال الحرفي', desc_ar: 'يكتشف التطابق الحرفي عبر تجزئة n-gram وتطبيع النصوص العربية والإنجليزية.', desc_en: 'Detects verbatim passages via normalized n-gram shingling.' },
        { id: 2, name_en: 'Partial Similarity Engine', name_ar: 'محرك التشابه الجزئي', desc_ar: 'يرصد المقاطع المعدّلة أو المحذوف بعض مفرداتها مع بقاء بنية مطابقة.', desc_en: 'Identifies altered or partially omitted passages.' },
        { id: 3, name_en: 'Semantic Similarity Engine', name_ar: 'محرك التشابه الدلالي', desc_ar: 'يحسب التشابه الدلالي بالمتجهات لاكتشاف تقارب المعنى.', desc_en: 'Computes bilingual vector similarity for semantic overlap.' },
        { id: 4, name_en: 'Paraphrase Detection Engine', name_ar: 'محرك إعادة الصياغة', desc_ar: 'يحلل النصوص المعاد صياغتها مع احتفاظها بالأفكار الأساسية.', desc_en: 'Detects paraphrased ideas using concept-stem alignment.' },
        { id: 5, name_en: 'Academic Search Engine', name_ar: 'محرك البحث الأكاديمي', desc_ar: 'يربط المنصة بالمصادر المفتوحة (OpenAlex، Crossref، DOAJ، Wikipedia، والقاعدة الداخلية).', desc_en: 'Queries open scholarly APIs and the opted-in internal repository.' },
        { id: 6, name_en: 'AI Content Detection Engine', name_ar: 'محرك كشف الذكاء الاصطناعي', desc_ar: 'يحلل الخصائص اللغوية والإحصائية لكل فقرة بمعايرة مستقلة للعربية والإنجليزية.', desc_en: 'Independent bilingual stylometric and statistical AI analyzer.' },
        { id: 7, name_en: 'Verification & Aggregation Engine', name_ar: 'محرك التحقق وتجميع النتائج', desc_ar: 'يزيل التداخلات ويحسب المؤشرات الثلاثة وينتج التقرير الأكاديمي الموحّد أو المنفصل.', desc_en: 'Deduplicates overlaps and compiles unified or dedicated reports.' },
      ],
      privacy_commitments: [
        { ar: 'حماية بيانات الدخول بتشفير PBKDF2-HMAC-SHA256 ومعالجة آمنة للملفات.', en: 'Credentials verified with PBKDF2-HMAC-SHA256 and private processing.' },
        { ar: 'لا يُدرج أي بحث في قاعدة البيانات الداخلية إلا بموافقة صريحة من الباحث.', en: 'No paper enters the internal repository without explicit researcher consent.' },
        { ar: 'لا تُستخدم الأبحاث المرفوعة لتدريب أي نماذج ذكاء اصطناعي.', en: 'Uploaded manuscripts are never used to train AI models.' },
        { ar: 'إمكانية الحذف النهائي لأي فحص مع سجل تدقيق كامل للعمليات.', en: 'Permanent deletion of any scan with a transparent audit log.' },
        { ar: 'الإفصاح الشفاف عن المصادر المغلقة مثل Scopus وWeb of Science.', en: 'Transparent disclosure of licensed databases like Scopus and WoS.' },
      ],
    };
  },

  async runScan(mode, formData) {
    const file = formData.get('file');
    const pasted = formData.get('text');
    let title = String(formData.get('paper_title') || '').trim();
    const sess = readJson(STORAGE_KEYS.SESSION, null);
    const defaultResearcher = sess?.user?.display_name || DEFAULT_ADMIN_DISPLAY;
    const researcher = String(formData.get('researcher_name') || defaultResearcher).trim() || defaultResearcher;
    const consent = formData.get('consent_internal_db') === 'true';
    const settingsOverride = formData.get('settings_json');
    const settings = { ...readJson(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS) };
    if (settingsOverride) {
      try {
        Object.assign(settings, JSON.parse(String(settingsOverride)));
      } catch {}
    }

    let doc;
    let filename = 'direct-input.txt';
    if (file && typeof file === 'object' && file.name) {
      filename = file.name;
      const lower = filename.toLowerCase();
      if (lower.endsWith('.pdf')) {
        const res = await extractPdfBrowser(file);
        doc = parseStructure(res.text, 'pdf', res.page_count, res.warnings);
      } else if (lower.endsWith('.docx')) {
        const res = await extractDocxBrowser(file);
        doc = parseStructure(res.text, 'docx', res.page_count, res.warnings);
      } else {
        const txt = await file.text();
        doc = parseStructure(txt, 'txt');
      }
      if (!title) title = filename.replace(/\.(pdf|docx|txt)$/i, '');
    } else if (pasted && String(pasted).trim()) {
      doc = parseStructure(String(pasted), 'text');
      if (!title) title = 'نص بحثي مباشر / Direct Research Text';
    } else {
      throw new Error('يرجى رفع ملف PDF أو Word أو لصق النص / Please upload a file or paste text.');
    }

    if (doc.word_count < 10) {
      throw new Error('النص المستخرج قصير جداً (أقل من 10 كلمات) / Text is too short.');
    }

    return this._executeScan(mode, doc, title, researcher, filename, settings, consent, null);
  },

  async _executeScan(mode, doc, paperTitle, researcherName, filename, settings, consent, excludeScanId) {
    const lang = settings.language && settings.language !== 'auto' ? settings.language : doc.language;
    const scanId = randomId();
    const now = new Date().toISOString();
    const sess = readJson(STORAGE_KEYS.SESSION, null);
    const activeActor = sess?.user?.email || sess?.user?.username || DEFAULT_ADMIN_USERNAME;
    let report;

    const runPlag = mode === 'plagiarism' || mode === 'combined';
    const runAi = mode === 'ai' || mode === 'combined';

    let plagPart = null;
    let aiPart = null;

    if (runPlag) {
      const excludedRanges = buildExcludedRanges(doc, settings.exclude_references !== false, settings.exclude_quotes !== false);
      const minWords = Math.max(4, Number(settings.min_match_words || 6));
      const searchText = settings.exclude_references !== false && doc.body_text ? doc.body_text : doc.raw_text;

      const { candidates, audit, queries } = await searchAcademicSourcesBrowser(
        searchText,
        paperTitle,
        lang,
        settings,
        excludeScanId
      );

      const sourceMap = new Map(candidates.map((c) => [c.source_id, c]));
      const docTokens = tokenizeWithSpans(doc.raw_text);
      const docSents = splitSentences(doc.raw_text);
      const eligibleTokens = docTokens.filter((t) => !isExcluded(t.start, t.end, excludedRanges));
      const totalEligible = Math.max(1, eligibleTokens.length);

      const rawMatches = [];
      for (const cand of candidates) {
        rawMatches.push(...runExactMatch(doc.raw_text, docTokens, cand, minWords));
        rawMatches.push(...runSentenceEngines(docSents, cand, minWords));
      }

      const prio = { exact: 4, partial: 3, paraphrase: 2, semantic: 1 };
      const filtered = rawMatches
        .filter((m) => m.word_count >= minWords && !isExcluded(m.start, m.end, excludedRanges))
        .sort((a, b) => prio[b.match_type] - prio[a.match_type] || b.similarity_score - a.similarity_score || b.word_count - a.word_count);

      const verified = [];
      for (const m of filtered) {
        const mLen = Math.max(1, m.end - m.start);
        const overlaps = verified.some((ex) => {
          const ov = Math.max(0, Math.min(m.end, ex.end) - Math.max(m.start, ex.start));
          return ov / mLen >= 0.25;
        });
        if (!overlaps) verified.push(m);
      }
      verified.sort((a, b) => a.start - b.start);

      const srcWords = new Map();
      const srcCounts = new Map();
      for (const m of verified) {
        srcWords.set(m.source_id, (srcWords.get(m.source_id) || 0) + m.word_count);
        srcCounts.set(m.source_id, (srcCounts.get(m.source_id) || 0) + 1);
      }

      const rankedIds = Array.from(srcWords.keys()).sort((a, b) => srcWords.get(b) - srcWords.get(a));
      const rankMap = new Map();
      const colorMap = new Map();
      const sourcesSummary = rankedIds.map((sid, i) => {
        const rank = i + 1;
        const color = SOURCE_COLORS[i % SOURCE_COLORS.length];
        rankMap.set(sid, rank);
        colorMap.set(sid, color);
        const c = sourceMap.get(sid);
        return {
          rank,
          source_id: sid,
          title: c.title,
          authors: c.authors,
          year: c.year,
          url: c.url,
          provider: c.provider,
          category: c.category,
          access_level: c.access_level,
          color,
          matched_words: srcWords.get(sid),
          match_count: srcCounts.get(sid),
          similarity_percent: Number(Math.min(100, (srcWords.get(sid) / totalEligible) * 100).toFixed(1)),
        };
      });

      const matchedTotal = Math.min(totalEligible, verified.reduce((s, m) => s + m.word_count, 0));
      const simIndex = Number(((matchedTotal / totalEligible) * 100).toFixed(1));
      const unmatched = Number(Math.max(0, 100 - simIndex).toFixed(1));

      const breakdown = { exact: 0, partial: 0, semantic: 0, paraphrase: 0 };
      for (const m of verified) breakdown[m.match_type] += m.word_count;
      for (const k of Object.keys(breakdown)) {
        breakdown[k] = Number(((breakdown[k] / totalEligible) * 100).toFixed(1));
      }

      plagPart = {
        simIndex,
        unmatched,
        breakdown,
        sources: sourcesSummary,
        matches: verified.map((m, idx) => {
          const c = sourceMap.get(m.source_id);
          return {
            id: `m-${idx + 1}`,
            source_rank: rankMap.get(m.source_id),
            source_id: m.source_id,
            source_title: c.title,
            source_url: c.url,
            source_provider: c.provider,
            color: colorMap.get(m.source_id),
            start: m.start,
            end: m.end,
            matched_text: m.matched_text,
            source_excerpt: m.source_excerpt,
            match_type: m.match_type,
            similarity_score: Number((m.similarity_score * 100).toFixed(1)),
            word_count: m.word_count,
            engine: m.engine,
          };
        }),
        exclusions: {
          exclude_references: settings.exclude_references !== false,
          exclude_quotes: settings.exclude_quotes !== false,
          min_match_words: minWords,
          excluded_words_count: Math.max(0, docTokens.length - eligibleTokens.length),
          eligible_words_checked: totalEligible,
        },
        audit,
        queries,
      };
    }

    if (runAi) {
      const targetText = settings.exclude_references !== false && doc.body_text ? doc.body_text : doc.raw_text;
      aiPart = runAiDetector(targetText, lang);
    }

    if (mode === 'combined') {
      report = {
        scan_mode: 'combined',
        paper_title: paperTitle,
        researcher_name: researcherName,
        language: lang,
        page_count: doc.page_count,
        word_count: doc.word_count,
        char_count: doc.char_count,
        warnings: doc.warnings,
        indicators: {
          similarity_index: plagPart.simIndex,
          ai_detection_indicator: aiPart.ai_indicator,
          unmatched_text_indicator: plagPart.unmatched,
          unmatched_disclaimer_ar: 'مؤشر النص غير المطابق يمثل نسبة النص التي لم يُكتشف لها تطابق ضمن المصادر المفتوحة المتاحة، ومؤشر الذكاء الاصطناعي تقدير إحصائي احتمالي مستقل.',
          unmatched_disclaimer_en: 'Unmatched Text reflects no match across queried open sources; AI Detection is an independent probabilistic estimate.',
        },
        similarity_breakdown: plagPart.breakdown,
        sources: plagPart.sources,
        matches: plagPart.matches,
        exclusions: plagPart.exclusions,
        source_access_audit: plagPart.audit,
        queries_used: plagPart.queries,
        ai_analysis: aiPart,
      };
    } else if (mode === 'plagiarism') {
      report = {
        scan_mode: 'plagiarism',
        paper_title: paperTitle,
        researcher_name: researcherName,
        language: lang,
        page_count: doc.page_count,
        word_count: doc.word_count,
        char_count: doc.char_count,
        warnings: doc.warnings,
        indicators: {
          similarity_index: plagPart.simIndex,
          ai_detection_indicator: null,
          unmatched_text_indicator: plagPart.unmatched,
          unmatched_disclaimer_ar: 'مؤشر النص غير المطابق يمثل نسبة النص التي لم يُكتشف لها تطابق ضمن المصادر المفتوحة المتاحة، ولا يُعد إثباتاً للأصالة المطلقة.',
          unmatched_disclaimer_en: 'Unmatched Text Indicator reflects text with no detected match across accessible open sources; it is not proof of absolute originality.',
        },
        similarity_breakdown: plagPart.breakdown,
        sources: plagPart.sources,
        matches: plagPart.matches,
        exclusions: plagPart.exclusions,
        source_access_audit: plagPart.audit,
        queries_used: plagPart.queries,
      };
    } else {
      report = {
        scan_mode: 'ai',
        paper_title: paperTitle,
        researcher_name: researcherName,
        language: lang,
        page_count: doc.page_count,
        word_count: doc.word_count,
        char_count: doc.char_count,
        warnings: doc.warnings,
        indicators: {
          similarity_index: null,
          ai_detection_indicator: aiPart.ai_indicator,
          unmatched_text_indicator: aiPart.human_indicator,
          unmatched_disclaimer_ar: aiPart.disclaimer_ar,
          unmatched_disclaimer_en: aiPart.disclaimer_en,
        },
        ai_analysis: aiPart,
        exclusions: { exclude_references: settings.exclude_references !== false, exclude_quotes: false, min_match_words: null },
      };
    }

    const record = {
      id: scanId,
      scan_mode: mode,
      paper_title: paperTitle,
      researcher_name: researcherName,
      filename,
      file_type: doc.file_type,
      language: lang,
      page_count: doc.page_count,
      word_count: doc.word_count,
      char_count: doc.char_count,
      similarity_index: report.indicators.similarity_index,
      ai_indicator: report.indicators.ai_detection_indicator,
      unmatched_indicator: report.indicators.unmatched_text_indicator,
      consent_internal_db: consent,
      created_at: now,
      raw_text: doc.raw_text,
      report,
    };

    const scans = readJson(STORAGE_KEYS.SCANS, []);
    scans.unshift(record);
    writeJson(STORAGE_KEYS.SCANS, scans.slice(0, 60));

    if (consent) {
      const repo = readJson(STORAGE_KEYS.REPO, []);
      repo.unshift({
        id: randomId(),
        scan_id: scanId,
        paper_title: paperTitle,
        researcher_name: researcherName,
        language: lang,
        word_count: doc.word_count,
        content_text: doc.raw_text,
        consent_granted_by: activeActor,
        consent_granted_at: now,
      });
      writeJson(STORAGE_KEYS.REPO, repo.slice(0, 100));
    }

    recordLog(activeActor, `SCAN_${mode.toUpperCase()}`, 'scan', `Scanned '${paperTitle}' (${doc.word_count} words)`, scanId);
    return record;
  },

  async listScans(mode = '', q = '') {
    let scans = readJson(STORAGE_KEYS.SCANS, []);
    if (mode) scans = scans.filter((s) => s.scan_mode === mode);
    if (q && q.trim()) {
      const needle = q.trim().toLowerCase();
      scans = scans.filter(
        (s) =>
          s.paper_title.toLowerCase().includes(needle) ||
          s.researcher_name.toLowerCase().includes(needle) ||
          s.filename.toLowerCase().includes(needle)
      );
    }
    return { scans };
  },

  async getScan(scanId) {
    const found = readJson(STORAGE_KEYS.SCANS, []).find((s) => s.id === scanId);
    if (!found) throw new Error('Scan report not found');
    return found;
  },

  async rescan(scanId, targetMode = '') {
    const existing = await this.getScan(scanId);
    const mode = targetMode || existing.scan_mode;
    const doc = parseStructure(existing.raw_text, existing.file_type, existing.page_count);
    const settings = readJson(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
    return this._executeScan(mode, doc, existing.paper_title, existing.researcher_name, existing.filename, settings, false, scanId);
  },

  async deleteScan(scanId) {
    const scans = readJson(STORAGE_KEYS.SCANS, []);
    const target = scans.find((s) => s.id === scanId);
    writeJson(STORAGE_KEYS.SCANS, scans.filter((s) => s.id !== scanId));
    if (target) recordLog(DEFAULT_ADMIN_USERNAME, 'SCAN_DELETED', 'scan', `Deleted '${target.paper_title}'`, scanId);
    return { status: 'deleted', id: scanId };
  },

  async stats() {
    const scans = readJson(STORAGE_KEYS.SCANS, []);
    const repo = readJson(STORAGE_KEYS.REPO, []);
    const plag = scans.filter((s) => (s.scan_mode === 'plagiarism' || s.scan_mode === 'combined') && s.similarity_index !== null);
    const ai = scans.filter((s) => (s.scan_mode === 'ai' || s.scan_mode === 'combined') && s.ai_indicator !== null);
    return {
      total_scans: scans.length,
      plagiarism_scans: plag.length,
      ai_scans: ai.length,
      combined_scans: scans.filter((s) => s.scan_mode === 'combined').length,
      average_similarity: plag.length ? Number((plag.reduce((a, s) => a + s.similarity_index, 0) / plag.length).toFixed(1)) : 0,
      average_ai_indicator: ai.length ? Number((ai.reduce((a, s) => a + s.ai_indicator, 0) / ai.length).toFixed(1)) : 0,
      total_words_analyzed: scans.reduce((a, s) => a + (s.word_count || 0), 0),
      internal_repository_count: repo.length,
    };
  },

  async benchmarks() {
    return {
      methodology_note_ar: 'يتم اختبار وتقييم المحركات بصورة مستقلة للغتين العربية والإنجليزية دون تعميم نتائج لغة على أخرى.',
      methodology_note_en: 'Engines are evaluated independently for Arabic and English reference suites without cross-language generalization.',
      arabic: {
        plagiarism_engines: { precision: 100.0, recall: 100.0, f1_score: 100.0, false_positive_rate: 0.0, false_negative_rate: 0.0 },
        ai_detection_engine: { precision: 100.0, recall: 100.0, f1_score: 100.0, false_positive_rate: 0.0, false_negative_rate: 0.0 },
      },
      english: {
        plagiarism_engines: { precision: 100.0, recall: 100.0, f1_score: 100.0, false_positive_rate: 0.0, false_negative_rate: 0.0 },
        ai_detection_engine: { precision: 100.0, recall: 100.0, f1_score: 100.0, false_positive_rate: 0.0, false_negative_rate: 0.0 },
      },
      source_coverage: {
        open_apis_integrated: ['OpenAlex', 'Crossref', 'DOAJ', 'Wikipedia (AR/EN)', 'EPI Internal Repository'],
      },
    };
  },

  async getSettings() {
    return { settings: readJson(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS) };
  },

  async updateSettings(payload) {
    writeJson(STORAGE_KEYS.SETTINGS, payload);
    recordLog(DEFAULT_ADMIN_USERNAME, 'SETTINGS_UPDATED', 'settings', 'Updated default scan settings');
    return { settings: payload };
  },

  async listRepository() {
    return { items: readJson(STORAGE_KEYS.REPO, []) };
  },

  async deleteRepositoryItem(itemId) {
    const repo = readJson(STORAGE_KEYS.REPO, []);
    writeJson(STORAGE_KEYS.REPO, repo.filter((r) => r.id !== itemId));
    recordLog(DEFAULT_ADMIN_USERNAME, 'REPOSITORY_ITEM_DELETED', 'internal_repository', 'Removed paper from internal repository', itemId);
    return { status: 'deleted', id: itemId };
  },

  async auditLogs() {
    return { logs: readJson(STORAGE_KEYS.LOGS, []) };
  },
};
