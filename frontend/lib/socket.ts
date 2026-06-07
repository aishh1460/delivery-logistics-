'use client';

import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    socket.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
    });
  }
  return socket;
}

export function joinOrderRoom(orderId: string) {
  getSocket().emit('JOIN_ORDER_ROOM', orderId);
}

export function leaveOrderRoom(orderId: string) {
  getSocket().emit('LEAVE_ORDER_ROOM', orderId);
}

export function joinAdminRoom() {
  getSocket().emit('JOIN_ADMIN_ROOM');
}

export function joinDriverRoom(driverId: string) {
  getSocket().emit('JOIN_DRIVER_ROOM', driverId);
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
