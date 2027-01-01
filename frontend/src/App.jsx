import React, { useEffect, useState } from 'react';
import {
  FileSearch,
  History,
  FileBarChart2,
  BarChart3,
  Database,
  SlidersHorizontal,
  Info,
  Languages,
  Moon,
  Sun,
  LogOut,
  Menu,
  X,
  UserCheck,
  Download,
  Smartphone,
  Monitor,
} from 'lucide-react';
import { epiApi, getStoredToken, setStoredToken } from './api';
import { TRANSLATIONS } from './i18n';
import LoginGate from './components/LoginGate';
import ScannerHub from './components/ScannerHub';
import ReportView from './components/ReportView';
import HistoryPanel from './components/HistoryPanel';
import StatsBenchmarks from './components/StatsBenchmarks';
import SettingsPrivacy from './components/SettingsPrivacy';
import PlatformInfo from './components/PlatformInfo';

function detectPlatformMode() {
  if (typeof window === 'undefined') return 'web';
  if (window.__EPI_PLATFORM__) return window.__EPI_PLATFORM__;
  const p = window.location.pathname.toLowerCase();
  if (p.includes('/iphone')) return 'iphone';
  if (p.includes('/windows')) return 'windows';
  return 'web';
}

export default function App() {
  const platformMode = detectPlatformMode();
  const [lang, setLang] = useState(() => localStorage.getItem('epi_lang') || 'ar');
  const [theme, setTheme] = useState(() => localStorage.getItem('epi_theme') || 'light');
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [activeView, setActiveView] = useState('scanner');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeScan, setActiveScan] = useState(null);
  const [rescanning, setRescanning] = useState(false);

  const [scans, setScans] = useState([]);
  const [stats, setStats] = useState(null);
  const [benchmarks, setBenchmarks] = useState(null);
  const [settings, setSettings] = useState(null);
  const [repository, setRepository] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [platformInfo, setPlatformInfo] = useState(null);

  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [dismissBanner, setDismissBanner] = useState(false);

  const t = TRANSLATIONS[lang];
  const isStandalonePwa =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone === true);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('epi_lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('epi_theme', theme);
  }, [theme]);

  useEffect(() => {
    function onBeforeInstall(e) {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  useEffect(() => {
    async function verifySession() {
      const token = getStoredToken();
      if (!token) {
        setAuthChecked(true);
        return;
      }
      try {
        const res = await epiApi.me();
        setUser(res.user);
      } catch {
        setStoredToken('');
        setUser(null);
      } finally {
        setAuthChecked(true);
      }
    }
    verifySession();
  }, []);

  async function refreshDashboardData() {
    try {
      const [scansRes, statsRes, settingsRes, repoRes, logsRes, infoRes, benchRes] =
        await Promise.all([
          epiApi.listScans(),
          epiApi.stats(),
          epiApi.getSettings(),
          epiApi.listRepository(),
          epiApi.auditLogs(),
          epiApi.platformInfo(),
          epiApi.benchmarks(),
        ]);
      setScans(scansRes.scans || []);
      setStats(statsRes);
      setSettings(settingsRes.settings);
      setRepository(repoRes.items || []);
      setAuditLogs(logsRes.logs || []);
      setPlatformInfo(infoRes);
      setBenchmarks(benchRes);
    } catch (err) {
      console.error('Failed loading workspace data:', err);
    }
  }

  useEffect(() => {
    if (user) {
      refreshDashboardData();
    }
  }, [user]);

  function handleToggleLang() {
    setLang((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }

  function handleLogout() {
    setStoredToken('');
    setUser(null);
    setActiveScan(null);
    setActiveView('scanner');
  }

  async function handleInstallPwa() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      setDeferredInstallPrompt(null);
    } else {
      alert(
        lang === 'ar'
          ? 'لتثبيت EPI على Windows 11: اضغط أيقونة «تثبيت التطبيق» في شريط عنوان المتصفح (Edge أو Chrome) أو القائمة (•••) ← التطبيقات ← تثبيت هذا الموقع كتطبيق.'
          : 'To install EPI on Windows 11: click the Install App icon in Edge/Chrome address bar, or Menu (•••) -> Apps -> Install this site as an app.'
      );
    }
  }

  function handleScanComplete(scanRecord) {
    setActiveScan(scanRecord);
    setActiveView('report');
    refreshDashboardData();
  }

  async function handleOpenScan(scanId) {
    const full = await epiApi.getScan(scanId);
    setActiveScan(full);
    setActiveView('report');
    setMobileOpen(false);
  }

  async function handleRescan(scanId, targetMode) {
    setRescanning(true);
    try {
      const updated = await epiApi.rescan(scanId, targetMode);
      setActiveScan(updated);
      setActiveView('report');
      await refreshDashboardData();
    } finally {
      setRescanning(false);
    }
  }

  async function handleDeleteScan(scanId) {
    await epiApi.deleteScan(scanId);
    if (activeScan?.id === scanId) setActiveScan(null);
    await refreshDashboardData();
  }

  async function handleFilterScans(mode, q) {
    const res = await epiApi.listScans(mode, q);
    setScans(res.scans || []);
  }

  async function handleDeleteRepoItem(itemId) {
    await epiApi.deleteRepositoryItem(itemId);
    await refreshDashboardData();
  }

  if (!authChecked) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#12151a', color: '#fff' }}>
        <div style={{ textAlign: 'center' }}>
          <img src="./epi-logo.png" alt="EPI" className="epi-logo-img lg" style={{ margin: '0 auto 14px', display: 'block' }} />
          <div style={{ fontSize: 14, color: '#aeb8ca' }}>EPI — Loading...</div>
        </div>
      </div>
    );
  }

  // Strictly enforce Access Gate before entering main interface
  if (!user) {
    return (
      <LoginGate
        t={t}
        lang={lang}
        platformMode={platformMode}
        onToggleLang={handleToggleLang}
        onAuthenticated={(u) => setUser(u)}
      />
    );
  }

  const navItemsPrimary = [
    { id: 'scanner', label: t.navScanner, shortAr: 'الفحص', shortEn: 'Scan', icon: FileSearch },
    { id: 'report', label: t.navReport, shortAr: 'التقرير', shortEn: 'Report', icon: FileBarChart2, badge: activeScan ? '1' : '' },
    { id: 'history', label: t.navHistory, shortAr: 'السجل', shortEn: 'History', icon: History, badge: scans.length ? String(scans.length) : '' },
    { id: 'stats', label: t.navStats, shortAr: 'الإحصائيات', shortEn: 'Stats', icon: BarChart3 },
  ];

  const navItemsManage = [
    { id: 'repository', label: t.navRepo, icon: Database, badge: repository.length ? String(repository.length) : '' },
    { id: 'settings', label: t.navSettings, icon: SlidersHorizontal },
    { id: 'info', label: t.navInfo, icon: Info },
  ];

  function selectNav(id) {
    setActiveView(id);
    setMobileOpen(false);
  }

  return (
    <div className="app-shell">
      {/* Executive Graphite Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <img src="./epi-logo.png" alt="EPI Crest" className="epi-logo-img sm" />
          <div className="sidebar-brand-text">
            <h1>EPI</h1>
            <span>{lang === 'ar' ? 'الاستلال الإلكتروني' : 'Plagiarism & Integrity'}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-btn"
            style={{ marginInlineStart: 'auto', color: '#fff' }}
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">{t.navWorkspace}</div>
          {navItemsPrimary.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => selectNav(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </button>
            );
          })}

          <div className="nav-section-label">{t.navManagement}</div>
          {navItemsManage.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => selectNav(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-dev-credit">
            <strong>{t.developer}</strong>
            <span>{t.slogan}</span>
          </div>
          <div
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              marginBottom: 10,
            }}
          >
            <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 2 }}>
              {lang === 'ar' ? 'الحساب المسجّل حالياً:' : 'Signed in account:'}
            </div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: '#ffffff',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={user.email || user.username}
            >
              {user.email || user.username}
            </div>
          </div>
          <div className="sidebar-user-row">
            <div className="user-pill" title={user.display_name || user.username}>
              <UserCheck size={15} />
              <span>{user.display_name || user.username}</span>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              style={{
                background: 'rgba(255,255,255,0.08)',
                borderColor: 'rgba(255,255,255,0.14)',
                color: '#fff',
              }}
              onClick={handleLogout}
              title={t.logout}
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-sm mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="topbar-title-group">
              <span className="topbar-title">
                EPI — Electronic Plagiarism &amp; Integrity
              </span>
              <span className="topbar-sub">{t.developer} · {t.freeBadge}</span>
            </div>
          </div>

          <div className="topbar-actions">
            {/* Active Signed-In Email Pill (Always Visible in Main Interface) */}
            <div
              id="epi-active-email-badge"
              className="email-status-pill"
              title={user.email || user.username}
            >
              <span className="email-status-dot" />
              <span className="email-status-label">
                {lang === 'ar' ? 'الحساب:' : 'Account:'}
              </span>
              <span className="email-status-value mono">{user.email || user.username}</span>
            </div>

            {!isStandalonePwa && (platformMode === 'windows' || deferredInstallPrompt) && (
              <button type="button" className="btn btn-sm btn-primary" onClick={handleInstallPwa}>
                <Download size={14} />
                <span>{t.installWinBtn}</span>
              </button>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              <span>{theme === 'light' ? t.darkMode : t.lightMode}</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={handleToggleLang}>
              <Languages size={15} />
              <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={handleLogout}
              title={t.logout}
            >
              <LogOut size={14} />
              <span>{t.logout}</span>
            </button>
          </div>
        </header>

        <main className="content-container">
          {/* Platform-Specific Install Helper Banner */}
          {!isStandalonePwa && !dismissBanner && platformMode === 'iphone' && (
            <div className="platform-banner no-print">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Smartphone size={18} style={{ color: '#22d3ee', flexShrink: 0 }} />
                <span>{t.installIphoneHint}</span>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.18)' }}
                onClick={() => setDismissBanner(true)}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {!isStandalonePwa && !dismissBanner && platformMode === 'windows' && (
            <div className="platform-banner no-print">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Monitor size={18} style={{ color: '#22d3ee', flexShrink: 0 }} />
                <span>
                  {lang === 'ar'
                    ? 'نسخة Windows 11 الاحترافية: يمكنك تثبيت EPI كبرنامج مستقل بأيقونته على سطح المكتب وشريط المهام.'
                    : 'Windows 11 Desktop Edition: Install EPI as a standalone app on your Desktop and Taskbar.'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#0e7490', color: '#fff', borderColor: '#0e7490' }}
                  onClick={handleInstallPwa}
                >
                  <Download size={14} />
                  <span>{t.installWinBtn}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.18)' }}
                  onClick={() => setDismissBanner(true)}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {activeView === 'scanner' && (
            <ScannerHub
              t={t}
              lang={lang}
              stats={stats}
              user={user}
              defaultSettings={settings}
              onScanComplete={handleScanComplete}
            />
          )}

          {activeView === 'report' && (
            <ReportView
              t={t}
              lang={lang}
              scanRecord={activeScan}
              onRescan={handleRescan}
              rescanning={rescanning}
            />
          )}

          {activeView === 'history' && (
            <HistoryPanel
              t={t}
              lang={lang}
              scans={scans}
              onOpenScan={handleOpenScan}
              onRescan={handleRescan}
              onDeleteScan={handleDeleteScan}
              onFilterChange={handleFilterScans}
            />
          )}

          {activeView === 'stats' && (
            <StatsBenchmarks lang={lang} stats={stats} benchmarks={benchmarks} />
          )}

          {activeView === 'repository' && (
            <SettingsPrivacy
              t={t}
              lang={lang}
              mode="repository"
              settings={settings}
              repository={repository}
              auditLogs={auditLogs}
              onSettingsUpdated={setSettings}
              onDeleteRepoItem={handleDeleteRepoItem}
            />
          )}

          {activeView === 'settings' && (
            <SettingsPrivacy
              t={t}
              lang={lang}
              mode="settings"
              settings={settings}
              repository={repository}
              auditLogs={auditLogs}
              onSettingsUpdated={setSettings}
              onDeleteRepoItem={handleDeleteRepoItem}
            />
          )}

          {activeView === 'info' && (
            <PlatformInfo t={t} lang={lang} info={platformInfo} />
          )}
        </main>
      </div>

      {/* Native iPhone / Mobile Frosted Bottom Tab Bar */}
      <nav className="mobile-bottom-nav no-print" aria-label="Mobile Navigation">
        {navItemsPrimary.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-tab-btn ${activeView === item.id ? 'active' : ''}`}
              onClick={() => selectNav(item.id)}
            >
              <Icon size={19} />
              <span>{lang === 'ar' ? item.shortAr : item.shortEn}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`mobile-tab-btn ${activeView === 'settings' ? 'active' : ''}`}
          onClick={() => selectNav('settings')}
        >
          <SlidersHorizontal size={19} />
          <span>{lang === 'ar' ? 'الإعدادات' : 'Settings'}</span>
        </button>
      </nav>
    </div>
  );
}
