'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function RootPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace('/login'); return; }
    if (user.role === 'ADMIN')    router.replace('/admin/dashboard');
    else if (user.role === 'DRIVER') router.replace('/driver/dashboard');
    else router.replace('/customer/orders');
  }, [user, loading, router]);

  return (
    <div className="full-page-loader">
      <div className="spinner" style={{ width: 36, height: 36 }} />
      <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading DeliverOS…</p>
    </div>
  );
}
