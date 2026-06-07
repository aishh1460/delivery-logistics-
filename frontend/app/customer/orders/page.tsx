'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ordersApi } from '@/lib/api';
import Navbar from '@/components/Navbar';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

type OrderStatus = 'PENDING' | 'ACCEPTED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';

interface Order {
  id: string;
  status: OrderStatus;
  pickupAddress: string;
  deliveryAddress: string;
  totalAmount?: number;
  createdAt: string;
  driver?: { name: string; phone?: string };
}

const statusBadge: Record<OrderStatus, string> = {
  PENDING: 'badge-pending', ACCEPTED: 'badge-accepted',
  PICKED_UP: 'badge-picked_up', IN_TRANSIT: 'badge-in_transit',
  DELIVERED: 'badge-delivered', CANCELLED: 'badge-cancelled',
};

const statusLabel: Record<OrderStatus, string> = {
  PENDING: 'Pending', ACCEPTED: 'Accepted',
  PICKED_UP: 'Picked Up', IN_TRANSIT: 'In Transit',
  DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};

export default function CustomerOrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!loading && (!user || user.role !== 'CUSTOMER')) router.replace('/login');
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    ordersApi.myOrders()
      .then(({ data }) => setOrders(data))
      .catch(() => toast.error('Failed to load orders'))
      .finally(() => setFetching(false));
  }, [user]);

  const active = orders.filter((o) => ['PENDING','ACCEPTED','PICKED_UP','IN_TRANSIT'].includes(o.status));
  const past = orders.filter((o) => ['DELIVERED','CANCELLED'].includes(o.status));

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Orders</h1>
            <p className="page-subtitle">Track all your deliveries in real-time</p>
          </div>
          <Link href="/customer/order/new" id="new-order-btn" className="btn btn-primary">
            + Place New Order
          </Link>
        </div>

        {fetching ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div className="spinner" style={{ width: 36, height: 36 }} />
          </div>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>📦</div>
            <h3 style={{ fontSize: 20, color: 'var(--text-primary)', marginBottom: 8 }}>No orders yet</h3>
            <p style={{ fontSize: 14, marginBottom: 24 }}>Place your first delivery order to get started.</p>
            <Link href="/customer/order/new" className="btn btn-primary">Place First Order</Link>
          </div>
        ) : (
          <>
            {active.length > 0 && (
              <>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="pulse-dot" /> Active Orders
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16, marginBottom: 32 }}>
                  {active.map((o) => <OrderCard key={o.id} order={o} />)}
                </div>
              </>
            )}

            {past.length > 0 && (
              <>
                <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 14 }}>Past Orders</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
                  {past.map((o) => <OrderCard key={o.id} order={o} />)}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function OrderCard({ order }: { order: Order }) {
  return (
    <Link href={`/customer/order/${order.id}`} id={`order-card-${order.id}`}>
      <div className="order-card">
        <div className="order-card-header">
          <span className="order-id">#{order.id.slice(-6).toUpperCase()}</span>
          <span className={`badge ${statusBadge[order.status]}`}>
            {['ACCEPTED','IN_TRANSIT'].includes(order.status) && <span className="pulse-dot" />}
            {statusLabel[order.status]}
          </span>
        </div>
        <div className="order-addr">
          <div className="addr-row">
            <div className="addr-dot pickup" />
            <span>{order.pickupAddress}</span>
          </div>
          <div className="addr-row">
            <div className="addr-dot delivery" />
            <span>{order.deliveryAddress}</span>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
          <span>{format(new Date(order.createdAt), 'MMM d, h:mm a')}</span>
          {order.driver && <span>🚗 {order.driver.name}</span>}
          {order.totalAmount && <span style={{ color: 'var(--success)', fontWeight: 600 }}>₹{order.totalAmount}</span>}
        </div>
      </div>
    </Link>
  );
}
