import React, { useState } from 'react';
import {
  Search,
  FileSearch,
  Cpu,
  Layers,
  Download,
  Trash2,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { epiApi } from '../api';

export default function HistoryPanel({ t, lang, scans, onOpenScan, onRescan, onDeleteScan, onFilterChange }) {
  const [modeFilter, setModeFilter] = useState('');
  const [query, setQuery] = useState('');

  function applyFilter(nextMode, nextQ) {
    setModeFilter(nextMode);
    setQuery(nextQ);
    onFilterChange(nextMode, nextQ);
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">{t.navHistory}</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              style={{ paddingInlineStart: 34, width: 240 }}
              value={query}
              onChange={(e) => applyFilter(modeFilter, e.target.value)}
              placeholder={t.searchPlaceholder}
            />
            <Search
              size={15}
              style={{
                position: 'absolute',
                top: '50%',
                insetInlineStart: 11,
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
          </div>
          <button
            type="button"
            className={`btn btn-sm ${modeFilter === '' ? 'btn-primary' : ''}`}
            onClick={() => applyFilter('', query)}
          >
            {t.allModes}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${modeFilter === 'combined' ? 'btn-combined' : ''}`}
            onClick={() => applyFilter('combined', query)}
          >
            {t.combinedOnly}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${modeFilter === 'plagiarism' ? 'btn-plagiarism' : ''}`}
            onClick={() => applyFilter('plagiarism', query)}
          >
            {t.plagOnly}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${modeFilter === 'ai' ? 'btn-ai' : ''}`}
            onClick={() => applyFilter('ai', query)}
          >
            {t.aiOnly}
          </button>
        </div>
      </div>

      {scans.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>
          {lang === 'ar' ? 'لا توجد فحوص محفوظة حتى الآن.' : 'No saved scans yet.'}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="epi-table">
            <thead>
              <tr>
                <th>{t.paperTitle}</th>
                <th>{lang === 'ar' ? 'نوع الفحص' : 'Mode'}</th>
                <th>{t.simIndex}</th>
                <th>{t.aiIndex}</th>
                <th>{lang === 'ar' ? 'الكلمات' : 'Words'}</th>
                <th>{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                <th>{lang === 'ar' ? 'الإجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {scans.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{s.paper_title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {s.researcher_name} · {s.filename}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        s.scan_mode === 'combined'
                          ? 'badge-combined'
                          : s.scan_mode === 'plagiarism'
                          ? 'badge-sim'
                          : 'badge-ai'
                      }`}
                    >
                      {s.scan_mode === 'combined' ? (
                        <Layers size={12} />
                      ) : s.scan_mode === 'plagiarism' ? (
                        <FileSearch size={12} />
                      ) : (
                        <Cpu size={12} />
                      )}
                      <span>
                        {s.scan_mode === 'combined'
                          ? t.combinedOnly
                          : s.scan_mode === 'plagiarism'
                          ? t.plagOnly
                          : t.aiOnly}
                      </span>
                    </span>
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--sim-primary)' }}>
                    {s.similarity_index !== null && s.similarity_index !== undefined ? `${s.similarity_index}%` : '—'}
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--ai-primary)' }}>
                    {s.ai_indicator !== null && s.ai_indicator !== undefined ? `${s.ai_indicator}%` : '—'}
                  </td>
                  <td className="mono">{s.word_count}</td>
                  <td className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {s.created_at.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => onOpenScan(s.id)}
                      >
                        <Eye size={13} />
                        <span>{t.openReportBtn}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm"
                        title={t.rescanBtn}
                        onClick={() => onRescan(s.id, s.scan_mode)}
                      >
                        <RefreshCw size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => epiApi.exportPdf(s.id, lang)}
                        className="btn btn-sm"
                        title={t.downloadPdf}
                      >
                        <Download size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        title={t.deleteBtn}
                        onClick={() => onDeleteScan(s.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
