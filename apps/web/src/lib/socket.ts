import { io } from 'socket.io-client';

// In production the API base URL comes from the Vercel env var `VITE_API_URL`
// (e.g. https://<api-host>/api). Locally it points at the NestJS dev server.
const apiUrl: string = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const socketOrigin: string = /^https?:\/\//.test(apiUrl)
  ? apiUrl.replace(/\/api\/?$/, '')
  : window.location.origin;

export const socket = io(`${socketOrigin}/orders`, { transports: ['websocket'] });
