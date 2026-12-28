import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  User,
  Eye,
  EyeOff,
  Languages,
  FileSearch,
  Cpu,
  BookOpenCheck,
  Award,
} from 'lucide-react';
import { epiApi, setStoredToken } from '../api';

export default function LoginGate({ t, lang, onToggleLang, onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await epiApi.login(username.trim(), password);
      setStoredToken(data.access_token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message || (lang === 'ar' ? 'تعذّر تسجيل الدخول' : 'Authentication failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="gate-backdrop">
      <section className="gate-brand-pane">
        <div>
          <div className="gate-emblem-row">
            <div className="epi-monogram">EPI</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: '0.03em' }}>
                Electronic Plagiarism &amp; Integrity
              </div>
              <div style={{ fontSize: 12.5, color: '#a6b0c3' }}>{t.slogan}</div>
            </div>
          </div>

          <h1 className="gate-headline">
            {lang === 'ar' ? t.brandArabic : 'Electronic Plagiarism & Academic Integrity'}
          </h1>
          <p className="gate-subtitle">{t.developer}</p>
          <p className="gate-description">{t.heroDesc}</p>

          <div className="gate-pillars">
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <FileSearch size={16} />
                <span>{lang === 'ar' ? 'فحص الاستلال والتشابه العلمي' : 'Plagiarism & Similarity'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'حرفي وجزئي ودلالي وإعادة صياغة عبر 7 محركات متكاملة.'
                  : 'Exact, partial, semantic, and paraphrase verification across 7 engines.'}
              </p>
            </div>
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <Cpu size={16} />
                <span>{lang === 'ar' ? 'فحص الذكاء الاصطناعي المستقل' : 'Independent AI Detection'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'تحليل إحصائي ولغوي مستقل لكل فقرة بالعربية والإنجليزية.'
                  : 'Calibrated bilingual Arabic & English paragraph-level probability.'}
              </p>
            </div>
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <BookOpenCheck size={16} />
                <span>{lang === 'ar' ? 'مصادر أكاديمية مفتوحة' : 'Open Scholarly Sources'}</span>
              </div>
              <p className="gate-pillar-desc">
                OpenAlex · Crossref · Semantic Scholar · DOAJ · OpenAIRE · arXiv
              </p>
            </div>
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <Award size={16} />
                <span>{lang === 'ar' ? 'تقارير احترافية مجانية' : 'Free Turnitin-Style PDFs'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'تمييز لوني ومقارنة المصادر وتصدير PDF جاهز للطباعة مجاناً.'
                  : 'Color-coded matches, source links, and print-ready PDF exports.'}
              </p>
            </div>
          </div>
        </div>

        <div className="gate-footer-credit">
          <span>EPI — {t.developer}</span>
          <span>{t.freeBadge}</span>
        </div>
      </section>

      <section className="gate-form-pane">
        <div className="gate-lang-bar">
          <button type="button" className="btn btn-sm" onClick={onToggleLang}>
            <Languages size={15} />
            <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
          </button>
        </div>

        <div className="gate-card">
          <div className="gate-card-badge">
            <ShieldCheck size={15} />
            <span>{t.gateBadge}</span>
          </div>
          <h2>{t.gateTitle}</h2>
          <p className="gate-card-hint">{t.gateHint}</p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="epi-username">
                {t.usernameLabel}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="epi-username"
                  type="text"
                  className="input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Dr. MOHAMMED RAFID"
                  autoComplete="username"
                  required
                  style={{ paddingInlineStart: 38 }}
                />
                <User
                  size={16}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    insetInlineStart: 12,
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="epi-password">
                {t.passwordLabel}
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="epi-password"
                  type={showPass ? 'text' : 'password'}
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  required
                  style={{ paddingInlineStart: 38, paddingInlineEnd: 40 }}
                />
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    insetInlineStart: 12,
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  style={{
                    position: 'absolute',
                    top: '50%',
                    insetInlineEnd: 8,
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 4,
                  }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              id="epi-login-submit"
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: 8 }}
              disabled={loading}
            >
              <ShieldCheck size={18} />
              <span>{loading ? t.loggingIn : t.loginBtn}</span>
            </button>
          </form>

          <div
            style={{
              marginTop: 22,
              paddingTop: 16,
              borderTop: '1px solid var(--border-hairline)',
              fontSize: 12,
              color: 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            <div>EPI — Electronic Plagiarism &amp; Integrity</div>
            <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginTop: 2 }}>
              {t.developer}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
