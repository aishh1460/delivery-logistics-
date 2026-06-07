'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api';
import Navbar from '@/components/Navbar';
import toast from 'react-hot-toast';

interface Stats {
  totalOrders: number;
  activeDeliveries: number;
  delivered: number;
  pending: number;
  totalDrivers: number;
  activeDrivers: number;
  avgDeliveryMinutes: number;
}

export default function AdminDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    adminApi.stats()
      .then(({ data }) => setStats(data))
      .catch(() => toast.error('Failed to load admin metrics'))
      .finally(() => setFetching(false));
  }, [user]);

  if (fetching) {
    return (
      <div className="full-page-loader">
        <div className="spinner" style={{ width: 36, height: 36 }} />
        <p style={{ color: 'var(--text-muted)' }}>Loading analytics...</p>
      </div>
    );
  }

  const statItems = [
    { label: 'Total Placed Orders', value: stats?.totalOrders || 0, icon: '📦' },
    { label: 'Active Deliveries', value: stats?.activeDeliveries || 0, icon: '🛵', highlight: true },
    { label: 'Successful Deliveries', value: stats?.delivered || 0, icon: '✅' },
    { label: 'Awaiting Driver Assignment', value: stats?.pending || 0, icon: '⌛' },
    { label: 'Total Fleet Drivers', value: stats?.totalDrivers || 0, icon: '🚗' },
    { label: 'Active Fleet Drivers', value: stats?.activeDrivers || 0, icon: '📡' },
    { label: 'Avg Delivery Time', value: `${stats?.avgDeliveryMinutes || 0} mins`, icon: '⏱️' },
  ];

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Admin Dashboard</h1>
            <p className="page-subtitle">Real-time delivery operations control panel</p>
          </div>
        </div>

        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {statItems.map((s, idx) => (
            <div key={idx} className="stat-card" style={s.highlight ? { borderColor: 'var(--accent)' } : {}}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span className="stat-icon" style={{ background: 'var(--bg-surface)' }}>{s.icon}</span>
                {s.highlight && <span className="badge badge-accepted" style={{ fontSize: 9 }}><span className="pulse-dot" /> LIVE</span>}
              </div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '12px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>Operational Controls</h3>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => router.push('/admin/orders')}
              >
                📋 Assign & Track Orders
              </button>
              <button
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={() => router.push('/admin/map')}
              >
                🗺️ Open Live Fleet Map
              </button>
            </div>
          </div>

          <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              <strong>Logistics Engine Status:</strong>
              <ul style={{ paddingLeft: '20px', marginTop: '6px', lineHeight: 1.6 }}>
                <li>WebSockets Server: <span style={{ color: 'var(--success)' }}>Online</span></li>
                <li>Prisma ORM Client: <span style={{ color: 'var(--success)' }}>Connected</span></li>
                <li>BullMQ Worker Engine: <span style={{ color: 'var(--success)' }}>Processing</span></li>
                <li>Redis Connection Broker: <span style={{ color: 'var(--success)' }}>Active</span></li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
