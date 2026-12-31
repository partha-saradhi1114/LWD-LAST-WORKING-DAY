import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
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
  register: (payload) =>
    api.post('/auth/register', payload, payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined),
  verifyOtp: (payload) => api.post('/auth/verify-otp', payload),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
  changePassword: (payload) => api.post('/auth/change-password', payload),
  switchRole: (role) => api.post('/auth/switch-role', { role }),
  me: () => api.get('/auth/me'),
};

export const candidateApi = {
  list: (params) => api.get('/candidates', { params }),
  getById: (id) => api.get(`/candidates/${id}`),
  unlockContact: (id) => api.post(`/candidates/${id}/unlock-contact`),
  viewResume: (id) => api.get(`/candidates/${id}/resume`),
  chargeDownload: (count) => api.post('/candidates/charge-download', { count }),
};

export const shortlistApi = {
  list: () => api.get('/shortlists'),
  folders: () => api.get('/shortlists/folders'),
  createFolder: (payload) => api.post('/shortlists/folders', payload),
  renameFolder: (id, payload) => api.patch(`/shortlists/folders/${id}`, payload),
  deleteFolder: (id) => api.delete(`/shortlists/folders/${id}`),
  toggle: (payload) => api.post('/shortlists/toggle', payload),
  updateNote: (id, payload) => api.patch(`/shortlists/${id}`, payload),
  bulkAction: (payload) => api.post('/shortlists/bulk', payload),
};

export const jobApi = {
  list: (params) => api.get('/jobs', { params }),
  create: (payload) => api.post('/jobs', payload),
  update: (id, payload) => api.put(`/jobs/${id}`, payload),
  remove: (id) => api.delete(`/jobs/${id}`),
};

export const applicationApi = {
  list: (params) => api.get('/applications', { params }),
  create: (payload) => api.post('/applications', payload),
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
  recruiters: () => api.get('/company/recruiters'),
  recruiterActivity: (id) => api.get(`/company/recruiters/${id}/activity`),
  createRecruiter: (payload) => api.post('/company/recruiters', payload),
  updateRecruiter: (id, payload) => api.patch(`/company/recruiters/${id}`, payload),
  updateRecruiterStatus: (id, status) => api.patch(`/company/recruiters/${id}/status`, { status }),
  resetRecruiterPassword: (id, payload) => api.post(`/company/recruiters/${id}/reset-password`, payload),
  requestQuota: (payload) => api.post('/company/request-quota', payload),
  updateRecruiterQuotas: (id, payload) => api.patch(`/company/recruiters/${id}/quotas`, payload),
};

export const contactApi = {
  list: () => api.get('/contacts'),
  update: (id, payload) => api.patch(`/contacts/${id}`, payload),
};

export const plansApi = {
  overview: () => api.get('/plans'),
  job360Plans: () => api.get('/plans/job360'),
  checkout: (payload) => api.post('/plans/checkout', payload),
  verify: (payload) => api.post('/plans/verify', payload),
  createOrder: (payload) => api.post('/plans/create-order', payload),
  verifyPayment: (payload) => api.post('/plans/verify-payment', payload),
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
