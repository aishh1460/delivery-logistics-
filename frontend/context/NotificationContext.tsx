'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { notificationsApi } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

interface Notification {
  id: string;
  type: string;
  message: string;
  orderId?: string;
  read: boolean;
  createdAt: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  refresh: () => void;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await notificationsApi.mine();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch { /* ignore */ }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !user) return;
    refresh();

    // Poll for new notifications every 30s (lightweight fallback)
    const interval = setInterval(refresh, 30000);

    // Real-time via Socket.io — listen for STATUS_UPDATE events
    const socket = getSocket();
    socket.on('ORDER_STATUS_UPDATE', (data: { status: string }) => {
      const msg = {
        ACCEPTED: '🚗 A driver accepted your order!',
        PICKED_UP: '📦 Your order has been picked up!',
        IN_TRANSIT: '🛵 Your order is on the way!',
        DELIVERED: '🎉 Your order was delivered!',
        CANCELLED: '❌ Your order was cancelled.',
      }[data.status];
      if (msg) {
        toast(msg);
        refresh();
      }
    });

    socket.on('NEW_ASSIGNMENT', () => {
      toast('📋 You have a new delivery assignment!');
      refresh();
    });

    return () => {
      clearInterval(interval);
      socket.off('ORDER_STATUS_UPDATE');
      socket.off('NEW_ASSIGNMENT');
    };
  }, [isAuthenticated, user, refresh]);

  async function markRead(id: string) {
    await notificationsApi.markRead(id);
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function markAllRead() {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount, markRead, markAllRead, refresh }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be inside NotificationProvider');
  return ctx;
}
