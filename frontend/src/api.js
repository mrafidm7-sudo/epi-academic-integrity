import { openPrintableReport, standaloneEngine } from './standaloneEngine';

const TOKEN_KEY = 'epi_auth_token_v1';
let backendModePromise = null;

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem('epi_session_v1');
  }
}

async function isFastApiAvailable() {
  if (!backendModePromise) {
    backendModePromise = (async () => {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        if (!res.ok) return false;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return false;
        const body = await res.json();
        return body?.status === 'ok';
      } catch {
        return false;
      }
    })();
  }
  return backendModePromise;
}

async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = { ...(options.headers || {}) };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, { ...options, headers });
  if (res.status === 401) {
    setStoredToken('');
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || 'Unauthorized');
  }
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export const epiApi = {
  async login(username, password) {
    if (await isFastApiAvailable()) {
      return apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
    }
    return standaloneEngine.login(username, password);
  },

  async loginWithGoogle(email, access_code, display_name = '') {
    if (await isFastApiAvailable()) {
      return apiRequest('/api/auth/google-login', {
        method: 'POST',
        body: JSON.stringify({ email, access_code, display_name }),
      });
    }
    return standaloneEngine.loginWithGoogle(email, access_code, display_name);
  },

  async me() {
    if (await isFastApiAvailable()) return apiRequest('/api/auth/me');
    return standaloneEngine.me();
  },

  async changePassword(current_password, new_password) {
    if (await isFastApiAvailable()) {
      return apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password, new_password }),
      });
    }
    return standaloneEngine.changePassword(current_password, new_password);
  },

  async platformInfo() {
    if (await isFastApiAvailable()) return apiRequest('/api/platform-info');
    return standaloneEngine.platformInfo();
  },

  async runScan(mode, formData) {
    if (await isFastApiAvailable()) {
      const ep = mode === 'combined' ? '/api/scans/combined' : mode === 'ai' ? '/api/scans/ai' : '/api/scans/plagiarism';
      return apiRequest(ep, { method: 'POST', body: formData });
    }
    return standaloneEngine.runScan(mode, formData);
  },

  async listScans(mode = '', q = '') {
    if (await isFastApiAvailable()) {
      const params = new URLSearchParams();
      if (mode) params.set('mode', mode);
      if (q) params.set('q', q);
      const qs = params.toString();
      return apiRequest(`/api/scans${qs ? `?${qs}` : ''}`);
    }
    return standaloneEngine.listScans(mode, q);
  },

  async getScan(scanId) {
    if (await isFastApiAvailable()) return apiRequest(`/api/scans/${scanId}`);
    return standaloneEngine.getScan(scanId);
  },

  async rescan(scanId, targetMode = '') {
    if (await isFastApiAvailable()) {
      return apiRequest(`/api/scans/${scanId}/rescan${targetMode ? `?target_mode=${targetMode}` : ''}`, { method: 'POST' });
    }
    return standaloneEngine.rescan(scanId, targetMode);
  },

  async deleteScan(scanId) {
    if (await isFastApiAvailable()) return apiRequest(`/api/scans/${scanId}`, { method: 'DELETE' });
    return standaloneEngine.deleteScan(scanId);
  },

  async exportPdf(scanRecordOrId, lang = 'ar') {
    if (await isFastApiAvailable()) {
      const id = typeof scanRecordOrId === 'string' ? scanRecordOrId : scanRecordOrId.id;
      window.open(`/api/scans/${id}/pdf?lang=${lang}&token=${encodeURIComponent(getStoredToken())}`, '_blank');
      return;
    }
    const rec = typeof scanRecordOrId === 'string' ? await standaloneEngine.getScan(scanRecordOrId) : scanRecordOrId;
    openPrintableReport(rec, lang);
  },

  async stats() {
    if (await isFastApiAvailable()) return apiRequest('/api/stats');
    return standaloneEngine.stats();
  },

  async benchmarks() {
    if (await isFastApiAvailable()) return apiRequest('/api/benchmarks');
    return standaloneEngine.benchmarks();
  },

  async getSettings() {
    if (await isFastApiAvailable()) return apiRequest('/api/settings');
    return standaloneEngine.getSettings();
  },

  async updateSettings(payload) {
    if (await isFastApiAvailable()) {
      return apiRequest('/api/settings', { method: 'PUT', body: JSON.stringify(payload) });
    }
    return standaloneEngine.updateSettings(payload);
  },

  async listRepository() {
    if (await isFastApiAvailable()) return apiRequest('/api/repository');
    return standaloneEngine.listRepository();
  },

  async deleteRepositoryItem(itemId) {
    if (await isFastApiAvailable()) return apiRequest(`/api/repository/${itemId}`, { method: 'DELETE' });
    return standaloneEngine.deleteRepositoryItem(itemId);
  },

  async auditLogs() {
    if (await isFastApiAvailable()) return apiRequest('/api/audit-logs');
    return standaloneEngine.auditLogs();
  },
};
