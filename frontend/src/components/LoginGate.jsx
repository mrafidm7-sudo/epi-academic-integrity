import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  User,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  Languages,
  FileSearch,
  Cpu,
  BookOpenCheck,
  Award,
  Smartphone,
  Monitor,
  Layers,
} from 'lucide-react';
import { epiApi, setStoredToken } from '../api';

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3c-1.08.72-2.46 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.09A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l4-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.35.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l4 3.09c.95-2.85 3.6-4.97 6.72-4.97z" />
    </svg>
  );
}

export default function LoginGate({ t, lang, platformMode, onToggleLang, onAuthenticated }) {
  const [authTab, setAuthTab] = useState('google'); // 'google' | 'admin'
  const [googleEmail, setGoogleEmail] = useState('');
  const [accessCode, setAccessCode] = useState('');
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
      const data =
        authTab === 'google'
          ? await epiApi.loginWithGoogle(googleEmail.trim(), accessCode)
          : await epiApi.login(username.trim(), password);
      setStoredToken(data.access_token);
      onAuthenticated(data.user);
    } catch (err) {
      setError(
        err.message ||
          (lang === 'ar' ? 'تعذّر التحقق من بيانات الدخول أو رمز البرنامج' : 'Authentication failed')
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
            <img src="./epi-logo.png" alt="EPI Crest" className="epi-logo-img lg" />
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
                <Layers size={16} style={{ color: '#34d399' }} />
                <span>{lang === 'ar' ? 'فحص شامل موحّد (الاستلال + AI)' : 'Unified Plagiarism + AI Scan'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'افحص الاستلال والذكاء الاصطناعي معاً في ملف واحد وتقرير واحد شامل.'
                  : 'Run both plagiarism and AI detection together into one unified report.'}
              </p>
            </div>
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
                <Award size={16} style={{ color: '#fbbf24' }} />
                <span>{lang === 'ar' ? 'جلسة دائمة محمية برمز البرنامج' : 'Persistent Protected Session'}</span>
              </div>
              <p className="gate-pillar-desc">
                {lang === 'ar'
                  ? 'يبقى البرنامج مفتوحاً بحسابك حتى بعد إغلاق النافذة ولا يُسجَّل الخروج إلا باختيارك.'
                  : 'Stays signed in across app closes until you explicitly sign out.'}
              </p>
            </div>
          </div>
        </div>

        <div className="gate-footer-credit">
          <span>EPI v2.1 — {t.developer}</span>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
            <img src="./epi-logo.png" alt="EPI Logo" className="epi-logo-img md" />
            <div>
              <div className="gate-card-badge" style={{ marginBottom: 6 }}>
                <ShieldCheck size={14} />
                <span>{t.gateBadge}</span>
              </div>
              <h2 style={{ margin: 0, fontSize: 19.5 }}>{t.gateTitle}</h2>
            </div>
          </div>

          {/* Dual Login Mode Tabs: Google Account + Program Code | Developer Credentials */}
          <div className="login-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'google'}
              className={`login-tab-btn ${authTab === 'google' ? 'active' : ''}`}
              onClick={() => {
                setAuthTab('google');
                setError('');
              }}
            >
              <GoogleIcon />
              <span>{lang === 'ar' ? 'حساب Google + رمز البرنامج' : 'Google + Program Code'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'admin'}
              className={`login-tab-btn ${authTab === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setAuthTab('admin');
                setError('');
              }}
            >
              <User size={15} />
              <span>{lang === 'ar' ? 'اسم الدخول وكلمة المرور' : 'Developer Login'}</span>
            </button>
          </div>

          <p className="gate-card-hint" style={{ marginBottom: 18 }}>
            {authTab === 'google'
              ? lang === 'ar'
                ? 'أدخل بريد حسابك في Google مع رمز البرنامج المعتمد للدخول. سيظهر بريدك داخل الواجهة ويبقى الدخول مفتوحاً حتى تختار تسجيل الخروج.'
                : 'Enter your Google account email with the authorized EPI program code. Your email stays displayed and your session remains open until you sign out.'
              : t.gateHint}
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <Lock size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off">
            {authTab === 'google' ? (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="epi-google-email">
                    {lang === 'ar' ? 'البريد الإلكتروني (حساب Google) :' : 'Google Account Email:'}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="epi-google-email"
                      type="email"
                      className="input"
                      value={googleEmail}
                      onChange={(e) => setGoogleEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      required
                      style={{ paddingInlineStart: 40 }}
                    />
                    <Mail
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
                  <label className="form-label" htmlFor="epi-program-code">
                    {lang === 'ar' ? 'رمز البرنامج :' : 'EPI Program Access Code:'}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="epi-program-code"
                      type={showPass ? 'text' : 'password'}
                      className="input"
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      placeholder={lang === 'ar' ? 'أدخل رمز البرنامج المعتمد' : 'Enter EPI program code'}
                      autoComplete="current-password"
                      required
                      style={{ paddingInlineStart: 40, paddingInlineEnd: 42 }}
                    />
                    <KeyRound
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
                      aria-label="Toggle code visibility"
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
              </>
            ) : (
              <>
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
              </>
            )}

            <button
              id="epi-login-submit"
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: 10 }}
              disabled={loading}
            >
              {authTab === 'google' ? <GoogleIcon /> : <ShieldCheck size={18} />}
              <span>
                {loading
                  ? t.loggingIn
                  : authTab === 'google'
                  ? lang === 'ar'
                    ? 'الدخول بحساب Google إلى EPI'
                    : 'Sign In with Google to EPI'
                  : t.loginBtn}
              </span>
            </button>
          </form>

          <div
            style={{
              marginTop: 18,
              paddingTop: 14,
              borderTop: '1px solid var(--border-hairline)',
              fontSize: 12,
              color: 'var(--text-muted)',
              textAlign: 'center',
            }}
          >
            <div>
              {lang === 'ar'
                ? 'يبقى حسابك مفتوحاً تلقائياً عند إعادة فتح البرنامج ولا يُغلق إلا بزر تسجيل الخروج.'
                : 'Your session stays signed in automatically across restarts until you sign out.'}
            </div>
            <div style={{ fontWeight: 600, color: 'var(--text-secondary)', marginTop: 5 }}>
              EPI — {t.developer}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
