'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { driversApi, ordersApi } from '@/lib/api';
import Navbar from '@/components/Navbar';
import toast from 'react-hot-toast';

interface Order {
  id: string;
  status: string;
  pickupAddress: string;
  deliveryAddress: string;
  pickupLat: number;
  pickupLng: number;
  deliveryLat: number;
  deliveryLng: number;
  description?: string;
  customer: { name: string; phone?: string };
}

export default function DriverDashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'DRIVER')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  const fetchActiveOrders = () => {
    if (!user) return;
    driversApi.activeOrders()
      .then(({ data }) => setActiveOrders(data))
      .catch(() => toast.error('Failed to fetch assigned orders'))
      .finally(() => setFetching(false));
  };

  useEffect(() => {
    fetchActiveOrders();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleStatusChange(orderId: string, nextStatus: string) {
    try {
      await ordersApi.updateStatus(orderId, nextStatus, `Updated status to ${nextStatus} by Driver`);
      toast.success(`Order status updated to ${nextStatus}`);
      fetchActiveOrders();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update order status');
    }
  }

  const currentOrder = activeOrders[0];

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Driver Dashboard</h1>
            <p className="page-subtitle">Manage your active deliveries</p>
          </div>
        </div>

        {fetching ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <div className="spinner" />
          </div>
        ) : !currentOrder ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🛌</div>
            <h3 style={{ fontSize: 18, color: 'var(--text-primary)', marginBottom: 6 }}>All caught up!</h3>
            <p style={{ fontSize: 13 }}>No active orders assigned to you right now.</p>
          </div>
        ) : (
          <div style={{ maxWidth: '640px', margin: '0 auto' }}>
            <div className="card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <span className="order-id" style={{ fontSize: 14 }}>ORDER #{currentOrder.id.slice(-8).toUpperCase()}</span>
                <span className="badge badge-accepted">{currentOrder.status}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: 24 }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <span style={{ fontSize: 18 }}>📍</span>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>PICKUP FROM</div>
                    <div style={{ fontSize: 14, color: 'var(--text-primary)' }}>{currentOrder.pickupAddress}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <span style={{ fontSize: 18 }}>🏁</span>
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>DELIVER TO</div>
                    <div style={{ fontSize: 14, color: 'var(--text-primary)' }}>{currentOrder.deliveryAddress}</div>
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />

                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>CUSTOMER</div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{currentOrder.customer.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{currentOrder.customer.phone || 'No phone'}</div>
                </div>

                {currentOrder.description && (
                  <div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>INSTRUCTIONS</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{currentOrder.description}</div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {currentOrder.status === 'ACCEPTED' && (
                  <button
                    id="status-picked-up"
                    className="btn btn-primary"
                    style={{ width: '100%' }}
                    onClick={() => handleStatusChange(currentOrder.id, 'PICKED_UP')}
                  >
                    📦 Confirm Pickup
                  </button>
                )}

                {currentOrder.status === 'PICKED_UP' && (
                  <button
                    id="status-in-transit"
                    className="btn btn-primary"
                    style={{ width: '100%', background: 'var(--purple)', boxShadow: 'none' }}
                    onClick={() => handleStatusChange(currentOrder.id, 'IN_TRANSIT')}
                  >
                    🛵 Start Transit (Go Live)
                  </button>
                )}

                {currentOrder.status === 'IN_TRANSIT' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button
                      id="status-delivered"
                      className="btn btn-success"
                      style={{ width: '100%' }}
                      onClick={() => handleStatusChange(currentOrder.id, 'DELIVERED')}
                    >
                      ✅ Confirm Delivery
                    </button>
                    <button
                      className="btn btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => router.push('/driver/location')}
                    >
                      📍 Open GPS Location Broadcaster
                    </button>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 4 }}>
                      * The system auto-delivers once you get within 50m of the delivery location!
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
