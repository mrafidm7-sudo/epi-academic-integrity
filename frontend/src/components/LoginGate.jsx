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
  Smartphone,
  Monitor,
} from 'lucide-react';
import { epiApi, setStoredToken } from '../api';

export default function LoginGate({ t, lang, platformMode, onToggleLang, onAuthenticated }) {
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
      setError(
        err.message ||
          (lang === 'ar' ? 'اسم الدخول أو كلمة المرور غير صحيحة' : 'Invalid username or password')
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="gate-backdrop">
      <section className="gate-brand-pane">
        <div>
          <div className="gate-emblem-row">
            <img
              src="./epi-logo.png"
              alt="EPI Crest"
              className="epi-logo-img lg"
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: '0.04em', color: '#ffffff' }}>
                EPI — Electronic Plagiarism &amp; Integrity
              </div>
              <div style={{ fontSize: 12.5, color: '#9fb0c7', marginTop: 2 }}>{t.slogan}</div>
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
                <FileSearch size={16} style={{ color: '#f87171' }} />
                <span>{lang === 'ar' ? 'فحص الاستلال والتشابه العلمي' : 'Plagiarism & Similarity'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'حرفي وجزئي ودلالي وإعادة صياغة عبر 7 محركات تحليل مستقلة.'
                  : 'Exact, partial, semantic, and paraphrase checks across 7 modular engines.'}
              </p>
            </div>
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <Cpu size={16} style={{ color: '#22d3ee' }} />
                <span>{lang === 'ar' ? 'فحص الذكاء الاصطناعي المستقل' : 'Independent AI Detection'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'تحليل إحصائي ولغوي لكل فقرة بمعايرة منفصلة للعربية والإنجليزية.'
                  : 'Calibrated Arabic & English paragraph-level probability and signals.'}
              </p>
            </div>
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <BookOpenCheck size={16} style={{ color: '#34d399' }} />
                <span>{lang === 'ar' ? 'مصادر أكاديمية مفتوحة' : 'Open Scholarly Sources'}</span>
              </div>
              <p className="gate-pillar-desc">
                OpenAlex · Crossref · DOAJ · Wikipedia · Internal Repository
              </p>
            </div>
            <div className="gate-pillar">
              <div className="gate-pillar-title">
                <Award size={16} style={{ color: '#fbbf24' }} />
                <span>{lang === 'ar' ? 'حماية دخول مشفّرة بالكامل' : 'Encrypted Private Access'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'بوابة دخول إلزامية مشفّرة بـ PBKDF2-SHA256 تمنع أي وصول غير مصرّح به.'
                  : 'Mandatory PBKDF2-SHA256 access gate preventing unauthorized entry.'}
              </p>
            </div>
          </div>
        </div>

        <div className="gate-footer-credit">
          <span>EPI v2.0 — {t.developer}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {platformMode === 'iphone' ? (
              <>
                <Smartphone size={14} />
                <span>iPhone Edition</span>
              </>
            ) : platformMode === 'windows' ? (
              <>
                <Monitor size={14} />
                <span>Windows 11 Desktop Edition</span>
              </>
            ) : (
              <span>{t.freeBadge}</span>
            )}
          </span>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 18 }}>
            <img src="./epi-logo.png" alt="EPI Logo" className="epi-logo-img md" />
            <div>
              <div className="gate-card-badge" style={{ marginBottom: 6 }}>
                <ShieldCheck size={14} />
                <span>{t.gateBadge}</span>
              </div>
              <h2 style={{ margin: 0, fontSize: 20 }}>{t.gateTitle}</h2>
            </div>
          </div>

          <p className="gate-card-hint">{t.gateHint}</p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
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
                  placeholder={t.usernamePlaceholder}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  style={{ paddingInlineStart: 40 }}
                />
                <User
                  size={16}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    insetInlineStart: 13,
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
                  placeholder={t.passwordPlaceholder}
                  autoComplete="current-password"
                  required
                  style={{ paddingInlineStart: 40, paddingInlineEnd: 42 }}
                />
                <Lock
                  size={16}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    insetInlineStart: 13,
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
                    padding: 5,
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
              style={{ width: '100%', marginTop: 10 }}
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
            <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginTop: 3 }}>
              {t.developer}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
