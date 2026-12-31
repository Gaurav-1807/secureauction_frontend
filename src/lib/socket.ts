'use client';
import { io, type Socket } from 'socket.io-client';
import { api } from './api-client';

const ORIGIN =
  process.env.NEXT_PUBLIC_SOCKET_URL ??
  (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1').replace('/api/v1', '');

let socket: Socket | null = null;

export async function getSocket(): Promise<Socket | null> {
  if (socket?.connected) return socket;
  try {
    const { data } = await api.post<{ ticket: string }>('/realtime/ticket');
    socket = io(ORIGIN, { path: '/socket.io', auth: { ticket: data.ticket }, transports: ['websocket'] });
    return socket;
  } catch {
    // anonymous connection for public rooms
    socket = io(ORIGIN, { path: '/socket.io', transports: ['websocket'] });
    return socket;
  }
}
export function disconnectSocket() { socket?.disconnect(); socket = null; }
