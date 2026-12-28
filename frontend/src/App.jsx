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

export default function App() {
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

  const t = TRANSLATIONS[lang];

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
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#171a20', color: '#fff' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="epi-monogram" style={{ margin: '0 auto 14px' }}>EPI</div>
          <div style={{ fontSize: 14, color: '#aeb8ca' }}>Loading EPI Platform...</div>
        </div>
      </div>
    );
  }

  // Enforce Access Gate before entering main interface
  if (!user) {
    return (
      <LoginGate
        t={t}
        lang={lang}
        onToggleLang={handleToggleLang}
        onAuthenticated={(u) => setUser(u)}
      />
    );
  }

  const navItemsPrimary = [
    { id: 'scanner', label: t.navScanner, icon: FileSearch },
    { id: 'report', label: t.navReport, icon: FileBarChart2, badge: activeScan ? '1' : '' },
    { id: 'history', label: t.navHistory, icon: History, badge: scans.length ? String(scans.length) : '' },
    { id: 'stats', label: t.navStats, icon: BarChart3 },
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
          <div className="epi-monogram sm">EPI</div>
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
          <div className="sidebar-user-row">
            <div className="user-pill" title={user.username}>
              <UserCheck size={15} />
              <span>{user.username}</span>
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
          </div>
        </header>

        <main className="content-container">
          {activeView === 'scanner' && (
            <ScannerHub
              t={t}
              lang={lang}
              stats={stats}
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
    </div>
  );
}
