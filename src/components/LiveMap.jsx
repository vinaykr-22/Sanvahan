import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Sun, Moon, Navigation, Wifi, WifiOff, Battery, Zap, MapPin, TrendingUp, Target } from 'lucide-react';
import { gpsRoute, getRoutePolyline, getTraveledPolyline } from '../data/gpsRoute';

// Truck SVG icon with rotation support
const createTruckIcon = (heading = 0) => {
  const truckSVG = `
    <div class="live-truck-icon-wrapper" style="transform: rotate(${heading}deg); transform-origin: center;">
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <!-- Outer glow ring -->
        <circle cx="18" cy="18" r="17" fill="rgba(37,99,235,0.15)" stroke="rgba(37,99,235,0.4)" stroke-width="1"/>
        <!-- Truck body facing up (north) -->
        <rect x="11" y="8" width="14" height="18" rx="2.5" fill="#1d4ed8"/>
        <!-- Windshield -->
        <rect x="13" y="9" width="10" height="6" rx="1.5" fill="rgba(147,210,255,0.9)"/>
        <!-- Truck cab highlight -->
        <rect x="12" y="14" width="12" height="3" fill="rgba(255,255,255,0.1)"/>
        <!-- Front lights -->
        <circle cx="13" cy="8.5" r="1.5" fill="#fbbf24"/>
        <circle cx="23" cy="8.5" r="1.5" fill="#fbbf24"/>
        <!-- Wheels -->
        <rect x="9" y="14" width="4" height="6" rx="1.5" fill="#0f172a"/>
        <rect x="23" y="14" width="4" height="6" rx="1.5" fill="#0f172a"/>
        <!-- Cargo trailer -->
        <rect x="11" y="20" width="14" height="10" rx="1.5" fill="#1e3a8a"/>
        <!-- Direction arrow at top -->
        <path d="M18 4 L15 8 L18 6.5 L21 8 Z" fill="#60a5fa"/>
      </svg>
    </div>
  `;
  return L.divIcon({
    className: 'live-truck-marker-container',
    html: `
      <div class="truck-outer-pulse">
        <div class="truck-inner-pulse"></div>
        ${truckSVG}
      </div>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 24]
  });
};

// Waypoint icon factory
const createWaypointIcon = (type, active = false) => {
  const colors = {
    origin: { bg: '#22c55e', border: '#15803d', icon: '🏭' },
    destination: { bg: '#f59e0b', border: '#b45309', icon: '🏗️' },
    toll: { bg: '#ef4444', border: '#b91c1c', icon: '🚧' },
    fuel: { bg: '#8b5cf6', border: '#6d28d9', icon: '⛽' },
    waypoint: { bg: '#2563eb', border: '#1e40af', icon: '📍' }
  };
  const c = colors[type] || colors.waypoint;
  return L.divIcon({
    className: 'custom-waypoint-marker',
    html: `
      <div style="
        width: ${active ? '18px' : '12px'};
        height: ${active ? '18px' : '12px'};
        border-radius: 50%;
        background: ${c.bg};
        border: 2.5px solid ${active ? '#fff' : c.border};
        box-shadow: 0 0 ${active ? '12px' : '6px'} ${c.bg}88;
        transition: all 0.3s ease;
      "></div>
    `,
    iconSize: [active ? 18 : 12, active ? 18 : 12],
    iconAnchor: [active ? 9 : 6, active ? 9 : 6]
  });
};

export default function LiveMap({ progress, activeWaypoint, speed, battery, signal }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const traveledPolylineRef = useRef(null);
  const remainingPolylineRef = useRef(null);
  const waypointMarkersRef = useRef([]);
  const tileLayerRef = useRef(null);
  const headingRef = useRef(0);
  const animFrameRef = useRef(null);
  const prevProgressRef = useRef(progress);

  const [mapTheme, setMapTheme] = useState('dark');
  const [currentCoords, setCurrentCoords] = useState({ lat: gpsRoute[0].lat, lng: gpsRoute[0].lng });
  const [currentSpeed, setCurrentSpeed] = useState(speed || 0);
  const [currentBattery, setCurrentBattery] = useState(battery || 100);
  const [currentSignal, setCurrentSignal] = useState(signal || 'good');
  const [currentHeading, setCurrentHeading] = useState(0);
  const [isFollowing, setIsFollowing] = useState(true);
  const [speedHistory, setSpeedHistory] = useState([0, 0, 0, 0, 0, 0, 0, 0]);
  const [nearestWaypoint, setNearestWaypoint] = useState(gpsRoute[0]);

  const routeCoords = getRoutePolyline();

  // Smooth interpolation for truck position
  const getInterpolatedPosition = useCallback((p) => {
    const numSegments = gpsRoute.length - 1;
    const rawP = p * numSegments;
    const idx = Math.min(Math.floor(rawP), numSegments - 1);
    const segP = rawP - idx;

    const start = gpsRoute[idx];
    const end = gpsRoute[idx + 1];
    const lat = start.lat + (end.lat - start.lat) * segP;
    const lng = start.lng + (end.lng - start.lng) * segP;

    // Calculate heading
    const dLon = (end.lng - start.lng) * Math.PI / 180;
    const lat1 = start.lat * Math.PI / 180;
    const lat2 = end.lat * Math.PI / 180;
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    const heading = Math.round(((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360);

    return { lat, lng, heading, segmentIdx: idx };
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current && mapContainerRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false,
        scrollWheelZoom: true,
        doubleClickZoom: true,
      }).setView([21.5, 73.0], 7);

      // Dark tile layer
      tileLayerRef.current = L.tileLayer(
        'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
        { maxZoom: 20, subdomains: 'abcd' }
      ).addTo(mapRef.current);

      // Remaining route polyline (dim blue)
      remainingPolylineRef.current = L.polyline(routeCoords, {
        color: 'rgba(37, 99, 235, 0.25)',
        weight: 4,
        opacity: 0.6,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: '8, 6'
      }).addTo(mapRef.current);

      // Traveled route polyline (bright neon blue)
      traveledPolylineRef.current = L.polyline([routeCoords[0]], {
        color: '#3b82f6',
        weight: 5,
        opacity: 1,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(mapRef.current);

      // Add custom L.polylineDecorator arrows if available, else skip
      // Waypoint markers
      gpsRoute.forEach((wp, idx) => {
        const isOrigin = wp.type === 'origin';
        const isDestination = wp.type === 'destination';
        const icon = createWaypointIcon(wp.type, isOrigin || isDestination);
        
        const marker = L.marker([wp.lat, wp.lng], { icon })
          .addTo(mapRef.current)
          .bindTooltip(
            `<div style="
              background: #0f172a;
              border: 1px solid rgba(37,99,235,0.3);
              border-radius: 8px;
              padding: 8px 12px;
              font-family: 'Inter', sans-serif;
              font-size: 11px;
              color: #f8fafc;
              box-shadow: 0 8px 24px rgba(0,0,0,0.6);
              min-width: 160px;
            ">
              <div style="font-size: 9px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">${wp.type.toUpperCase()}</div>
              <div style="font-weight: 700; font-size: 12px; margin-bottom: 2px;">${wp.name}</div>
              <div style="color: #94a3b8; font-size: 10px;">${wp.city}, ${wp.state}</div>
              <div style="color: #2563eb; font-size: 9px; margin-top: 4px; font-family: monospace;">KM ${wp.distanceFromStart} from origin</div>
            </div>`,
            {
              permanent: false,
              sticky: false,
              direction: idx % 2 === 0 ? 'right' : 'left',
              className: 'leaflet-premium-tooltip'
            }
          );
        
        waypointMarkersRef.current.push(marker);
      });

      // Add custom zoom control
      L.control.zoom({ position: 'bottomright' }).addTo(mapRef.current);

      // Truck marker at start
      const initialPos = getInterpolatedPosition(progress || 0);
      truckMarkerRef.current = L.marker(
        [initialPos.lat, initialPos.lng],
        { icon: createTruckIcon(initialPos.heading), zIndexOffset: 1000 }
      ).addTo(mapRef.current);
    }

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        waypointMarkersRef.current = [];
      }
    };
  }, []);

  // Update truck position, routes, and telemetry on progress change
  useEffect(() => {
    if (!mapRef.current || !truckMarkerRef.current) return;

    const pos = getInterpolatedPosition(progress);
    const { lat, lng, heading, segmentIdx } = pos;

    // Smooth heading interpolation
    headingRef.current = heading;
    setCurrentHeading(heading);
    setCurrentCoords({ lat, lng });

    // Update truck marker icon (with rotation) and position
    truckMarkerRef.current.setIcon(createTruckIcon(heading));
    truckMarkerRef.current.setLatLng([lat, lng]);

    // Update traveled polyline
    const traveledCoords = getTraveledPolyline(progress);
    traveledPolylineRef.current?.setLatLngs(traveledCoords);

    // Follow truck on map
    if (isFollowing && progress > 0 && progress < 1) {
      mapRef.current.panTo([lat, lng], { animate: true, duration: 0.8, easeLinearity: 0.5 });
    }

    // Update nearest upcoming waypoint
    const upcoming = gpsRoute[Math.min(segmentIdx + 1, gpsRoute.length - 1)];
    setNearestWaypoint(upcoming);

    // Highlight current segment waypoints
    waypointMarkersRef.current.forEach((marker, idx) => {
      if (idx === segmentIdx || idx === segmentIdx + 1) {
        marker.setIcon(createWaypointIcon(gpsRoute[idx].type, true));
      } else {
        marker.setIcon(createWaypointIcon(gpsRoute[idx].type, false));
      }
    });

    // Speed history for mini chart
    setSpeedHistory(prev => [...prev.slice(1), speed || 0]);
    setCurrentSpeed(speed || 0);
    setCurrentBattery(battery || 100);
    setCurrentSignal(signal || 'good');

    prevProgressRef.current = progress;
  }, [progress, isFollowing, speed, battery, signal]);

  // Update map theme
  useEffect(() => {
    if (!mapRef.current) return;
    if (tileLayerRef.current) mapRef.current.removeLayer(tileLayerRef.current);
    tileLayerRef.current = L.tileLayer(
      mapTheme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      { maxZoom: 20, subdomains: 'abcd' }
    ).addTo(mapRef.current);
  }, [mapTheme]);

  // Mini speed chart SVG
  const renderSpeedChart = () => {
    const max = Math.max(...speedHistory, 1);
    const w = 80, h = 24;
    const pts = speedHistory.map((s, i) => {
      const x = (i / (speedHistory.length - 1)) * w;
      const y = h - (s / max) * h;
      return `${x},${y}`;
    }).join(' ');

    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <defs>
          <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline
          points={pts}
          fill="none"
          stroke="#3b82f6"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polygon
          points={`0,${h} ${pts} ${w},${h}`}
          fill="url(#speedGrad)"
        />
      </svg>
    );
  };

  const signalColor = currentSignal === 'excellent' ? '#22c55e' : currentSignal === 'good' ? '#3b82f6' : '#f59e0b';
  const batteryColor = currentBattery < 20 ? '#ef4444' : currentBattery < 50 ? '#f59e0b' : '#22c55e';
  const completedPercent = Math.round(progress * 100);
  const totalDist = gpsRoute[gpsRoute.length - 1].distanceFromStart;
  const coveredDist = Math.round(progress * totalDist);
  const remainingDist = totalDist - coveredDist;

  return (
    <div className="live-telemetry-map-container">
      {/* Header */}
      <div className="map-header-mini">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span className="telemetry-ping animate-pulse">●</span>
            <span style={{ fontSize: '9px', fontFamily: 'var(--font-mono)', color: '#3b82f6', fontWeight: '700', letterSpacing: '0.5px' }}>
              LIVE GPS STREAMING
            </span>
          </div>
          {progress > 0 && progress < 1 && (
            <span style={{ fontSize: '8px', background: 'rgba(34,197,94,0.15)', color: '#22c55e', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)', fontWeight: '600' }}>
              {completedPercent}% COMPLETE
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
          <button
            onClick={() => setIsFollowing(!isFollowing)}
            title={isFollowing ? 'Stop following truck' : 'Follow truck'}
            style={{
              background: isFollowing ? 'rgba(37,99,235,0.15)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${isFollowing ? 'rgba(37,99,235,0.4)' : 'rgba(255,255,255,0.1)'}`,
              borderRadius: '6px', padding: '4px 7px', cursor: 'pointer',
              color: isFollowing ? '#3b82f6' : '#64748b', fontSize: '9px', fontWeight: '700'
            }}
          >
            <Navigation size={11} style={{ display: 'inline', marginRight: '3px' }} />
            {isFollowing ? 'LOCK' : 'FREE'}
          </button>
          <button
            onClick={() => setMapTheme(mapTheme === 'dark' ? 'light' : 'dark')}
            title="Toggle Map Theme"
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '6px', padding: '5px', cursor: 'pointer',
              color: '#94a3b8', display: 'flex', alignItems: 'center'
            }}
          >
            {mapTheme === 'dark' ? <Sun size={11} /> : <Moon size={11} />}
          </button>
        </div>
      </div>

      {/* Map Container */}
      <div className="map-leaflet-wrapper" style={{ flex: 1, minHeight: '280px', width: '100%', borderRadius: '10px', overflow: 'hidden', position: 'relative' }}>
        {/* Coordinate HUD overlay */}
        <div style={{
          position: 'absolute', bottom: '10px', left: '10px', zIndex: 1000,
          background: 'rgba(7, 10, 19, 0.85)', backdropFilter: 'blur(8px)',
          border: '1px solid rgba(37,99,235,0.3)', borderRadius: '8px',
          padding: '6px 10px', fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#94a3b8'
        }}>
          <div style={{ color: '#3b82f6', fontWeight: '700', fontSize: '8px', letterSpacing: '1px', marginBottom: '3px' }}>◉ COORDINATES</div>
          <div>LAT: <span style={{ color: '#f8fafc' }}>{currentCoords.lat.toFixed(4)}°N</span></div>
          <div>LNG: <span style={{ color: '#f8fafc' }}>{currentCoords.lng.toFixed(4)}°E</span></div>
          <div>HDG: <span style={{ color: '#f8fafc' }}>{currentHeading}°</span></div>
        </div>

        {/* Next Waypoint HUD */}
        {nearestWaypoint && progress > 0 && progress < 1 && (
          <div style={{
            position: 'absolute', top: '10px', left: '10px', zIndex: 1000,
            background: 'rgba(7, 10, 19, 0.85)', backdropFilter: 'blur(8px)',
            border: '1px solid rgba(245,158,11,0.3)', borderRadius: '8px',
            padding: '6px 10px', maxWidth: '160px'
          }}>
            <div style={{ fontSize: '8px', color: '#f59e0b', fontFamily: 'var(--font-mono)', fontWeight: '700', marginBottom: '3px' }}>▶ NEXT LANDMARK</div>
            <div style={{ fontSize: '10px', fontWeight: '700', color: '#f8fafc' }}>{nearestWaypoint.name}</div>
            <div style={{ fontSize: '9px', color: '#94a3b8' }}>{nearestWaypoint.city}</div>
          </div>
        )}

        <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />
      </div>

      {/* Live Telemetry Overlay Grid */}
      <div className="map-telemetry-overlay-enhanced">
        {/* Speed Gauge */}
        <div className="tel-metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Speed</span>
            {renderSpeedChart()}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
            <span style={{ fontSize: '22px', fontWeight: '800', color: '#f8fafc', fontFamily: 'var(--font-display)', letterSpacing: '-1px', lineHeight: 1 }}>
              {currentSpeed}
            </span>
            <span style={{ fontSize: '9px', color: '#64748b' }}>km/h</span>
          </div>
          <div style={{ marginTop: '6px', height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, (currentSpeed / 100) * 100)}%`, height: '100%', background: currentSpeed > 80 ? '#ef4444' : '#3b82f6', borderRadius: '2px', transition: 'width 0.5s ease' }} />
          </div>
        </div>

        {/* Battery */}
        <div className="tel-metric-card">
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Battery</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
            <Battery size={14} style={{ color: batteryColor }} />
            <span style={{ fontSize: '18px', fontWeight: '800', color: batteryColor, fontFamily: 'var(--font-display)' }}>
              {currentBattery}%
            </span>
          </div>
          <div style={{ marginTop: '6px', height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${currentBattery}%`, height: '100%', background: batteryColor, borderRadius: '2px', transition: 'width 0.5s ease' }} />
          </div>
        </div>

        {/* GPS Signal */}
        <div className="tel-metric-card">
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>GPS Signal</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
            {currentSignal === 'poor' ? <WifiOff size={14} style={{ color: '#f59e0b' }} /> : <Wifi size={14} style={{ color: signalColor }} />}
            <span style={{ fontSize: '13px', fontWeight: '700', color: signalColor, fontFamily: 'var(--font-mono)' }}>
              {currentSignal.toUpperCase()}
            </span>
          </div>
          <div style={{ marginTop: '6px', display: 'flex', gap: '2px' }}>
            {['poor', 'good', 'excellent'].map((level, i) => (
              <div key={i} style={{
                flex: 1, height: '3px', borderRadius: '2px',
                background: (['poor', 'good', 'excellent'].indexOf(currentSignal) >= i) ? signalColor : 'rgba(255,255,255,0.08)',
                transition: 'background 0.3s ease'
              }} />
            ))}
          </div>
        </div>

        {/* Route Progress */}
        <div className="tel-metric-card">
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Route Progress</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px', marginTop: '6px' }}>
            <span style={{ fontSize: '18px', fontWeight: '800', color: '#f8fafc', fontFamily: 'var(--font-display)' }}>{coveredDist}</span>
            <span style={{ fontSize: '9px', color: '#64748b' }}>/ {totalDist} km</span>
          </div>
          <div style={{ marginTop: '6px', height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{ width: `${completedPercent}%`, height: '100%', background: 'linear-gradient(90deg, #2563eb, #22c55e)', borderRadius: '2px', transition: 'width 0.5s ease' }} />
          </div>
        </div>
      </div>

      {/* Route Milestones Strip */}
      <div style={{
        display: 'flex', gap: '4px', overflowX: 'auto', paddingTop: '8px',
        scrollbarWidth: 'none', msOverflowStyle: 'none'
      }}>
        {gpsRoute.map((wp, idx) => {
          const wpProgress = wp.distanceFromStart / totalDist;
          const isPast = progress >= wpProgress;
          const isCurrent = !isPast && progress >= (gpsRoute[idx - 1]?.distanceFromStart || 0) / totalDist;
          return (
            <div key={idx} style={{
              flex: '0 0 auto',
              background: isPast ? 'rgba(37,99,235,0.15)' : isCurrent ? 'rgba(245,158,11,0.1)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${isPast ? 'rgba(37,99,235,0.3)' : isCurrent ? 'rgba(245,158,11,0.3)' : 'rgba(255,255,255,0.05)'}`,
              borderRadius: '6px', padding: '5px 8px', minWidth: '80px'
            }}>
              <div style={{ fontSize: '7px', color: isPast ? '#3b82f6' : isCurrent ? '#f59e0b' : '#334155', fontWeight: '700', textTransform: 'uppercase', marginBottom: '2px' }}>
                KM {wp.distanceFromStart}
              </div>
              <div style={{ fontSize: '9px', fontWeight: '600', color: isPast ? '#94a3b8' : isCurrent ? '#f8fafc' : '#475569', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {wp.city}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
