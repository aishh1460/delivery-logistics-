'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { adminApi } from '@/lib/api';
import Navbar from '@/components/Navbar';
import DriverAssignModal from '@/components/DriverAssignModal';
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
  customer: { name: string; email: string };
  driver?: { id: string; name: string };
}

const statusBadge: Record<OrderStatus, string> = {
  PENDING: 'badge-pending', ACCEPTED: 'badge-accepted',
  PICKED_UP: 'badge-picked_up', IN_TRANSIT: 'badge-in_transit',
  DELIVERED: 'badge-delivered', CANCELLED: 'badge-cancelled',
};

export default function AdminOrdersPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(true);
  const [assigningOrder, setAssigningOrder] = useState<Order | null>(null);

  const fetchOrders = () => {
    if (!user) return;
    adminApi.orders()
      .then(({ data }) => setOrders(data.orders))
      .catch(() => toast.error('Failed to load orders list'))
      .finally(() => setFetching(false));
  };

  useEffect(() => {
    if (!loading && (!user || user.role !== 'ADMIN')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    fetchOrders();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Orders Management</h1>
            <p className="page-subtitle">Assign drivers and monitor active deliveries</p>
          </div>
        </div>

        {fetching ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '40px 0' }}>
            <div className="spinner" />
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Pickup Address</th>
                  <th>Delivery Address</th>
                  <th>Status</th>
                  <th>Assigned Driver</th>
                  <th>Placed At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <code style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
                        #{o.id.slice(-6).toUpperCase()}
                      </code>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{o.customer.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{o.customer.email}</div>
                    </td>
                    <td><div style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={o.pickupAddress}>{o.pickupAddress}</div></td>
                    <td><div style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={o.deliveryAddress}>{o.deliveryAddress}</div></td>
                    <td>
                      <span className={`badge ${statusBadge[o.status]}`}>
                        {o.status}
                      </span>
                    </td>
                    <td>
                      {o.driver ? (
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{o.driver.name}</div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Unassigned</span>
                      )}
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                      {format(new Date(o.createdAt), 'MMM d, h:mm a')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          id={`assign-btn-${o.id}`}
                          className="btn btn-secondary btn-sm"
                          onClick={() => setAssigningOrder(o)}
                        >
                          {o.driver ? 'Reassign' : 'Assign Driver'}
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '11px', padding: '6px' }}
                          onClick={() => router.push(`/customer/order/${o.id}`)}
                        >
                          👁️ Track
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {assigningOrder && (
        <DriverAssignModal
          orderId={assigningOrder.id}
          currentDriverId={assigningOrder.driver?.id}
          onClose={() => setAssigningOrder(null)}
          onAssigned={fetchOrders}
        />
      )}
    </div>
  );
}
