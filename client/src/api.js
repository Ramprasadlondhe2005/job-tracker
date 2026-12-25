import axios from 'axios';

const TOKEN_KEY = 'jobtrail_token';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = error.config?.url?.includes('/auth/');
    if (error.response?.status === 401 && !isAuthRoute && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function saveToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

/* Auth API */
export const authApi = {
  register: async (payload) => (await api.post('/auth/register', payload)).data.data,
  login: async (payload) => (await api.post('/auth/login', payload)).data.data,
  demoLogin: async () => (await api.post('/auth/demo')).data.data,
  logout: async () => (await api.post('/auth/logout')).data,
  me: async () => (await api.get('/auth/me')).data.data,
  updateProfile: async (payload) => (await api.put('/auth/profile', payload)).data.data,
};

/* Applications API */
export const getApplications = async (params = {}, signal) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const res = await api.get('/applications', { params: cleanParams, signal });
  return res.data;
};

export const getApplication = async (id) => {
  const res = await api.get(`/applications/${id}`);
  return res.data.data;
};

export const createApplication = async (data) => {
  const res = await api.post('/applications', data);
  return res.data.data;
};

export const updateApplication = async (id, data) => {
  const res = await api.put(`/applications/${id}`, data);
  return res.data.data;
};

export const updateApplicationStatus = async (id, status, note) => {
  const res = await api.patch(`/applications/${id}/status`, { status, note });
  return res.data.data;
};

export const deleteApplication = async (id) => {
  const res = await api.delete(`/applications/${id}`);
  return res.data;
};

export const bulkUpdateApplications = async (payload) => {
  const res = await api.patch('/applications/bulk', payload);
  return res.data;
};

export const addApplicationNote = async (id, message) => {
  const res = await api.post(`/applications/${id}/notes`, { message });
  return res.data.data;
};

export const addInterviewRound = async (id, payload) => {
  const res = await api.post(`/applications/${id}/interviews`, payload);
  return res.data.data;
};

export const updateInterviewRound = async (id, roundId, payload) => {
  const res = await api.put(`/applications/${id}/interviews/${roundId}`, payload);
  return res.data.data;
};

export const deleteInterviewRound = async (id, roundId) => {
  const res = await api.delete(`/applications/${id}/interviews/${roundId}`);
  return res.data.data;
};

export const getStats = async () => {
  const res = await api.get('/applications/stats');
  return res.data.data;
};

export const exportApplicationsCsv = async () => {
  const res = await api.get('/applications/export/csv', { responseType: 'blob' });
  const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `jobtrail-applications-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const importApplicationsCsv = async (csv) => {
  const res = await api.post('/applications/import/csv', { csv });
  return res.data;
};

export const seedSampleApplications = async (options = {}) => {
  const res = await api.post('/applications/seed-sample', options);
  return res.data;
};

export default api;
