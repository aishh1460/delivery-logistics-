'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';

interface Marker {
  lat: number;
  lng: number;
  label?: string;
  type?: 'pickup' | 'delivery' | 'driver';
  title?: string;
}

interface MapViewProps {
  center?: { lat: number; lng: number };
  zoom?: number;
  markers?: Marker[];
  height?: string;
  showRoute?: boolean;
  onMarkerUpdate?: (driverPos: { lat: number; lng: number }) => void;
}

let mapsLoaded = false;
let loadingPromise: Promise<void> | null = null;

async function loadMaps() {
  if (mapsLoaded) return;
  if (loadingPromise) return loadingPromise;
  const loader = new Loader({
    apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    version: 'weekly',
    libraries: ['places', 'geometry'],
  });
  loadingPromise = (loader as any).load().then(() => { mapsLoaded = true; });
  return loadingPromise;
}

export default function MapView({ center, zoom = 14, markers = [], height = '400px', showRoute = false }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const polylineRef = useRef<google.maps.Polyline | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState('');

  const defaultCenter = center || { lat: 12.9716, lng: 77.5946 }; // Bangalore

  useEffect(() => {
    let destroyed = false;
    loadMaps()
      .then(() => {
        if (destroyed || !mapRef.current) return;
        const map = new google.maps.Map(mapRef.current, {
          center: defaultCenter,
          zoom,
          styles: [
            { elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
            { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
            { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
            { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e2d4a' }] },
            { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#1e3a5f' }] },
            { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1a35' }] },
            { featureType: 'poi', stylers: [{ visibility: 'off' }] },
            { featureType: 'transit', stylers: [{ visibility: 'off' }] },
          ],
          disableDefaultUI: false,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        mapInstanceRef.current = map;
        setMapReady(true);
      })
      .catch(() => {
        if (!destroyed) setError('Map failed to load. Check your API key.');
      });
    return () => { destroyed = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update markers when props change
  useEffect(() => {
    if (!mapReady || !mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach((m) => m.setMap(null));
    markersRef.current = [];

    const bounds = new google.maps.LatLngBounds();

    markers.forEach((m) => {
      const iconMap = {
        pickup:   { path: google.maps.SymbolPath.CIRCLE, fillColor: '#3b82f6', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2, scale: 10 },
        delivery: { path: google.maps.SymbolPath.CIRCLE, fillColor: '#10b981', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2, scale: 10 },
        driver:   { path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW, fillColor: '#f59e0b', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2, scale: 6 },
      };

      const marker = new google.maps.Marker({
        position: { lat: m.lat, lng: m.lng },
        map,
        title: m.title || m.label,
        icon: m.type ? iconMap[m.type] : undefined,
        animation: m.type === 'driver' ? google.maps.Animation.BOUNCE : undefined,
      });

      if (m.label) {
        const infoWindow = new google.maps.InfoWindow({ content: `<div style="color:#111;font-size:13px;font-weight:600">${m.label}</div>` });
        marker.addListener('click', () => infoWindow.open(map, marker));
      }

      markersRef.current.push(marker);
      bounds.extend({ lat: m.lat, lng: m.lng });
    });

    if (markers.length > 1) {
      map.fitBounds(bounds, 80);
    } else if (markers.length === 1) {
      map.panTo({ lat: markers[0].lat, lng: markers[0].lng });
    }

    // Draw route polyline between pickup and delivery
    if (showRoute && markers.length >= 2) {
      const pickup = markers.find((m) => m.type === 'pickup');
      const delivery = markers.find((m) => m.type === 'delivery');
      if (pickup && delivery) {
        const ds = new google.maps.DirectionsService();
        const dr = new google.maps.DirectionsRenderer({
          map,
          suppressMarkers: true,
          polylineOptions: { strokeColor: '#3b82f6', strokeWeight: 4, strokeOpacity: 0.7 },
        });
        ds.route({
          origin: { lat: pickup.lat, lng: pickup.lng },
          destination: { lat: delivery.lat, lng: delivery.lng },
          travelMode: google.maps.TravelMode.DRIVING,
        }, (result, status) => {
          if (status === 'OK' && result) dr.setDirections(result);
        });
      }
    }
  }, [mapReady, markers, showRoute]);

  if (error) {
    return (
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)', flexDirection: 'column', gap: 12 }}>
        <span style={{ fontSize: 32 }}>🗺️</span>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>{error}</p>
      </div>
    );
  }

  return (
    <div className="map-container" style={{ height, position: 'relative' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      {!mapReady && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-surface)', flexDirection: 'column', gap: 12 }}>
          <div className="spinner" />
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading map…</p>
        </div>
      )}
    </div>
  );
}
