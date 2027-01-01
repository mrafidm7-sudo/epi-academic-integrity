import React, { useMemo, useState } from 'react';
import {
  Download,
  Printer,
  RefreshCw,
  ExternalLink,
  FileSearch,
  Cpu,
  ShieldAlert,
  CheckCircle2,
  Info,
  Layers,
  Filter,
} from 'lucide-react';
import { epiApi } from '../api';

const MATCH_TYPE_LABELS = {
  exact: { ar: 'استلال حرفي', en: 'Exact Verbatim', cls: 'badge-sim' },
  partial: { ar: 'تشابه جزئي', en: 'Partial Modified', cls: 'badge-warn' },
  semantic: { ar: 'تشابه دلالي', en: 'Semantic', cls: 'badge-ai' },
  paraphrase: { ar: 'إعادة صياغة', en: 'Paraphrased', cls: 'badge-neutral' },
};

const SIGNAL_LABELS = {
  burstiness_uniformity: { ar: 'تجانس أطوال الجمل (Low Burstiness)', en: 'Sentence Rhythm Uniformity (Low Burstiness)' },
  discourse_markers: { ar: 'كثافة الروابط النمطية للذكاء الاصطناعي', en: 'Formulaic AI Discourse Markers' },
  lexical_uniformity: { ar: 'انتظام التنوع المعجمي', en: 'Lexical Diversity Uniformity' },
  entropy_predictability: { ar: 'قابلية التنبؤ والإنتروبيا اللغوية', en: 'Entropy & Predictability Proxy' },
  structural_symmetry: { ar: 'التناظر البنائي لبدايات الجمل', en: 'Structural & Opening Symmetry' },
};

function RadialGauge({ value, color }) {
  const num = typeof value === 'number' && !Number.isNaN(value) ? Math.max(0, Math.min(100, value)) : null;
  const r = 26;
  const circ = 2 * Math.PI * r;
  const offset = num === null ? circ : circ * (1 - num / 100);
  return (
    <svg className="radial-gauge" viewBox="0 0 68 68" aria-hidden="true">
      <circle className="radial-gauge-bg" cx="34" cy="34" r={r} />
      <circle
        className="radial-gauge-fg"
        cx="34"
        cy="34"
        r={r}
        stroke={color}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 34 34)"
      />
      <text
        x="34"
        y="38"
        textAnchor="middle"
        fontSize="12.5"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        fill={num === null ? 'var(--text-muted)' : color}
      >
        {num === null ? '—' : `${Math.round(num)}%`}
      </text>
    </svg>
  );
}

