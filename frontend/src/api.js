const TOKEN_KEY = 'epi_auth_token_v1';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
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
  login: (username, password) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => apiRequest('/api/auth/me'),
  changePassword: (current_password, new_password) =>
    apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    }),
  platformInfo: () => apiRequest('/api/platform-info'),
  runScan: (mode, formData) =>
    apiRequest(mode === 'ai' ? '/api/scans/ai' : '/api/scans/plagiarism', {
      method: 'POST',
      body: formData,
    }),
  listScans: (mode = '', q = '') => {
    const params = new URLSearchParams();
    if (mode) params.set('mode', mode);
    if (q) params.set('q', q);
    const qs = params.toString();
    return apiRequest(`/api/scans${qs ? `?${qs}` : ''}`);
  },
  getScan: (scanId) => apiRequest(`/api/scans/${scanId}`),
  rescan: (scanId, targetMode = '') =>
    apiRequest(`/api/scans/${scanId}/rescan${targetMode ? `?target_mode=${targetMode}` : ''}`, {
      method: 'POST',
    }),
  deleteScan: (scanId) => apiRequest(`/api/scans/${scanId}`, { method: 'DELETE' }),
  pdfUrl: (scanId, lang = 'ar') =>
    `/api/scans/${scanId}/pdf?lang=${lang}&token=${encodeURIComponent(getStoredToken())}`,
  stats: () => apiRequest('/api/stats'),
  benchmarks: () => apiRequest('/api/benchmarks'),
  getSettings: () => apiRequest('/api/settings'),
  updateSettings: (payload) =>
    apiRequest('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  listRepository: () => apiRequest('/api/repository'),
  deleteRepositoryItem: (itemId) =>
    apiRequest(`/api/repository/${itemId}`, { method: 'DELETE' }),
  auditLogs: () => apiRequest('/api/audit-logs'),
};
