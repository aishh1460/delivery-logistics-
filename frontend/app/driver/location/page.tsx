'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { driversApi } from '@/lib/api';
import Navbar from '@/components/Navbar';
import dynamic from 'next/dynamic';
const MapView = dynamic(() => import('@/components/MapView'), { ssr: false });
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
}

export default function DriverLocationBroadcaster() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [simulatorInterval, setSimulatorInterval] = useState<NodeJS.Timeout | null>(null);
  const watchIdRef = useRef<number | null>(null);

  // Simulation speed (degrees lat/lng change per tick)
  const SIMULATOR_SPEED = 0.0004;

  useEffect(() => {
    if (!loading && (!user || user.role !== 'DRIVER')) {
      router.replace('/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    driversApi.activeOrders()
      .then(({ data }) => {
        if (data.length > 0) setActiveOrder(data[0]);
      })
      .catch(() => {});
  }, [user]);

  // Clean up watchers on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      if (simulatorInterval) clearInterval(simulatorInterval);
    };
  }, [simulatorInterval]);

  // Push Location API Helper
  const sendLocationUpdate = (latitude: number, longitude: number) => {
    driversApi.postLocation({
      lat: latitude,
      lng: longitude,
      orderId: activeOrder?.id || undefined,
    }).catch(() => {});
  };

  // 1. Real GPS Broadcaster
  const startRealGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser');
      return;
    }
    setIsLive(true);
    toast.success('Live GPS Streaming Started');

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setPos({ lat: latitude, lng: longitude });
        sendLocationUpdate(latitude, longitude);
      },
      (err) => {
        toast.error(`GPS Error: ${err.message}`);
        setIsLive(false);
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 5000 }
    );
  };

  const stopRealGPS = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsLive(false);
    toast.error('GPS Streaming Stopped');
  };

  // 2. Simulated route movement simulator
  const startSimulation = () => {
    if (!activeOrder) {
      toast.error('No active order to simulate route for!');
      return;
    }
    setIsLive(true);
    toast.success('Simulated delivery movement started');

    // Start at pickup
    let currentLat = activeOrder.pickupLat;
    let currentLng = activeOrder.pickupLng;
    setPos({ lat: currentLat, lng: currentLng });
    sendLocationUpdate(currentLat, currentLng);

    const destLat = activeOrder.deliveryLat;
    const destLng = activeOrder.deliveryLng;

    const interval = setInterval(() => {
      const dLat = destLat - currentLat;
      const dLng = destLng - currentLng;
      const distance = Math.sqrt(dLat * dLat + dLng * dLng);

      if (distance < SIMULATOR_SPEED) {
        // Reached destination
        currentLat = destLat;
        currentLng = destLng;
        setPos({ lat: currentLat, lng: currentLng });
        sendLocationUpdate(currentLat, currentLng);
        clearInterval(interval);
        setSimulatorInterval(null);
        setIsLive(false);
        toast.success('Simulation completed: Reached delivery destination!');
      } else {
        // Step towards destination
        currentLat += (dLat / distance) * SIMULATOR_SPEED;
        currentLng += (dLng / distance) * SIMULATOR_SPEED;
        setPos({ lat: currentLat, lng: currentLng });
        sendLocationUpdate(currentLat, currentLng);
      }
    }, 2000);

    setSimulatorInterval(interval);
  };

  const stopSimulation = () => {
    if (simulatorInterval) {
      clearInterval(simulatorInterval);
      setSimulatorInterval(null);
    }
    setIsLive(false);
    toast.error('Simulation stopped');
  };

  const markers: any[] = [];
  if (activeOrder) {
    markers.push(
      { lat: activeOrder.pickupLat, lng: activeOrder.pickupLng, label: 'Pickup', type: 'pickup' },
      { lat: activeOrder.deliveryLat, lng: activeOrder.deliveryLng, label: 'Delivery', type: 'delivery' }
    );
  }
  if (pos) {
    markers.push({ lat: pos.lat, lng: pos.lng, label: `${user?.name} (You)`, type: 'driver' });
  }

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">GPS Location Broadcaster</h1>
            <p className="page-subtitle">Broadcast your live location coordinates to customer & admin</p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>STATUS</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                <span className={isLive ? 'pulse-dot' : ''} style={{ background: isLive ? 'var(--success)' : 'var(--danger)' }} />
                {isLive ? 'LIVE BROADCASTING' : 'OFFLINE'}
              </div>
            </div>

            {pos && (
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>CURRENT COORDS</div>
                <div style={{ fontSize: 14, fontFamily: 'monospace', marginTop: 4 }}>
                  Lat: {pos.lat.toFixed(5)} <br />
                  Lng: {pos.lng.toFixed(5)}
                </div>
              </div>
            )}

            {activeOrder ? (
              <div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>ACTIVE ORDER</div>
                <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--accent)', marginTop: 4 }}>
                  #{activeOrder.id.slice(-8).toUpperCase()}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  Moving from Pickup → Delivery location
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                No active delivery order to broadcast for.
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: 12 }}>
              {!isLive ? (
                <>
                  <button id="start-real-gps" className="btn btn-primary" onClick={startRealGPS}>
                    📡 Start Live GPS Watch
                  </button>
                  <button id="start-sim-gps" className="btn btn-secondary" onClick={startSimulation} disabled={!activeOrder}>
                    🤖 Run Delivery Simulator
                  </button>
                </>
              ) : (
                <button
                  id="stop-gps"
                  className="btn btn-danger"
                  onClick={watchIdRef.current ? stopRealGPS : stopSimulation}
                >
                  🛑 Stop Broadcasting
                </button>
              )}
            </div>
          </div>

          <div>
            <MapView markers={markers} height="560px" showRoute={true} />
          </div>
        </div>
      </main>
    </div>
  );
}
