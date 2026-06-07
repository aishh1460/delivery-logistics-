'use client';

import { useState, useEffect } from 'react';
import { adminApi, driversApi, ordersApi } from '@/lib/api';
import toast from 'react-hot-toast';

interface Driver { id: string; name: string; phone?: string; ordersAsDriver: any[]; }
interface Props { orderId: string; currentDriverId?: string; onClose: () => void; onAssigned: () => void; }

export default function DriverAssignModal({ orderId, currentDriverId, onClose, onAssigned }: Props) {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selected, setSelected] = useState(currentDriverId || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    adminApi.drivers().then(({ data }) => setDrivers(data));
  }, []);

  async function handleAssign() {
    if (!selected) return toast.error('Select a driver');
    setLoading(true);
    try {
      await ordersApi.assign(orderId, selected);
      toast.success('Driver assigned!');
      onAssigned();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Assignment failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-header">
          <h3 style={{ fontSize: 17, fontWeight: 700 }}>Assign Driver</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 20, lineHeight: 1, cursor: 'pointer' }}>×</button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
            Order <code style={{ color: 'var(--accent)' }}>#{orderId.slice(-6).toUpperCase()}</code>
          </p>
          {drivers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)' }}>
              <div className="spinner" style={{ margin: '0 auto' }} />
              <p style={{ marginTop: 12, fontSize: 13 }}>Loading drivers…</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
              {drivers.map((d) => {
                const isActive = d.ordersAsDriver?.length > 0;
                return (
                  <label
                    key={d.id}
                    id={`driver-opt-${d.id}`}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 14px', borderRadius: 'var(--radius-md)',
                      border: `1px solid ${selected === d.id ? 'var(--accent)' : 'var(--border)'}`,
                      background: selected === d.id ? 'var(--accent-light)' : 'var(--bg-input)',
                      cursor: 'pointer', transition: 'all 0.15s',
                    }}
                  >
                    <input type="radio" name="driver" value={d.id} checked={selected === d.id}
                      onChange={() => setSelected(d.id)} style={{ accentColor: 'var(--accent)' }} />
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🚗</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{d.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{d.phone || 'No phone'}</div>
                    </div>
                    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 'var(--radius-full)', background: isActive ? 'var(--warning-light)' : 'var(--success-light)', color: isActive ? 'var(--warning)' : 'var(--success)', fontWeight: 600 }}>
                      {isActive ? 'Busy' : 'Available'}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button id="assign-cancel" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button id="assign-confirm" className="btn btn-primary" onClick={handleAssign} disabled={loading || !selected}>
            {loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : 'Assign Driver'}
          </button>
        </div>
      </div>
    </div>
  );
}