export default function ReportView({ t, lang, scanRecord, onRescan, rescanning }) {
  const [selectedMatchId, setSelectedMatchId] = useState(null);
  const [filterSourceId, setFilterSourceId] = useState(null);
  const [selectedAiSeg, setSelectedAiSeg] = useState(0);
  const [combinedSection, setCombinedSection] = useState('all'); // 'all' | 'plagiarism' | 'ai'

  if (!scanRecord || !scanRecord.report) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 48 }}>
        <FileSearch size={36} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
        <h3 style={{ margin: '0 0 8px' }}>
          {lang === 'ar' ? 'لا يوجد تقرير مفتوح حالياً' : 'No Report Selected'}
        </h3>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          {lang === 'ar'
            ? 'أجرِ فحصاً جديداً أو اختر تقريراً من قسم نتائج الفحوص السابقة.'
            : 'Run a new scan or open a report from Previous Scans.'}
        </p>
      </div>
    );
  }

  const report = scanRecord.report;
  const isCombined = scanRecord.scan_mode === 'combined';
  const hasPlag = scanRecord.scan_mode === 'plagiarism' || isCombined;
  const hasAi = scanRecord.scan_mode === 'ai' || isCombined;
  const indicators = report.indicators || {};
  const matches = report.matches || [];
  const sources = report.sources || [];
  const rawText = scanRecord.raw_text || '';

  const showPlagBlock = hasPlag && (!isCombined || combinedSection === 'all' || combinedSection === 'plagiarism');
  const showAiBlock = hasAi && (!isCombined || combinedSection === 'all' || combinedSection === 'ai');

  const activeMatch = useMemo(() => {
    if (!matches.length) return null;
    return matches.find((m) => m.id === selectedMatchId) || matches[0];
  }, [matches, selectedMatchId]);

  const renderedDocNodes = useMemo(() => {
    if (!hasPlag || !rawText) return null;
    const activeList = filterSourceId
      ? matches.filter((m) => m.source_id === filterSourceId)
      : matches;
    const sorted = [...activeList].sort((a, b) => a.start - b.start);
    const nodes = [];
    let cursor = 0;

    sorted.forEach((m) => {
      if (m.start < cursor || m.start > rawText.length) return;
      if (m.start > cursor) {
        nodes.push(<span key={`t-${cursor}`}>{rawText.slice(cursor, m.start)}</span>);
      }
      const isSelected = activeMatch?.id === m.id;
      nodes.push(
        <mark
          key={m.id}
          className={`match-highlight ${isSelected ? 'selected' : ''}`}
          style={{
            backgroundColor: `${m.color}22`,
            borderBottomColor: m.color,
            color: 'inherit',
          }}
          onClick={() => setSelectedMatchId(m.id)}
          title={`[${m.source_rank}] ${m.source_title} (${m.similarity_score}%)`}
        >
          <span className="match-rank-sup" style={{ backgroundColor: m.color }}>
            {m.source_rank}
          </span>
          {rawText.slice(m.start, m.end)}
        </mark>
      );
      cursor = m.end;
    });

    if (cursor < rawText.length) {
      nodes.push(<span key={`t-end`}>{rawText.slice(cursor)}</span>);
    }
    return nodes;
  }, [hasPlag, rawText, matches, filterSourceId, activeMatch]);

  const aiAnalysis = report.ai_analysis || {};
  const aiSegments = aiAnalysis.segments || [];

  return (
    <div>
      {/* Report Executive Header & Action Bar */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <span
                className={`badge ${
                  isCombined ? 'badge-combined' : hasPlag ? 'badge-sim' : 'badge-ai'
                }`}
              >
                {isCombined ? (
                  <Layers size={13} />
                ) : hasPlag ? (
                  <FileSearch size={13} />
                ) : (
                  <Cpu size={13} />
                )}
                <span>
                  {isCombined
                    ? t.modeCombinedTitle
                    : hasPlag
                    ? t.modePlagTitle
                    : t.modeAiTitle}
                </span>
              </span>
              <span className="badge badge-neutral mono">ID: {scanRecord.id.slice(0, 8)}</span>
              <span className="badge badge-neutral">{scanRecord.language.toUpperCase()}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: 21 }}>{scanRecord.paper_title}</h2>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              <strong>{scanRecord.researcher_name}</strong> · {scanRecord.filename} ·{' '}
              <span className="mono">{scanRecord.created_at.slice(0, 19).replace('T', ' ')} UTC</span> ·{' '}
              {scanRecord.page_count} {lang === 'ar' ? 'صفحات' : 'pages'} ·{' '}
              <span className="mono">{scanRecord.word_count}</span> {lang === 'ar' ? 'كلمة' : 'words'}
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              id="btn-download-pdf"
              type="button"
              onClick={() => epiApi.exportPdf(scanRecord, lang)}
              className="btn btn-primary btn-sm"
            >
              <Download size={15} />
              <span>{t.downloadPdf}</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={() => window.print()}>
              <Printer size={15} />
              <span>{t.printReport}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={rescanning}
              onClick={() => onRescan(scanRecord.id, scanRecord.scan_mode)}
            >
              <RefreshCw size={15} />
              <span>{t.rescanBtn}</span>
            </button>
            {!isCombined && (
              <button
                type="button"
                className="btn btn-sm btn-combined"
                disabled={rescanning}
                onClick={() => onRescan(scanRecord.id, 'combined')}
              >
                <Layers size={15} />
                <span>{lang === 'ar' ? 'تقرير شامل (الاستلال + AI)' : 'Run Combined Report'}</span>
              </button>
            )}
          </div>
        </div>

        {(report.warnings || []).length > 0 && (
          <div className="alert alert-neutral" style={{ marginBottom: 14 }}>
            <Info size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>{report.warnings.join(' | ')}</div>
          </div>
        )}

        {/* THREE INDEPENDENT INDICATORS WITH RADIAL GAUGES */}
        <div className="kpi-grid-3" style={{ marginBottom: 0 }}>
          <div className="kpi-card sim">
            <div className="kpi-label">
              <span>{t.simIndex}</span>
              <span className="mono" style={{ fontSize: 11 }}>Similarity Index</span>
            </div>
            <div className="kpi-card-gauge">
              <div className="kpi-value sim">
                {indicators.similarity_index !== null && indicators.similarity_index !== undefined
                  ? `${indicators.similarity_index}%`
                  : '—'}
              </div>
              <RadialGauge value={indicators.similarity_index} color="var(--sim-primary)" />
            </div>
            <p className="kpi-note">
              {hasPlag
                ? lang === 'ar'
                  ? 'نسبة النص المطابق بعد إزالة التداخل وتطبيق الاستثناءات.'
                  : 'Deduplicated matched share after applying exclusion rules.'
                : lang === 'ar'
                ? 'اختر «تقرير شامل» أعلاه لدمج فحص الاستلال.'
                : 'Click "Run Combined Report" above to include similarity.'}
            </p>
          </div>

          <div className="kpi-card ai">
            <div className="kpi-label">
              <span>{t.aiIndex}</span>
              <span className="mono" style={{ fontSize: 11 }}>AI Detection</span>
            </div>
            <div className="kpi-card-gauge">
              <div className="kpi-value ai">
                {indicators.ai_detection_indicator !== null && indicators.ai_detection_indicator !== undefined
                  ? `${indicators.ai_detection_indicator}%`
                  : '—'}
              </div>
              <RadialGauge value={indicators.ai_detection_indicator} color="var(--ai-primary)" />
            </div>
            <p className="kpi-note">
              {hasAi
                ? lang === 'ar'
                  ? `احتمالية تقديرية (مستوى الثقة: ${aiAnalysis.confidence || 'medium'}). ليست دليلاً قطعياً.`
                  : `Probabilistic estimate (confidence: ${aiAnalysis.confidence || 'medium'}). Not definitive proof.`
                : lang === 'ar'
                ? 'اختر «تقرير شامل» أعلاه لدمج فحص الذكاء الاصطناعي.'
                : 'Click "Run Combined Report" above to include AI analysis.'}
            </p>
          </div>

          <div className="kpi-card unmatched">
            <div className="kpi-label">
              <span>{hasPlag ? t.unmatchedIndex : t.humanIndex}</span>
              <span className="mono" style={{ fontSize: 11 }}>
                {hasPlag ? 'Unmatched Text' : 'Human Likelihood'}
              </span>
            </div>
            <div className="kpi-card-gauge">
              <div className="kpi-value unmatched">
                {indicators.unmatched_text_indicator !== null && indicators.unmatched_text_indicator !== undefined
                  ? `${indicators.unmatched_text_indicator}%`
                  : '—'}
              </div>
              <RadialGauge value={indicators.unmatched_text_indicator} color="var(--unmatched-primary)" />
            </div>
            <p className="kpi-note">
              {lang === 'ar'
                ? indicators.unmatched_disclaimer_ar
                : indicators.unmatched_disclaimer_en}
            </p>
          </div>
        </div>
      </div>

      {/* Unified Report Quick Filter Tabs when Combined */}
      {isCombined && (
        <div className="report-subtabs no-print">
          <button
            type="button"
            className={`btn btn-sm ${combinedSection === 'all' ? 'btn-combined' : ''}`}
            onClick={() => setCombinedSection('all')}
          >
            <Layers size={14} />
            <span>{lang === 'ar' ? 'التقرير الموحّد كاملاً (الاستلال + AI)' : 'Full Unified Report (Both)'}</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${combinedSection === 'plagiarism' ? 'btn-plagiarism' : ''}`}
            onClick={() => setCombinedSection('plagiarism')}
          >
            <FileSearch size={14} />
            <span>{lang === 'ar' ? 'قسم الاستلال والمصادر' : 'Plagiarism & Sources Section'}</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm ${combinedSection === 'ai' ? 'btn-ai' : ''}`}
            onClick={() => setCombinedSection('ai')}
          >
            <Cpu size={14} />
            <span>{lang === 'ar' ? 'قسم الذكاء الاصطناعي' : 'AI Detection Section'}</span>
          </button>
        </div>
      )}

      {/* ================== PLAGIARISM SECTION ================== */}
      {showPlagBlock && (
        <>
          <div className="card" style={{ marginBottom: 18 }}>
            <div className="card-header">
              <h3 className="card-title">
                <FileSearch size={17} style={{ color: 'var(--sim-primary)' }} />
                <span>
                  {lang === 'ar'
                    ? 'تصنيف التشابه (حرفي · جزئي · دلالي · إعادة صياغة)'
                    : 'Similarity Classification Breakdown'}
                </span>
              </h3>
              <span className="badge badge-neutral mono">
                {matches.length} {lang === 'ar' ? 'مقطع مطابق' : 'matched passages'}
              </span>
            </div>
            <div className="grid-4">
              {['exact', 'partial', 'semantic', 'paraphrase'].map((typeKey) => {
                const info = MATCH_TYPE_LABELS[typeKey];
                const pct = report.similarity_breakdown?.[typeKey] ?? 0;
                return (
                  <div
                    key={typeKey}
                    style={{
                      padding: 14,
                      borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {lang === 'ar' ? info.ar : info.en}
                    </div>
                    <div className="mono" style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>
                      {pct}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="report-split" style={{ marginBottom: 18 }}>
            <div>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div
                  style={{
                    padding: '14px 20px',
                    borderBottom: '1px solid var(--border-hairline)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <strong style={{ fontSize: 14 }}>
                    {lang === 'ar' ? 'النص الكامل مع تمييز مواضع التشابه' : 'Manuscript View with Highlighted Matches'}
                  </strong>
                  {filterSourceId && (
                    <button type="button" className="btn btn-sm" onClick={() => setFilterSourceId(null)}>
                      <Filter size={13} />
                      <span>{lang === 'ar' ? 'عرض جميع المصادر' : 'Show All Sources'}</span>
                    </button>
                  )}
                </div>
                <div className="document-paper" style={{ border: 'none', boxShadow: 'none', borderRadius: 0 }}>
                  {renderedDocNodes}
                </div>
              </div>

              {activeMatch && (
                <div className="comparison-drawer">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="source-rank-badge" style={{ backgroundColor: activeMatch.color }}>
                        {activeMatch.source_rank}
                      </span>
                      <strong>{t.sideBySide}</strong>
                      <span className={`badge ${MATCH_TYPE_LABELS[activeMatch.match_type]?.cls || 'badge-neutral'}`}>
                        {lang === 'ar'
                          ? MATCH_TYPE_LABELS[activeMatch.match_type]?.ar
                          : MATCH_TYPE_LABELS[activeMatch.match_type]?.en}
                      </span>
                      <span className="badge badge-neutral mono">{activeMatch.similarity_score}%</span>
                    </div>
                    {activeMatch.source_url && activeMatch.source_url.startsWith('http') && (
                      <a href={activeMatch.source_url} target="_blank" rel="noreferrer" className="btn btn-sm">
                        <ExternalLink size={13} />
                        <span>{t.openSourceUrl}</span>
                      </a>
                    )}
                  </div>

                  <div className="comparison-grid">
                    <div className="comparison-box">
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                        {t.paperExcerpt}
                      </div>
                      <div>{activeMatch.matched_text}</div>
                    </div>
                    <div className="comparison-box">
                      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                        {t.sourceExcerpt} — {activeMatch.source_provider}
                      </div>
                      <div>{activeMatch.source_excerpt}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <aside className="card">
              <div className="card-header">
                <h3 className="card-title">{t.detectedSources}</h3>
                <span className="badge badge-neutral mono">{sources.length}</span>
              </div>

              {sources.length === 0 ? (
                <div className="alert alert-neutral">
                  <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{t.noMatchesFound}</span>
                </div>
              ) : (
                <div>
                  {sources.map((src) => (
                    <div
                      key={src.source_id}
                      className={`source-item ${filterSourceId === src.source_id ? 'active' : ''}`}
                      onClick={() =>
                        setFilterSourceId((prev) => (prev === src.source_id ? null : src.source_id))
                      }
                    >
                      <div className="source-header">
                        <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
                          <span className="source-rank-badge" style={{ backgroundColor: src.color }}>
                            {src.rank}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.4 }}>{src.title}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                              {src.provider} {src.year ? `· ${src.year}` : ''} · {src.access_level}
                            </div>
                          </div>
                        </div>
                        <span className="source-pct" style={{ color: src.color }}>
                          {src.similarity_percent}%
                        </span>
                      </div>

                      {src.url && src.url.startsWith('http') && (
                        <div style={{ marginTop: 8 }}>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              fontSize: 12,
                              color: '#1d4ed8',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              maxWidth: '100%',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <ExternalLink size={12} />
                            <span>{src.url}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>

          <div className="grid-2" style={{ marginBottom: showAiBlock ? 22 : 0 }}>
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">{t.exclusionsTitle}</h3>
              </div>
              <div className="table-wrap">
                <table className="epi-table">
                  <tbody>
                    <tr>
                      <td>{t.excludeRefs}</td>
                      <td>
                        <span className={`badge ${report.exclusions?.exclude_references ? 'badge-ok' : 'badge-neutral'}`}>
                          {report.exclusions?.exclude_references ? (lang === 'ar' ? 'مُستثنى' : 'Excluded') : (lang === 'ar' ? 'مُضمّن' : 'Included')}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>{t.excludeQuotes}</td>
                      <td>
                        <span className={`badge ${report.exclusions?.exclude_quotes ? 'badge-ok' : 'badge-neutral'}`}>
                          {report.exclusions?.exclude_quotes ? (lang === 'ar' ? 'مُستثنى' : 'Excluded') : (lang === 'ar' ? 'مُضمّن' : 'Included')}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td>{t.minWords}</td>
                      <td className="mono">{report.exclusions?.min_match_words}</td>
                    </tr>
                    <tr>
                      <td>{lang === 'ar' ? 'الكلمات المفحوصة فعلياً / المستثناة' : 'Checked / Excluded Words'}</td>
                      <td className="mono">
                        {report.exclusions?.eligible_words_checked} / {report.exclusions?.excluded_words_count}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3 className="card-title">{t.sourceAuditTitle}</h3>
              </div>
              <div className="table-wrap" style={{ maxHeight: 300, overflowY: 'auto' }}>
                <table className="epi-table">
                  <thead>
                    <tr>
                      <th>{lang === 'ar' ? 'المصدر' : 'Provider'}</th>
                      <th>{lang === 'ar' ? 'مستوى الوصول' : 'Access'}</th>
                      <th>{lang === 'ar' ? 'البيان' : 'Disclosure'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(report.source_access_audit || []).map((a, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600 }}>{a.provider}</td>
                        <td>
                          <span
                            className={`badge ${
                              a.status === 'restricted_license'
                                ? 'badge-warn'
                                : a.status === 'queried_success'
                                ? 'badge-ok'
                                : 'badge-neutral'
                            }`}
                          >
                            {a.access_level}
                          </span>
                        </td>
                        <td style={{ fontSize: 12.5 }}>{lang === 'ar' ? a.note_ar : a.note_en}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================== INDEPENDENT AI DETECTION SECTION ================== */}
      {showAiBlock && (
        <>
          <div className="alert alert-info" style={{ marginBottom: 18 }}>
            <ShieldAlert size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>{lang === 'ar' ? 'إقرار المعايرة العلمية: ' : 'Scientific Calibration Notice: '}</strong>
              {lang === 'ar' ? aiAnalysis.disclaimer_ar : aiAnalysis.disclaimer_en}
            </div>
          </div>

          <div className="report-split">
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Cpu size={18} style={{ color: 'var(--ai-primary)' }} />
                  <span>
                    {lang === 'ar'
                      ? 'تحليل الفقرات والمقاطع (خريطة احتمالية الذكاء الاصطناعي)'
                      : 'Paragraph-by-Paragraph AI Probability Heatmap'}
                  </span>
                </h3>
                <span className="badge badge-ai mono">{aiSegments.length} {lang === 'ar' ? 'فقرات' : 'segments'}</span>
              </div>

              <p style={{ marginTop: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {lang === 'ar' ? aiAnalysis.summary_ar : aiAnalysis.summary_en}
              </p>

              {aiSegments.map((seg, i) => (
                <div
                  key={seg.index}
                  className={`ai-segment-card ${seg.label}`}
                  onClick={() => setSelectedAiSeg(i)}
                  style={{ outline: selectedAiSeg === i ? '2px solid var(--ai-primary)' : 'none' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span className="badge badge-neutral mono">
                      {lang === 'ar' ? `فقرة #${seg.index + 1}` : `Paragraph #${seg.index + 1}`} · {seg.word_count}w
                    </span>
                    <span
                      className={`badge ${
                        seg.label === 'high_ai'
                          ? 'badge-ai'
                          : seg.label === 'moderate_mixed'
                          ? 'badge-warn'
                          : 'badge-ok'
                      } mono`}
                    >
                      AI: {seg.ai_probability}%
                    </span>
                  </div>
                  <div style={{ fontSize: 14.5, lineHeight: 1.85 }}>{seg.text}</div>
                  <ul style={{ margin: '10px 0 0', paddingInlineStart: 18, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {(lang === 'ar' ? seg.reasons_ar : seg.reasons_en).map((r, rIdx) => (
                      <li key={rIdx}>{r}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <aside className="card">
              <div className="card-header">
                <h3 className="card-title">
                  {lang === 'ar' ? 'مؤشرات التحليل اللغوي والإحصائي' : 'Linguistic & Statistical Signals'}
                </h3>
              </div>

              {Object.entries(aiAnalysis.signals || {}).map(([k, val]) => {
                const meta = SIGNAL_LABELS[k] || { ar: k, en: k };
                return (
                  <div key={k} className="signal-bar-row">
                    <div className="signal-bar-top">
                      <span>{lang === 'ar' ? meta.ar : meta.en}</span>
                      <span className="mono">{val}%</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, val)}%`,
                          background: val >= 65 ? '#0e7490' : val >= 40 ? '#64748b' : '#0f766e',
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              <div
                style={{
                  marginTop: 20,
                  padding: 14,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text-primary)' }}>
                  {lang === 'ar' ? 'دليل تفسير النسب:' : 'Interpretation Legend:'}
                </div>
                <div>• <strong>62% – 100%</strong>: {lang === 'ar' ? 'احتمالية مرتفعة لتوليد آلي (تستدعي مراجعة أكاديمية)' : 'High AI likelihood (academic review advised)'}</div>
                <div>• <strong>35% – 61%</strong>: {lang === 'ar' ? 'أسلوب مختلط أو تحرير مساعد بالذكاء الاصطناعي' : 'Mixed style or AI-assisted editing'}</div>
                <div>• <strong>0% – 34%</strong>: {lang === 'ar' ? 'خصائص أسلوبية وإحصائية تميل للكتابة البشرية' : 'Stylometric patterns consistent with human prose'}</div>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
