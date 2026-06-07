'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ordersApi, driversApi } from '@/lib/api';
import { joinOrderRoom, leaveOrderRoom, getSocket } from '@/lib/socket';
import Navbar from '@/components/Navbar';
import dynamic from 'next/dynamic';
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });
import OrderStatusTimeline from '@/components/OrderStatusTimeline';
import toast from 'react-hot-toast';

type OrderStatus = 'PENDING' | 'ACCEPTED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';

interface Order {
  id: string;
  status: OrderStatus;
  pickupAddress: string;
  deliveryAddress: string;
  pickupLat: number;
  pickupLng: number;
  deliveryLat: number;
  deliveryLng: number;
  description?: string;
  totalAmount?: number;
  createdAt: string;
  driverId?: string;
  driver?: { name: string; phone?: string };
  statusHistory: any[];
}

export default function OrderTrackingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const { id: orderId } = useParams() as { id: string };
  const [order, setOrder] = useState<Order | null>(null);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'CUSTOMER')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  // Load Order Details
  useEffect(() => {
    if (!user || !orderId) return;

    ordersApi.getById(orderId)
      .then(({ data }) => {
        setOrder(data);
        if (data.driverId) {
          // Fetch initial driver location
          driversApi.getLocation(data.driverId)
            .then((res) => {
              setDriverLocation({ lat: res.data.lat, lng: res.data.lng });
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        toast.error('Failed to load order details');
        router.push('/');
      })
      .finally(() => setFetching(false));
  }, [user, orderId, router]);

  // WebSocket Live Updates
  useEffect(() => {
    if (!orderId) return;

    joinOrderRoom(orderId);

    const socket = getSocket();

    socket.on('ORDER_STATUS_UPDATE', (data: { status: OrderStatus; statusHistory?: any[] }) => {
      setOrder((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          status: data.status,
          statusHistory: data.statusHistory || prev.statusHistory,
        };
      });
      toast.success(`Order status updated: ${data.status}`);
    });

    socket.on('DRIVER_LOCATION_UPDATE', (loc: { lat: number; lng: number }) => {
      setDriverLocation({ lat: loc.lat, lng: loc.lng });
    });

    return () => {
      leaveOrderRoom(orderId);
      socket.off('ORDER_STATUS_UPDATE');
      socket.off('DRIVER_LOCATION_UPDATE');
    };
  }, [orderId]);

  if (fetching) {
    return (
      <div className="full-page-loader">
        <div className="spinner" style={{ width: 36, height: 36 }} />
        <p style={{ color: 'var(--text-muted)' }}>Fetching order live track...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="full-page-loader">
        <p style={{ color: 'var(--text-muted)' }}>Order not found</p>
      </div>
    );
  }

  const markers: any[] = [
    {
      lat: order.pickupLat,
      lng: order.pickupLng,
      label: 'Pickup',
      type: 'pickup' as const,
    },
    {
      lat: order.deliveryLat,
      lng: order.deliveryLng,
      label: 'Delivery',
      type: 'delivery' as const,
    },
  ];

  if (driverLocation && ['ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'].includes(order.status)) {
    markers.push({
      lat: driverLocation.lat,
      lng: driverLocation.lng,
      label: order.driver?.name || 'Driver',
      type: 'driver' as const,
    });
  }

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Live Tracking</h1>
            <p className="page-subtitle">Order ID: <code style={{ color: 'var(--accent)' }}>#{order.id.toUpperCase()}</code></p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '12px' }}>Order Details</h3>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div><strong>Pickup:</strong> {order.pickupAddress}</div>
                <div><strong>Delivery:</strong> {order.deliveryAddress}</div>
                {order.description && <div><strong>Instructions:</strong> {order.description}</div>}
                {order.totalAmount && <div><strong>Amount Paid:</strong> ₹{order.totalAmount}</div>}
              </div>
            </div>

            {order.driver && (
              <div className="card" style={{ padding: '20px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '12px' }}>Delivery Partner</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #f59e0b, #e11d48)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>🚴</div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '600' }}>{order.driver.name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{order.driver.phone || 'No Phone'}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '16px' }}>Status Timeline</h3>
              <OrderStatusTimeline history={order.statusHistory} currentStatus={order.status} />
            </div>
          </div>

          <div>
            <MapView markers={markers} height="600px" showRoute={true} />
          </div>
        </div>
      </main>
    </div>
  );
}
