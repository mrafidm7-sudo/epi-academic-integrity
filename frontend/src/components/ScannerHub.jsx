import React, { useRef, useState } from 'react';
import {
  FileSearch,
  Cpu,
  Layers,
  Upload,
  FileText,
  FileType2,
  SlidersHorizontal,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  ClipboardType,
} from 'lucide-react';
import { epiApi } from '../api';
import { SAMPLE_TEXTS } from '../i18n';

const ENGINE_STEPS_COMBINED = [
  { ar: 'استخراج النص وتحليل البنية والمراجع', en: 'Extracting text, sections & references' },
  { ar: 'البحث الحي في المصادر الأكاديمية المفتوحة', en: 'Querying OpenAlex, Crossref, DOAJ & DB' },
  { ar: 'محركات الاستلال الحرفي والجزئي والدلالي وإعادة الصياغة', en: 'Running Exact, Partial, Semantic & Paraphrase Engines' },
  { ar: 'تشغيل محرك كشف الذكاء الاصطناعي المستقل للفقرات', en: 'Running Independent Bilingual AI Detector' },
  { ar: 'إزالة التداخل وتجميع التقرير الشامل الموحّد', en: 'Deduplicating & compiling unified report' },
];

const ENGINE_STEPS_PLAG = [
  { ar: 'استخراج النص وتحليل البنية والمراجع', en: 'Extracting text, sections & references' },
  { ar: 'البحث في المصادر الأكاديمية المفتوحة', en: 'Querying OpenAlex, Crossref, DOAJ & DB' },
  { ar: 'محركات المطابقة الحرفية والجزئية', en: 'Running Exact & Partial Match Engines' },
  { ar: 'محركا التشابه الدلالي وإعادة الصياغة', en: 'Running Semantic & Paraphrase Engines' },
  { ar: 'التحقق وإزالة التداخل وتجميع التقرير', en: 'Verifying overlaps & compiling report' },
];

const ENGINE_STEPS_AI = [
  { ar: 'تجزئة الفقرات والجمل وتحديد اللغة', en: 'Segmenting paragraphs & detecting language' },
  { ar: 'قياس تباين الجمل والتنوع المعجمي', en: 'Measuring burstiness & lexical diversity' },
  { ar: 'تحليل الروابط النمطية والإنتروبيا', en: 'Evaluating discourse markers & entropy' },
  { ar: 'معايرة المؤشر وتوليد التقرير التفاعلي', en: 'Calibrating probability & compiling report' },
];

