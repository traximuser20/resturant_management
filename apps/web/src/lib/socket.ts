import { io } from 'socket.io-client';

// In production the API is reached same-origin through the `/api/*` rewrite
// (Vercel service routing); locally it points at the NestJS dev server.
const apiUrl: string = import.meta.env.VITE_API_URL || '/api';
const socketOrigin: string = /^https?:\/\//.test(apiUrl) ? apiUrl.replace(/\/api\/?$/, '') : window.location.origin;

export const socket = io(`${socketOrigin}/orders`, { transports: ['websocket'] });
