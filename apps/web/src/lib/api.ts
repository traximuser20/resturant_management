import axios from 'axios';

const api = axios.create({
  // In production the API base URL comes from the Vercel env var `VITE_API_URL`
  // (e.g. https://<api-host>/api). Locally it points at the NestJS dev server.
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global 401 handling: expired/invalid session → clean logout
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err?.response?.status;
    const url: string = err?.config?.url || '';
    if (status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem('accessToken');
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;
