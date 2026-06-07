'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api';
import { joinAdminRoom, getSocket } from '@/lib/socket';
import Navbar from '@/components/Navbar';
import dynamic from 'next/dynamic';
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });
import toast from 'react-hot-toast';

interface Driver {
  id: string;
  name: string;
  phone?: string;
  driverLocation?: {
    lat: number;
    lng: number;
  } | null;
  ordersAsDriver: { id: string; status: string }[];
}

export default function FleetMapPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;

    // Load initial driver details
    adminApi.drivers()
      .then(({ data }) => setDrivers(data))
      .catch(() => toast.error('Failed to load fleet details'))
      .finally(() => setFetching(false));

    // Connect socket to admin room for location stream
    joinAdminRoom();

    const socket = getSocket();
    socket.on('DRIVER_LOCATION_UPDATE', (loc: { driverId: string; lat: number; lng: number }) => {
      setDrivers((prev) =>
        prev.map((d) => {
          if (d.id !== loc.driverId) return d;
          return {
            ...d,
            driverLocation: { lat: loc.lat, lng: loc.lng },
          };
        })
      );
    });

    return () => {
      socket.off('DRIVER_LOCATION_UPDATE');
    };
  }, [user]);

  if (fetching) {
    return (
      <div className="full-page-loader">
        <div className="spinner" style={{ width: 36, height: 36 }} />
        <p style={{ color: 'var(--text-muted)' }}>Initializing fleet maps...</p>
      </div>
    );
  }

  // Populate active driver markers
  const markers = drivers
    .filter((d) => d.driverLocation != null)
    .map((d) => {
      const activeOrder = d.ordersAsDriver?.find((o) => ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status));
      return {
        lat: d.driverLocation!.lat,
        lng: d.driverLocation!.lng,
        label: `${d.name} ${activeOrder ? `(Active: #${activeOrder.id.slice(-4).toUpperCase()})` : '(Available)'}`,
        type: 'driver' as const,
      };
    });

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Fleet Live Tracking</h1>
            <p className="page-subtitle">Track all active delivery drivers in real-time</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          <div className="card" style={{ padding: '20px' }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Fleet Directory</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: '520px', overflowY: 'auto' }}>
              {drivers.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No drivers registered.</p>
              ) : (
                drivers.map((d) => {
                  const isOnline = d.driverLocation != null;
                  const activeOrder = d.ordersAsDriver?.find((o) => ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'].includes(o.status));

                  return (
                    <div
                      key={d.id}
                      style={{
                        padding: '12px', borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-input)', border: '1px solid var(--border)',
                        display: 'flex', flexDirection: 'column', gap: 6,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{d.name}</span>
                        <span style={{
                          fontSize: 9, padding: '2px 6px', borderRadius: 'var(--radius-full)',
                          background: isOnline ? 'var(--success-light)' : 'var(--danger-light)',
                          color: isOnline ? 'var(--success)' : 'var(--danger)', fontWeight: 700,
                        }}>
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.phone || 'No Phone'}</div>
                      {activeOrder && (
                        <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>
                          🛵 Delivering #{activeOrder.id.slice(-6).toUpperCase()} ({activeOrder.status})
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <MapView markers={markers} height="600px" />
          </div>
        </div>
      </main>
    </div>
  );
}
