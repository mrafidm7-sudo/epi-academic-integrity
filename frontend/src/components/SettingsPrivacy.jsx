import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Database,
  Shield,
  Trash2,
  CheckCircle2,
  KeyRound,
  ScrollText,
} from 'lucide-react';
import { epiApi } from '../api';

export default function SettingsPrivacy({
  t,
  lang,
  mode = 'settings', // 'settings' | 'repository'
  settings,
  repository,
  auditLogs,
  onSettingsUpdated,
  onDeleteRepoItem,
}) {
  const [form, setForm] = useState(() => ({
    exclude_references: settings?.exclude_references ?? true,
    exclude_quotes: settings?.exclude_quotes ?? true,
    min_match_words: settings?.min_match_words ?? 6,
    language: settings?.language ?? 'auto',
    scan_scope: settings?.scan_scope ?? 'comprehensive',
    include_internal_db: settings?.include_internal_db ?? true,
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
      ...(settings?.sources || {}),
    },
  }));
  const [savedMsg, setSavedMsg] = useState('');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  async function saveDefaults(e) {
    e.preventDefault();
    setSavedMsg('');
    const res = await epiApi.updateSettings(form);
    onSettingsUpdated(res.settings);
    setSavedMsg(t.settingsSaved);
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    try {
      await epiApi.changePassword(curPass, newPass);
      setCurPass('');
      setNewPass('');
      setPassMsg(lang === 'ar' ? 'تم تحديث رمز المرور بنجاح وتشفيره.' : 'Password updated and hashed securely.');
    } catch (err) {
      setPassErr(err.message);
    }
  }

  if (mode === 'repository') {
    return (
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Database size={19} />
            <span>{t.navRepo}</span>
          </h2>
          <span className="badge badge-ok">{repository.length} {lang === 'ar' ? 'بحث مدرج بموافقة صريحة' : 'Opted-in Papers'}</span>
        </div>

        <p style={{ marginTop: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
          {lang === 'ar'
            ? 'لا يُضاف أي بحث إلى قاعدة البيانات الداخلية إلا بموافقة صريحة من الباحث عند الرفع، ويمكن حذفه نهائياً في أي وقت.'
            : 'Manuscripts are only indexed here with explicit consent during submission and can be permanently removed at any time.'}
        </p>

        {repository.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
            {lang === 'ar'
              ? 'قاعدة البيانات الداخلية فارغة حالياً. فعّل خيار الموافقة عند رفع بحث لإدراجه.'
              : 'Internal repository is currently empty. Enable the opt-in consent box when scanning to add a paper.'}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="epi-table">
              <thead>
                <tr>
                  <th>{t.paperTitle}</th>
                  <th>{t.researcherName}</th>
                  <th>{lang === 'ar' ? 'اللغة' : 'Lang'}</th>
                  <th>{lang === 'ar' ? 'الكلمات' : 'Words'}</th>
                  <th>{lang === 'ar' ? 'تاريخ الموافقة' : 'Consent Date'}</th>
                  <th>{lang === 'ar' ? 'حذف' : 'Remove'}</th>
                </tr>
              </thead>
              <tbody>
                {repository.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 700 }}>{item.paper_title}</td>
                    <td>{item.researcher_name}</td>
                    <td className="mono">{item.language.toUpperCase()}</td>
                    <td className="mono">{item.word_count}</td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {item.consent_granted_at.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => onDeleteRepoItem(item.id)}
                      >
                        <Trash2 size={13} />
                        <span>{t.deleteBtn}</span>
                      </button>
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

  return (
    <div>
      {/* Default Scan Settings */}
      <form className="card" onSubmit={saveDefaults}>
        <div className="card-header">
          <h2 className="card-title">
            <SlidersHorizontal size={18} />
            <span>{lang === 'ar' ? 'إعدادات الفحص الافتراضية والاستثناءات' : 'Default Scan Settings & Exclusions'}</span>
          </h2>
        </div>

        <div className="toggle-grid" style={{ marginBottom: 16 }}>
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={form.exclude_references}
              onChange={(e) => setForm((f) => ({ ...f, exclude_references: e.target.checked }))}
            />
            <span>{t.excludeRefs}</span>
          </label>
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={form.exclude_quotes}
              onChange={(e) => setForm((f) => ({ ...f, exclude_quotes: e.target.checked }))}
            />
            <span>{t.excludeQuotes}</span>
          </label>
          <label className="toggle-chip">
            <input
              type="checkbox"
              checked={form.include_internal_db}
              onChange={(e) => setForm((f) => ({ ...f, include_internal_db: e.target.checked }))}
            />
            <span>{lang === 'ar' ? 'تفعيل فحص القاعدة الداخلية' : 'Enable Internal Repository Search'}</span>
          </label>
        </div>

        <div className="form-grid" style={{ marginBottom: 16 }}>
          <div className="form-group">
            <label className="form-label">{t.minWords}</label>
            <input
              type="number"
              min={4}
              max={20}
              className="input"
              value={form.min_match_words}
              onChange={(e) => setForm((f) => ({ ...f, min_match_words: Number(e.target.value) }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">{t.langLabel}</label>
            <select
              className="select"
              value={form.language}
              onChange={(e) => setForm((f) => ({ ...f, language: e.target.value }))}
            >
              <option value="auto">{lang === 'ar' ? 'اكتشاف تلقائي (عربي / إنجليزي)' : 'Auto-detect (Arabic / English)'}</option>
              <option value="ar">{lang === 'ar' ? 'العربية' : 'Arabic'}</option>
              <option value="en">{lang === 'ar' ? 'الإنجليزية' : 'English'}</option>
            </select>
          </div>
        </div>

        <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>
          {lang === 'ar' ? 'المصادر الأكاديمية المفتوحة المفعّلة:' : 'Enabled Free Academic & Web Sources:'}
        </div>
        <div className="toggle-grid" style={{ marginBottom: 16 }}>
          {Object.entries(form.sources).map(([key, enabled]) => (
            <label key={key} className="toggle-chip">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    sources: { ...f.sources, [key]: e.target.checked },
                  }))
                }
              />
              <span style={{ textTransform: 'uppercase', fontSize: 12.5 }}>{key.replace('_', ' ')}</span>
            </label>
          ))}
        </div>

        {savedMsg && (
          <div className="alert alert-info" style={{ marginBottom: 14 }}>
            <CheckCircle2 size={16} />
            <span>{savedMsg}</span>
          </div>
        )}

        <button type="submit" className="btn btn-primary">
          {t.saveSettings}
        </button>
      </form>

      {/* Password Security Update */}
      <form className="card" onSubmit={handleChangePassword}>
        <div className="card-header">
          <h2 className="card-title">
            <KeyRound size={18} />
            <span>{lang === 'ar' ? 'تحديث رمز المرور وحماية الحساب' : 'Account Security & Password Update'}</span>
          </h2>
          <span className="badge badge-ok">
            <Shield size={12} />
            <span>PBKDF2-SHA256</span>
          </span>
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">{lang === 'ar' ? 'رمز المرور الحالي' : 'Current Password'}</label>
            <input
              type="password"
              className="input"
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">{lang === 'ar' ? 'رمز المرور الجديد' : 'New Password'}</label>
            <input
              type="password"
              className="input"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              minLength={6}
              required
            />
          </div>
        </div>

        {passErr && <div className="alert alert-error" style={{ marginBottom: 12 }}>{passErr}</div>}
        {passMsg && <div className="alert alert-info" style={{ marginBottom: 12 }}>{passMsg}</div>}

        <button type="submit" className="btn btn-primary">
          {lang === 'ar' ? 'تحديث رمز المرور' : 'Update Password'}
        </button>
      </form>

      {/* Audit Log (Section 11 Item 8) */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <ScrollText size={18} />
            <span>{lang === 'ar' ? 'سجل عمليات الوصول والتعديل والحذف (Audit Log)' : 'Security Access & Operations Audit Log'}</span>
          </h2>
          <span className="badge badge-neutral mono">{auditLogs.length}</span>
        </div>
        <div className="table-wrap" style={{ maxHeight: 340, overflowY: 'auto' }}>
          <table className="epi-table">
            <thead>
              <tr>
                <th>{lang === 'ar' ? 'العملية' : 'Action'}</th>
                <th>{lang === 'ar' ? 'المستخدم' : 'User'}</th>
                <th>{lang === 'ar' ? 'التفاصيل' : 'Details'}</th>
                <th>{lang === 'ar' ? 'التوقيت (UTC)' : 'Timestamp'}</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td><span className="badge badge-neutral mono">{log.action}</span></td>
                  <td>{log.username}</td>
                  <td style={{ fontSize: 12.5 }}>{log.details}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{log.created_at.slice(0, 19).replace('T', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
