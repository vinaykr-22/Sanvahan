import React, { useState } from 'react';
import { ExternalLink, Navigation, Battery, Wifi, WifiOff } from 'lucide-react';

export default function GoogleMapsNav({ 
  activeTrip, 
  isNavigatingToPickup, 
  progress, 
  speed, 
  battery, 
  signal 
}) {
  const [mapType, setMapType] = useState('roadmap'); // roadmap, satellite

  // Resolve origin and destination
  const getRouteDetails = () => {
    if (!activeTrip) {
      return {
        origin: 'Ahmedabad, Gujarat',
        destination: 'Mumbai, Maharashtra',
        title: 'Directions Overview'
      };
    }

    if (isNavigatingToPickup) {
      return {
        origin: 'Ahmedabad, Gujarat',
        destination: `${activeTrip.pickupAddress || activeTrip.pickupDistrict}, ${activeTrip.pickupState}`,
        title: 'Route to Loading Site (Pickup)'
      };
    } else {
      return {
        origin: `${activeTrip.pickupAddress || activeTrip.pickupDistrict}, ${activeTrip.pickupState}`,
        destination: `${activeTrip.dropAddress || activeTrip.dropDistrict}, ${activeTrip.dropState}`,
        title: 'Main Transit Route'
      };
    }
  };

  const { origin, destination, title } = getRouteDetails();

  // Create Google Maps embed URL
  const embedUrl = `https://maps.google.com/maps?saddr=${encodeURIComponent(origin)}&daddr=${encodeURIComponent(destination)}&t=${mapType === 'satellite' ? 'k' : 'm'}&z=10&output=embed`;

  // Create Google Maps direct navigation link
  const navUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;

  const signalColor = signal === 'excellent' ? '#22c55e' : signal === 'good' ? '#3b82f6' : '#f59e0b';
  const batteryColor = battery < 20 ? '#ef4444' : battery < 50 ? '#f59e0b' : '#22c55e';
  const completedPercent = Math.round((progress || 0) * 100);

  return (
    <div className="live-telemetry-map-container" style={{ background: '#0b0f19', borderRadius: '20px', padding: '12px' }}>
      
      {/* Google Maps Header */}
      <div className="map-header-mini" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="telemetry-ping animate-pulse" style={{ color: '#ef4444' }}>●</span>
          <span style={{ fontSize: '9px', fontFamily: 'var(--font-mono)', color: '#3b82f6', fontWeight: '700', letterSpacing: '0.5px' }}>
            GOOGLE MAPS NAVIGATION
          </span>
          {progress > 0 && progress < 1 && (
            <span style={{ fontSize: '8px', background: 'rgba(34,197,94,0.15)', color: '#22c55e', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)', fontWeight: '600' }}>
              {completedPercent}% EN-ROUTE
            </span>
          )}
        </div>
        
        {/* Map options toggle */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => setMapType(mapType === 'roadmap' ? 'satellite' : 'roadmap')}
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '6px',
              padding: '3px 8px',
              cursor: 'pointer',
              color: '#94a3b8',
              fontSize: '8px',
              fontWeight: '700',
              textTransform: 'uppercase'
            }}
          >
            {mapType === 'roadmap' ? 'Satellite' : 'Map View'}
          </button>
        </div>
      </div>

      {/* Embed Iframe Container */}
      <div style={{ height: '280px', width: '100%', borderRadius: '14px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', position: 'relative', background: '#111827' }}>
        <iframe
          title="Google Maps Navigation"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          src={embedUrl}
        />
        
        {/* Next Landmark Banner overlay */}
        <div style={{
          position: 'absolute',
          top: '10px',
          left: '10px',
          right: '10px',
          background: 'rgba(15, 23, 42, 0.9)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderRadius: '10px',
          padding: '8px 12px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <span style={{ fontSize: '8px', color: '#3b82f6', textTransform: 'uppercase', fontWeight: '800', letterSpacing: '0.5px' }}>
              {title}
            </span>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#fff', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '180px' }}>
              To: {destination.split(',')[0]}
            </div>
          </div>
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              background: '#2563eb',
              color: '#fff',
              padding: '6px 10px',
              borderRadius: '8px',
              fontSize: '9px',
              fontWeight: '700',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: '0 4px 12px rgba(37,99,235,0.3)'
            }}
          >
            <Navigation size={10} style={{ transform: 'rotate(45deg)' }} /> GO
          </a>
        </div>
      </div>

      {/* Direct link launch banner */}
      <div style={{ marginTop: '10px' }}>
        <a
          href={navUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            background: 'rgba(37, 99, 235, 0.08)',
            border: '1.5px dashed rgba(37, 99, 235, 0.3)',
            borderRadius: '12px',
            color: '#3b82f6',
            padding: '10px',
            fontSize: '11px',
            fontWeight: '700',
            textDecoration: 'none',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(37, 99, 235, 0.15)';
            e.currentTarget.style.borderColor = 'rgba(37, 99, 235, 0.5)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(37, 99, 235, 0.08)';
            e.currentTarget.style.borderColor = 'rgba(37, 99, 235, 0.3)';
          }}
        >
          <ExternalLink size={12} /> Launch Turn-by-Turn GPS inside Google Maps App
        </a>
      </div>

      {/* Live Telemetry Overlay Grid */}
      <div className="map-telemetry-overlay-enhanced" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '12px' }}>
        {/* Speed Card */}
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px' }}>
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Speed</span>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '2px', marginTop: '4px' }}>
            <span style={{ fontSize: '20px', fontWeight: '800', color: '#fff' }}>{speed || 0}</span>
            <span style={{ fontSize: '9px', color: '#64748b' }}>km/h</span>
          </div>
        </div>

        {/* Battery Card */}
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px' }}>
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Telemetry Battery</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
            <Battery size={12} style={{ color: batteryColor }} />
            <span style={{ fontSize: '16px', fontWeight: '800', color: batteryColor }}>{battery || 100}%</span>
          </div>
        </div>

        {/* Signal Card */}
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px' }}>
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>GPS Signal</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
            <Wifi size={12} style={{ color: signalColor }} />
            <span style={{ fontSize: '11px', fontWeight: '700', color: signalColor, textTransform: 'uppercase' }}>{signal || 'good'}</span>
          </div>
        </div>

        {/* Route Progress Card */}
        <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '10px' }}>
          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Journey Status</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
            <span style={{ fontSize: '14px', fontWeight: '800', color: '#fff' }}>{completedPercent}%</span>
            <span style={{ fontSize: '9px', color: '#64748b' }}>Complete</span>
          </div>
        </div>
      </div>

    </div>
  );
}
