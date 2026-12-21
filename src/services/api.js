import axios from 'axios';
import { ensureFreshAccessToken, refreshOidcToken } from './oidcAuth';

const DOC_LOG_API_HOST = import.meta.env.VITE_DOC_LOG_API_URL || 'http://localhost:8001';

const docLogApi = axios.create({
  baseURL: DOC_LOG_API_HOST,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: false
});

export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
};

docLogApi.interceptors.request.use(async (config) => {
  const token = await ensureFreshAccessToken();
  const user = getCurrentUser();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (user?.id) {
    config.headers['X-User-Id'] = user.id;
  }
  if (user?.role) {
    config.headers['X-User-Role'] = user.role;
  }
  return config;
});

docLogApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    if (error?.response?.status === 401 && original && !original._oidcRetried) {
      original._oidcRetried = true;
      const newToken = await refreshOidcToken();
      if (newToken) {
        original.headers = original.headers || {};
        original.headers.Authorization = `Bearer ${newToken}`;
        return docLogApi(original);
      }
    }
    return Promise.reject(error);
  }
);

export const getAuthConfig = async () => {
  const response = await docLogApi.get('/auth/config');
  return response.data;
};

export const getDocuments = async ({ page = 1, page_size = 10, search = '', status = '', source_type = '' } = {}) => {
  const params = new URLSearchParams({ page: String(page), page_size: String(page_size) });
  if (search) params.append('search', search);
  if (status) params.append('status', status);
  if (source_type) params.append('source_type', source_type);
  const response = await docLogApi.get(`/embedding/docs?${params.toString()}`);
  return response.data;
};

export const uploadDocument = async (formData) => {
  const response = await docLogApi.post('/embedding/docs/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const deleteDocument = async (logId) => {
  const response = await docLogApi.delete(`/embedding/docs/${encodeURIComponent(logId)}`);
  return response.data;
};

export const getDocumentChunks = async (logId) => {
  const response = await docLogApi.get(`/embedding/docs/${encodeURIComponent(logId)}/chunks`);
  return response.data;
};

export const getDocumentDetails = async (logId) => {
  const response = await docLogApi.get(`/embedding/docs/${encodeURIComponent(logId)}/details`);
  return response.data;
};

export const refreshDocument = async (logId) => {
  const response = await docLogApi.post(`/embedding/docs/${encodeURIComponent(logId)}/refresh`);
  return response.data;
};

export const updateDocumentMetadata = async (logId, payload) => {
  const response = await docLogApi.patch(
    `/embedding/docs/${encodeURIComponent(logId)}/metadata`,
    payload
  );
  return response.data;
};

export const searchKnowledgeBase = async (payload) => {
  const response = await docLogApi.post('/embedding/search', payload);
  return response.data;
};

export const getEvents = async ({
  page = 1,
  page_size = 20,
  log_id = '',
  level = '',
  event_type = '',
  days = 30
} = {}) => {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(page_size),
    days: String(days)
  });
  if (log_id) params.append('log_id', log_id);
  if (level) params.append('level', level);
  if (event_type) params.append('event_type', event_type);
  const response = await docLogApi.get(`/embedding/events?${params.toString()}`);
  return response.data;
};

export default docLogApi;