export default function ScannerHub({ t, lang, stats, user, defaultSettings, onScanComplete }) {
  const [scanMode, setScanMode] = useState('combined'); // 'combined' | 'plagiarism' | 'ai'
  const [inputTab, setInputTab] = useState('file'); // 'file' | 'text'
  const [selectedFile, setSelectedFile] = useState(null);
  const [pastedText, setPastedText] = useState('');
  const [paperTitle, setPaperTitle] = useState('');
  const [researcherName, setResearcherName] = useState(user?.display_name || 'Dr. Mohammed Rafid');
  const [consentInternal, setConsentInternal] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');

  const [localSettings, setLocalSettings] = useState(() => ({
    exclude_references: defaultSettings?.exclude_references ?? true,
    exclude_quotes: defaultSettings?.exclude_quotes ?? true,
    min_match_words: defaultSettings?.min_match_words ?? 6,
    language: defaultSettings?.language ?? 'auto',
    scan_scope: defaultSettings?.scan_scope ?? 'comprehensive',
    include_internal_db: defaultSettings?.include_internal_db ?? true,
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
      ...(defaultSettings?.sources || {}),
    },
  }));

  const pdfInputRef = useRef(null);
  const wordInputRef = useRef(null);
  const anyInputRef = useRef(null);

  function handleFilePicked(file) {
    if (!file) return;
    setSelectedFile(file);
    setInputTab('file');
    setError('');
    if (!paperTitle.trim()) {
      setPaperTitle(file.name.replace(/\.(pdf|docx|txt)$/i, ''));
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFilePicked(f);
  }

  function loadSample(sampleLang) {
    const sample = SAMPLE_TEXTS[sampleLang][scanMode] || SAMPLE_TEXTS[sampleLang].combined;
    setInputTab('text');
    setSelectedFile(null);
    setPaperTitle(sample.title);
    setResearcherName(user?.display_name || sample.researcher);
    setPastedText(sample.text);
    setError('');
  }

  async function handleRunScan(e) {
    e.preventDefault();
    setError('');

    if (inputTab === 'file' && !selectedFile) {
      setError(
        lang === 'ar'
          ? 'يرجى اختيار ملف PDF أو Word أولاً، أو التبديل إلى تبويب لصق النص.'
          : 'Please choose a PDF or Word file first, or switch to Paste Text.'
      );
      return;
    }
    if (inputTab === 'text' && pastedText.trim().split(/\s+/).length < 10) {
      setError(
        lang === 'ar'
          ? 'يرجى لصق نص لا يقل عن 10 كلمات لإجراء الفحص.'
          : 'Please enter at least 10 words to run analysis.'
      );
      return;
    }

    const fd = new FormData();
    if (inputTab === 'file' && selectedFile) {
      fd.append('file', selectedFile);
    } else {
      fd.append('text', pastedText);
    }
    fd.append('paper_title', paperTitle.trim());
    fd.append('researcher_name', researcherName.trim() || user?.display_name || 'Dr. Mohammed Rafid');
    fd.append('consent_internal_db', consentInternal ? 'true' : 'false');
    fd.append('settings_json', JSON.stringify(localSettings));

    setLoading(true);
    setActiveStep(0);
    const steps =
      scanMode === 'combined'
        ? ENGINE_STEPS_COMBINED
        : scanMode === 'plagiarism'
        ? ENGINE_STEPS_PLAG
        : ENGINE_STEPS_AI;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, 900);

    try {
      const scanRecord = await epiApi.runScan(scanMode, fd);
      clearInterval(timer);
      setActiveStep(steps.length);
      onScanComplete(scanRecord);
    } catch (err) {
      clearInterval(timer);
      setError(err.message || (lang === 'ar' ? 'حدث خطأ أثناء الفحص' : 'Scan failed'));
    } finally {
      setLoading(false);
    }
  }

  const pipelineSteps =
    scanMode === 'combined'
      ? ENGINE_STEPS_COMBINED
      : scanMode === 'plagiarism'
      ? ENGINE_STEPS_PLAG
      : ENGINE_STEPS_AI;

  const hasPlagSettings = scanMode === 'plagiarism' || scanMode === 'combined';

  return (
    <div>
      {/* Official Hero Masthead */}
      <section className="epi-hero">
        <div className="epi-hero-main">
          <div className="epi-hero-eyebrow">
            EPI · ELECTRONIC PLAGIARISM &amp; INTEGRITY · {t.slogan.toUpperCase()}
          </div>
          <h2 className="epi-hero-title">
            {lang === 'ar' ? t.brandArabic : t.brandFull}
          </h2>
          <div className="epi-hero-developer">{t.developer}</div>
          <p className="epi-hero-desc">{t.heroDesc}</p>
        </div>

        <div className="epi-hero-stats">
          <div className="hero-stat-box">
            <span className="hero-stat-num">{stats?.total_scans ?? 0}</span>
            <span className="hero-stat-label">
              {lang === 'ar' ? 'فحص مكتمل' : 'Total Scans'}
            </span>
          </div>
          <div className="hero-stat-box">
            <span className="hero-stat-num">7</span>
            <span className="hero-stat-label">
              {lang === 'ar' ? 'محركات تحليل' : 'AI/NLP Engines'}
            </span>
          </div>
          <div className="hero-stat-box">
            <span className="hero-stat-num">100%</span>
            <span className="hero-stat-label">
              {lang === 'ar' ? 'مجاني للباحثين' : 'Free Access'}
            </span>
          </div>
        </div>
      </section>

      {/* THREE SCANNING MODES: COMBINED (UNIFIED) + PLAGIARISM ONLY + AI ONLY */}
      <div className="triple-mode-grid" role="tablist" aria-label="Scanning Modes">
        <button
          id="mode-combined-card"
          type="button"
          role="tab"
          aria-selected={scanMode === 'combined'}
          className={`mode-card ${scanMode === 'combined' ? 'active-combined' : ''}`}
          onClick={() => setScanMode('combined')}
        >
          <div className="mode-card-header">
            <div className="mode-icon combined">
              <Layers size={22} />
            </div>
            <span className="mode-check-pill">
              {scanMode === 'combined' ? t.selectedMode : t.recommendedBadge}
            </span>
          </div>
          <h3>{t.modeCombinedTitle}</h3>
          <p>{t.modeCombinedDesc}</p>
          <div className="mode-tags">
            <span className="mode-tag">{lang === 'ar' ? 'تقرير واحد شامل' : '1 Unified Report'}</span>
            <span className="mode-tag">{lang === 'ar' ? 'الاستلال + AI معاً' : 'Plagiarism + AI'}</span>
            <span className="mode-tag">PDF</span>
          </div>
        </button>

        <button
          id="mode-plagiarism-card"
          type="button"
          role="tab"
          aria-selected={scanMode === 'plagiarism'}
          className={`mode-card ${scanMode === 'plagiarism' ? 'active-plagiarism' : ''}`}
          onClick={() => setScanMode('plagiarism')}
        >
          <div className="mode-card-header">
            <div className="mode-icon plagiarism">
              <FileSearch size={22} />
            </div>
            <span className="mode-check-pill">
              {scanMode === 'plagiarism' ? t.selectedMode : t.selectMode}
            </span>
          </div>
          <h3>{t.modePlagTitle}</h3>
          <p>{t.modePlagDesc}</p>
          <div className="mode-tags">
            <span className="mode-tag">{lang === 'ar' ? 'استلال حرفي' : 'Exact'}</span>
            <span className="mode-tag">{lang === 'ar' ? 'جزئي ودلالي' : 'Partial & Semantic'}</span>
            <span className="mode-tag">{lang === 'ar' ? 'إعادة صياغة' : 'Paraphrase'}</span>
          </div>
        </button>

        <button
          id="mode-ai-card"
          type="button"
          role="tab"
          aria-selected={scanMode === 'ai'}
          className={`mode-card ${scanMode === 'ai' ? 'active-ai' : ''}`}
          onClick={() => setScanMode('ai')}
        >
          <div className="mode-card-header">
            <div className="mode-icon ai">
              <Cpu size={22} />
            </div>
            <span className="mode-check-pill">
              {scanMode === 'ai' ? t.selectedMode : t.selectMode}
            </span>
          </div>
          <h3>{t.modeAiTitle}</h3>
          <p>{t.modeAiDesc}</p>
          <div className="mode-tags">
            <span className="mode-tag">{lang === 'ar' ? 'تحليل الفقرات' : 'Paragraph Heatmap'}</span>
            <span className="mode-tag">{lang === 'ar' ? 'تباين الجمل' : 'Burstiness'}</span>
            <span className="mode-tag">{lang === 'ar' ? 'عربي وإنجليزي' : 'AR / EN'}</span>
          </div>
        </button>
      </div>

      {/* Main Submission & File Upload Card */}
      <form className="card" onSubmit={handleRunScan}>
        <div className="card-header">
          <h3 className="card-title">
            {scanMode === 'combined' ? (
              <Layers size={19} style={{ color: 'var(--unmatched-primary)' }} />
            ) : scanMode === 'plagiarism' ? (
              <FileSearch size={19} style={{ color: 'var(--sim-primary)' }} />
            ) : (
              <Cpu size={19} style={{ color: 'var(--ai-primary)' }} />
            )}
            <span>
              {scanMode === 'combined'
                ? t.modeCombinedTitle
                : scanMode === 'plagiarism'
                ? t.modePlagTitle
                : t.modeAiTitle}
            </span>
          </h3>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => loadSample('ar')}>
              <Sparkles size={14} />
              <span>{t.loadSampleAr}</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => loadSample('en')}>
              <Sparkles size={14} />
              <span>{t.loadSampleEn}</span>
            </button>
          </div>
        </div>

        {/* Metadata fields */}
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="paper-title-input">
              {t.paperTitle}
            </label>
            <input
              id="paper-title-input"
              className="input"
              value={paperTitle}
              onChange={(e) => setPaperTitle(e.target.value)}
              placeholder={t.paperTitlePlaceholder}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="researcher-name-input">
              {t.researcherName}
            </label>
            <input
              id="researcher-name-input"
              className="input"
              value={researcherName}
              onChange={(e) => setResearcherName(e.target.value)}
              placeholder="Dr. Mohammed Rafid"
            />
          </div>
        </div>

        {/* Input Mode Tabs */}
        <div className="upload-tabs">
          <button
            type="button"
            className={`btn btn-sm ${inputTab === 'file' ? 'btn-primary' : ''}`}
            onClick={() => setInputTab('file')}
          >
            <Upload size={15} />
            <span>{t.tabFileUpload}</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${inputTab === 'text' ? 'btn-primary' : ''}`}
            onClick={() => setInputTab('text')}
          >
            <ClipboardType size={15} />
            <span>{t.tabPasteText}</span>
          </button>
        </div>

        {/* Hidden dedicated file inputs */}
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf,application/pdf"
          style={{ display: 'none' }}
          onChange={(e) => handleFilePicked(e.target.files?.[0])}
        />
        <input
          ref={wordInputRef}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          style={{ display: 'none' }}
          onChange={(e) => handleFilePicked(e.target.files?.[0])}
        />
        <input
          ref={anyInputRef}
          type="file"
          accept=".pdf,.docx,.txt"
          style={{ display: 'none' }}
          onChange={(e) => handleFilePicked(e.target.files?.[0])}
        />

        {inputTab === 'file' ? (
          <div
            className={`upload-zone ${dragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <Upload size={32} style={{ color: 'var(--text-secondary)', marginBottom: 8 }} />
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{t.dropHint}</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              PDF (.pdf) · Word (.docx) · UTF-8 Text (.txt) — {lang === 'ar' ? 'حتى 25 ميجابايت' : 'Up to 25 MB'}
            </div>

            <div className="upload-zone-actions">
              <button
                id="btn-select-pdf"
                type="button"
                className="btn"
                onClick={() => pdfInputRef.current?.click()}
              >
                <FileText size={16} style={{ color: 'var(--sim-primary)' }} />
                <span>{t.selectPdf}</span>
              </button>
              <button
                id="btn-select-word"
                type="button"
                className="btn"
                onClick={() => wordInputRef.current?.click()}
              >
                <FileType2 size={16} style={{ color: '#1d4ed8' }} />
                <span>{t.selectWord}</span>
              </button>
              <button
                id="btn-upload-any"
                type="button"
                className="btn btn-primary"
                onClick={() => anyInputRef.current?.click()}
              >
                <Upload size={16} />
                <span>{t.uploadAndScan}</span>
              </button>
            </div>

            {selectedFile && (
              <div className="selected-file-chip">
                <FileText size={16} />
                <span>{selectedFile.name}</span>
                <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  ({(selectedFile.size / 1024).toFixed(1)} KB)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={15} />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="form-group">
            <textarea
              id="paste-text-area"
              className="textarea"
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={t.pastePlaceholder}
            />
            <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {lang === 'ar' ? 'عدد الكلمات:' : 'Word count:'}{' '}
                <strong className="mono">
                  {pastedText.trim() ? pastedText.trim().split(/\s+/).length : 0}
                </strong>
              </span>
              <span>{lang === 'ar' ? 'يدعم العربية والإنجليزية' : 'Supports Arabic & English'}</span>
            </div>
          </div>
        )}

        {/* Expandable Scan Exclusions & Source Settings */}
        <div style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-sm" onClick={() => setShowOptions((v) => !v)}>
            <SlidersHorizontal size={15} />
            <span>{t.scanOptionsToggle}</span>
          </button>

          {showOptions && (
            <div
              style={{
                marginTop: 12,
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-subtle)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="toggle-grid" style={{ marginBottom: 14 }}>
                <label className="toggle-chip">
                  <input
                    type="checkbox"
                    checked={localSettings.exclude_references}
                    onChange={(e) =>
                      setLocalSettings((s) => ({ ...s, exclude_references: e.target.checked }))
                    }
                  />
                  <span>{t.excludeRefs}</span>
                </label>

                {hasPlagSettings && (
                  <>
                    <label className="toggle-chip">
                      <input
                        type="checkbox"
                        checked={localSettings.exclude_quotes}
                        onChange={(e) =>
                          setLocalSettings((s) => ({ ...s, exclude_quotes: e.target.checked }))
                        }
                      />
                      <span>{t.excludeQuotes}</span>
                    </label>
                    <label className="toggle-chip">
                      <input
                        type="checkbox"
                        checked={localSettings.include_internal_db}
                        onChange={(e) =>
                          setLocalSettings((s) => ({ ...s, include_internal_db: e.target.checked }))
                        }
                      />
                      <span>
                        {lang === 'ar'
                          ? 'مقارنة مع قاعدة البيانات الداخلية'
                          : 'Compare vs. Internal Repository'}
                      </span>
                    </label>
                  </>
                )}
              </div>

              {hasPlagSettings && (
                <div className="form-grid">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.minWords}</label>
                    <select
                      className="select"
                      value={localSettings.min_match_words}
                      onChange={(e) =>
                        setLocalSettings((s) => ({ ...s, min_match_words: Number(e.target.value) }))
                      }
                    >
                      <option value={5}>5 {lang === 'ar' ? 'كلمات (حساسية عالية)' : 'words (High sensitivity)'}</option>
                      <option value={6}>6 {lang === 'ar' ? 'كلمات (موصى به)' : 'words (Recommended)'}</option>
                      <option value={8}>8 {lang === 'ar' ? 'كلمات (متوسط)' : 'words (Balanced)'}</option>
                      <option value={10}>10 {lang === 'ar' ? 'كلمات (موسّع)' : 'words (Strict)'}</option>
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">{t.scopeLabel}</label>
                    <select
                      className="select"
                      value={localSettings.scan_scope}
                      onChange={(e) =>
                        setLocalSettings((s) => ({ ...s, scan_scope: e.target.value }))
                      }
                    >
                      <option value="comprehensive">
                        {lang === 'ar' ? 'فحص شامل (كل المصادر المفتوحة + الداخلية)' : 'Comprehensive (All Open Sources + Internal DB)'}
                      </option>
                      <option value="internal_only">
                        {lang === 'ar' ? 'قاعدة البيانات الداخلية فقط' : 'Internal Repository Only'}
                      </option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Privacy Opt-In Consent for Internal Repository */}
        <label className="consent-box">
          <input
            type="checkbox"
            checked={consentInternal}
            onChange={(e) => setConsentInternal(e.target.checked)}
          />
          <span>{t.consentInternal}</span>
        </label>

        {error && (
          <div className="alert alert-error" style={{ marginTop: 14 }}>
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Submit CTA */}
        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button
            id="btn-start-scan"
            type="submit"
            disabled={loading}
            className={`btn btn-lg ${
              scanMode === 'combined'
                ? 'btn-combined'
                : scanMode === 'plagiarism'
                ? 'btn-plagiarism'
                : 'btn-ai'
            }`}
          >
            {loading ? (
              <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
            ) : scanMode === 'combined' ? (
              <Layers size={18} />
            ) : scanMode === 'plagiarism' ? (
              <FileSearch size={18} />
            ) : (
              <Cpu size={18} />
            )}
            <span>
              {loading
                ? t.scanningNow
                : scanMode === 'combined'
                ? t.startCombinedScan
                : scanMode === 'plagiarism'
                ? t.startPlagScan
                : t.startAiScan}
            </span>
          </button>
        </div>

        {/* Live Engine Progress Indicator */}
        {loading && (
          <div className="pipeline-loader">
            <div style={{ fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Loader2 size={16} />
              <span>{t.scanningNow}</span>
            </div>
            <div className="pipeline-steps">
              {pipelineSteps.map((st, idx) => (
                <div
                  key={idx}
                  className={`pipeline-step ${
                    idx < activeStep ? 'done' : idx === activeStep ? 'active' : ''
                  }`}
                >
                  <CheckCircle2 size={14} />
                  <span>{lang === 'ar' ? st.ar : st.en}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
