import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lwd_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  register: (payload) => api.post('/auth/register', payload),
  verifyOtp: (payload) => api.post('/auth/verify-otp', payload),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
  switchRole: (role) => api.post('/auth/switch-role', { role }),
  me: () => api.get('/auth/me'),
};

export const candidateApi = {
  list: (params) => api.get('/candidates', { params }),
  getById: (id) => api.get(`/candidates/${id}`),
  unlockContact: (id) => api.post(`/candidates/${id}/unlock-contact`),
  viewResume: (id) => api.get(`/candidates/${id}/resume`),
};

export const shortlistApi = {
  list: () => api.get('/shortlists'),
  folders: () => api.get('/shortlists/folders'),
  createFolder: (payload) => api.post('/shortlists/folders', payload),
  toggle: (payload) => api.post('/shortlists/toggle', payload),
  updateNote: (id, payload) => api.patch(`/shortlists/${id}`, payload),
};

export const jobApi = {
  list: (params) => api.get('/jobs', { params }),
  create: (payload) => api.post('/jobs', payload),
  update: (id, payload) => api.put(`/jobs/${id}`, payload),
  remove: (id) => api.delete(`/jobs/${id}`),
};

export const applicationApi = {
  list: (params) => api.get('/applications', { params }),
  updateStage: (id, payload) => api.patch(`/applications/${id}/stage`, payload),
};

export const companyApi = {
  get: () => api.get('/company'),
  update: (payload) => api.put('/company', payload),
  uploadLogo: (formData) =>
    api.post('/company/logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  users: () => api.get('/company/users'),
  inviteUser: (payload) => api.post('/company/users', payload),
};

export const contactApi = {
  list: () => api.get('/contacts'),
  update: (id, payload) => api.patch(`/contacts/${id}`, payload),
};

export const plansApi = {
  overview: () => api.get('/plans'),
  upgrade: (payload) => api.post('/plans/upgrade', payload),
  topup: (payload) => api.post('/plans/topup', payload),
};

export const notificationApi = {
  list: () => api.get('/notifications'),
  readAll: () => api.patch('/notifications/read-all'),
};

export const job360Api = {
  status: () => api.get('/integrations/job360/status'),
  triggerSync: () => api.post('/integrations/job360/sync'),
  updateConfig: (payload) => api.put('/integrations/job360/config', payload),
  syncLogs: () => api.get('/integrations/job360/logs'),
};

export const chatApi = {
  status: () => api.get('/chat/status'),
  sessions: () => api.get('/chat/sessions'),
  getSession: (id) => api.get(`/chat/sessions/${id}`),
  deleteSession: (id) => api.delete(`/chat/sessions/${id}`),
  sendMessage: (payload) => api.post('/chat/message', payload, { timeout: 20000 }),
};

export default api;
