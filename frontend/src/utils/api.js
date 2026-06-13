import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log API calls in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`🚀 API Request: ${config.method.toUpperCase()} ${config.url}`, config.data);
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Log responses in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`✅ API Response: ${response.config.method.toUpperCase()} ${response.config.url}`, response.data);
    }
    return response;
  },
  (error) => {
    // Log errors in development
    if (process.env.NODE_ENV === 'development') {
      console.error('❌ API Error:', error.response || error);
    }

    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }

    // Handle network errors
    if (!error.response) {
      console.error('Network error - please check your connection');
    }

    return Promise.reject(error);
  }
);

// Auth endpoints
export const auth = {
  register: (userData) => api.post('/auth/register', userData),
  login: (username, password) => {
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);
    return api.post('/auth/token', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  getMe: () => api.get('/auth/me'),
  verifyToken: () => api.get('/auth/verify-token'),
};

// Generation endpoints
export const generate = {
  create: (data) => api.post('/generate/', data),
  download: async (filename) => {
    const response = await api.get(`/generate/download/${filename}`, {
      responseType: 'blob'
    });
    return response.data;
  },
  getContent: (filename) => api.get(`/generate/content/${filename}`),
  getTypes: () => api.get('/generate/types'),
};

// History endpoints
export const history = {
  getAll: (page = 1, pageSize = 20) => 
    api.get(`/history/?page=${page}&page_size=${pageSize}`),
  getRecent: (limit = 10) => api.get(`/history/recent?limit=${limit}`),
  getOne: (id) => api.get(`/history/${id}`),
  delete: (id) => api.delete(`/history/${id}`),
  addFeedback: (id, feedback) => api.post(`/history/${id}/feedback`, feedback),
  toggleFavorite: (id) => api.post(`/history/${id}/favorite`),
  getFavorites: () => api.get('/history/favorites/all'),
  getStats: (days = 30) => api.get(`/history/stats/summary?days=${days}`),
  getDailyStats: (days = 7) => api.get(`/history/stats/daily?days=${days}`),
  batchDelete: (ids) => api.post('/history/batch-delete', { ids, confirm: true }),
  clearAll: () => api.delete('/history/clear/all'),
  export: (format = 'csv') => api.post(`/history/export?format=${format}`),
  search: (params, page = 1) => api.post(`/history/search?page=${page}`, params),
};

export default api;