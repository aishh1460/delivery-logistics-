'use client';

import { format } from 'date-fns';

type OrderStatus = 'PENDING' | 'ACCEPTED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';

interface HistoryItem {
  id: string;
  status: OrderStatus;
  note?: string;
  changedAt: string;
}

interface Props {
  history: HistoryItem[];
  currentStatus: OrderStatus;
}

const statusConfig: Record<OrderStatus, { label: string; icon: string; color: string }> = {
  PENDING:    { label: 'Order Placed',   icon: '📋', color: 'var(--warning)' },
  ACCEPTED:   { label: 'Driver Assigned', icon: '🚗', color: 'var(--accent)' },
  PICKED_UP:  { label: 'Picked Up',      icon: '📦', color: 'var(--purple)' },
  IN_TRANSIT: { label: 'On the Way',     icon: '🛵', color: '#06b6d4' },
  DELIVERED:  { label: 'Delivered',      icon: '✅', color: 'var(--success)' },
  CANCELLED:  { label: 'Cancelled',      icon: '❌', color: 'var(--danger)' },
};

export default function OrderStatusTimeline({ history, currentStatus }: Props) {
  return (
    <div className="timeline">
      {history.map((item, idx) => {
        const cfg = statusConfig[item.status];
        const isLast = idx === history.length - 1;
        const isDone = item.status === 'DELIVERED';
        const isCancelled = item.status === 'CANCELLED';

        return (
          <div key={item.id} className="timeline-item">
            <div className="timeline-line">
              <div
                className={`timeline-dot ${isLast ? (isCancelled ? 'cancelled' : isDone ? 'done' : 'active') : 'done'}`}
                style={isLast && !isDone && !isCancelled ? { background: cfg.color, borderColor: cfg.color, boxShadow: `0 0 12px ${cfg.color}66` } : {}}
              />
              {idx < history.length - 1 && <div className="timeline-connector" />}
            </div>
            <div className="timeline-content">
              <div className="timeline-title">
                <span style={{ marginRight: 6 }}>{cfg.icon}</span>
                {cfg.label}
              </div>
              <div className="timeline-time">
                {format(new Date(item.changedAt), 'MMM d, h:mm a')}
              </div>
              {item.note && <div className="timeline-note">{item.note}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
