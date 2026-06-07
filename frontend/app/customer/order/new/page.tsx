'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ordersApi } from '@/lib/api';
import Navbar from '@/components/Navbar';
import dynamic from 'next/dynamic';
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });
import toast from 'react-hot-toast';

export default function NewOrderPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [fetching, setFetching] = useState(false);
  const [form, setForm] = useState({
    pickupAddress: '',
    deliveryAddress: '',
    pickupLat: '',
    pickupLng: '',
    deliveryLat: '',
    deliveryLng: '',
    description: '',
    totalAmount: '250',
  });

  useEffect(() => {
    if (!loading && (!user || user.role !== 'CUSTOMER')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  // Demo locations helper to fill details quickly
  const fillDemoLocation = (type: 'BLR' | 'MUM' | 'DEL') => {
    const demos = {
      BLR: {
        pickupAddress: 'Indiranagar Metro Station, Bengaluru',
        pickupLat: '12.9783',
        pickupLng: '77.6408',
        deliveryAddress: 'Koromangala Club, Bengaluru',
        deliveryLat: '12.9348',
        deliveryLng: '77.6189',
      },
      MUM: {
        pickupAddress: 'Gateway of India, Mumbai',
        pickupLat: '18.9220',
        pickupLng: '72.8347',
        deliveryAddress: 'Taj Mahal Palace, Mumbai',
        deliveryLat: '18.9218',
        deliveryLng: '72.8333',
      },
      DEL: {
        pickupAddress: 'Connaught Place, New Delhi',
        pickupLat: '28.6304',
        pickupLng: '77.2177',
        deliveryAddress: 'India Gate, New Delhi',
        deliveryLat: '28.6129',
        deliveryLng: '77.2295',
      },
    };
    const selected = demos[type];
    setForm((prev) => ({
      ...prev,
      ...selected,
    }));
    toast.success(`Demo locations populated: ${type}`);
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.pickupAddress || !form.deliveryAddress || !form.pickupLat || !form.pickupLng || !form.deliveryLat || !form.deliveryLng) {
      toast.error('Please fill all coordinates and addresses');
      return;
    }
    setFetching(true);
    try {
      const { data } = await ordersApi.create({
        pickupAddress: form.pickupAddress,
        deliveryAddress: form.deliveryAddress,
        pickupLat: parseFloat(form.pickupLat),
        pickupLng: parseFloat(form.pickupLng),
        deliveryLat: parseFloat(form.deliveryLat),
        deliveryLng: parseFloat(form.deliveryLng),
        description: form.description,
        totalAmount: parseFloat(form.totalAmount),
      });
      toast.success('Order placed successfully!');
      router.push(`/customer/order/${data.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to place order');
    } finally {
      setFetching(false);
    }
  }

  // Markers for the Map preview
  const markers = [];
  if (form.pickupLat && form.pickupLng) {
    markers.push({
      lat: parseFloat(form.pickupLat),
      lng: parseFloat(form.pickupLng),
      label: 'Pickup',
      type: 'pickup' as const,
    });
  }
  if (form.deliveryLat && form.deliveryLng) {
    markers.push({
      lat: parseFloat(form.deliveryLat),
      lng: parseFloat(form.deliveryLng),
      label: 'Delivery',
      type: 'delivery' as const,
    });
  }

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Place New Order</h1>
            <p className="page-subtitle">Send a delivery package securely</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' }}>
          <form onSubmit={handleSubmit} className="card" style={{ padding: '24px' }}>
            <div style={{ marginBottom: '20px', display: 'flex', gap: '8px' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemoLocation('BLR')}>Populate Bangalore Demo</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemoLocation('MUM')}>Populate Mumbai Demo</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => fillDemoLocation('DEL')}>Populate Delhi Demo</button>
            </div>

            <div className="form-group">
              <label className="form-label">Pickup Address</label>
              <input
                id="order-pickup-address"
                className="input"
                placeholder="Where to pick up from?"
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Pickup Latitude</label>
                <input
                  id="order-pickup-lat"
                  className="input"
                  placeholder="e.g. 12.9783"
                  value={form.pickupLat}
                  onChange={(e) => setForm({ ...form, pickupLat: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Pickup Longitude</label>
                <input
                  id="order-pickup-lng"
                  className="input"
                  placeholder="e.g. 77.6408"
                  value={form.pickupLng}
                  onChange={(e) => setForm({ ...form, pickupLng: e.target.value })}
                  required
                />
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div className="form-group">
              <label className="form-label">Delivery Address</label>
              <input
                id="order-delivery-address"
                className="input"
                placeholder="Where to deliver to?"
                value={form.deliveryAddress}
                onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Delivery Latitude</label>
                <input
                  id="order-delivery-lat"
                  className="input"
                  placeholder="e.g. 12.9348"
                  value={form.deliveryLat}
                  onChange={(e) => setForm({ ...form, deliveryLat: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Delivery Longitude</label>
                <input
                  id="order-delivery-lng"
                  className="input"
                  placeholder="e.g. 77.6189"
                  value={form.deliveryLng}
                  onChange={(e) => setForm({ ...form, deliveryLng: e.target.value })}
                  required
                />
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '20px 0' }} />

            <div className="form-group">
              <label className="form-label">Delivery Description / Notes</label>
              <textarea
                id="order-description"
                className="input"
                style={{ minHeight: '80px', resize: 'vertical' }}
                placeholder="E.g. Handover to security, call when reached"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Total Amount (₹)</label>
              <input
                id="order-amount"
                className="input"
                type="number"
                value={form.totalAmount}
                onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                required
              />
            </div>

            <button id="order-submit" type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '10px' }} disabled={fetching}>
              {fetching ? <span className="spinner" style={{ width: 18, height: 18 }} /> : 'Place Delivery Order'}
            </button>
          </form>

          <div style={{ position: 'sticky', top: '88px' }}>
            <div style={{ marginBottom: '10px', fontSize: '14px', color: 'var(--text-secondary)' }}>Route Preview Map</div>
            <MapView markers={markers} zoom={12} height="500px" showRoute={true} />
          </div>
        </div>
      </main>
    </div>
  );
}
