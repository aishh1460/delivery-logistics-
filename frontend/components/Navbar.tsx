'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, logout } = useAuth();

  const navLinks: Record<string, { href: string; label: string }[]> = {
    CUSTOMER: [
      { href: '/customer/orders', label: 'My Orders' },
      { href: '/customer/order/new', label: '+ New Order' },
    ],
    DRIVER: [
      { href: '/driver/dashboard', label: 'Dashboard' },
      { href: '/driver/location', label: '📍 Go Live' },
    ],
    ADMIN: [
      { href: '/admin/dashboard', label: 'Dashboard' },
      { href: '/admin/orders', label: 'Orders' },
      { href: '/admin/map', label: 'Fleet Map' },
    ],
  };

  const links = user ? (navLinks[user.role] || []) : [];

  return (
    <nav className="navbar">
      <Link href="/" className="navbar-brand">
        <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="14" cy="14" r="14" fill="url(#ng)" />
          <path d="M8 14h12M16 10l4 4-4 4" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <defs>
            <linearGradient id="ng" x1="0" y1="0" x2="28" y2="28">
              <stop stopColor="#3b82f6" /><stop offset="1" stopColor="#8b5cf6" />
            </linearGradient>
          </defs>
        </svg>
        DeliverOS
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="btn btn-secondary btn-sm" style={{ fontSize: 13 }}>
            {l.label}
          </Link>
        ))}
      </div>

      <div className="navbar-actions">
        {user && (
          <>
            <NotificationBell />
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: '#fff' }}>
                {user.name[0].toUpperCase()}
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>{user.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user.role}</div>
              </div>
            </div>
            <button id="logout-btn" className="btn btn-secondary btn-sm" onClick={logout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}
