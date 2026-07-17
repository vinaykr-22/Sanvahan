import React from 'react';
import { useApp } from '../contexts/AppContext';
import { Capacitor } from '@capacitor/core';
import LandingScreen from './LandingScreen';
import AuthView from './AuthView';
import CompanyDashboard from './CompanyDashboard';
import TransportDashboard from './TransportDashboard';
import DriverDashboard from './DriverDashboard';
import { Battery, Wifi, Signal } from 'lucide-react';

export default function EmulatorFrame() {
  const { emulatorScreen, emulatorRole } = useApp();

  const renderEmulatorContent = () => {
    switch (emulatorScreen) {
      case 'landing':
        return <LandingScreen />;
      case 'auth':
      case 'register':
      case 'kyc_wizard':
        return <AuthView />;
      case 'dashboard':
      case 'wallet':
      case 'post_shipment':
      case 'load_market':
      case 'driver_assign':
      case 'pod_upload':
      case 'active_trip':
        if (emulatorRole === 'company') return <CompanyDashboard />;
        if (emulatorRole === 'transport') return <TransportDashboard />;
        if (emulatorRole === 'driver') return <DriverDashboard />;
        return (
          <div className="emulator-admin-fallback" style={{ padding: '40px 24px', textAlign: 'center', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: 'var(--bg-dark-inner)' }}>
            <h4 style={{ fontSize: '13px', fontWeight: '700', marginBottom: '8px', color: 'var(--primary)' }}>Console Telemetry Only</h4>
            <p style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>Admin telemetry workspace is displayed on the desktop command console. Select Company, Transport, or Driver role to interact with the phone emulator.</p>
          </div>
        );
      default:
        return <LandingScreen />;
    }
  };

  if (Capacitor.isNativePlatform()) {
    return (
      <div className="native-screen-viewport" style={{ width: '100%', height: '100%', overflow: 'hidden' }}>
        {renderEmulatorContent()}
      </div>
    );
  }

  return (
    <div className="phone-emulator-wrapper">
      <div className="phone-outer-frame">
        <div className="phone-inner-bezel">
          <div className="phone-notch">
            <div className="speaker-grill"></div>
            <div className="front-camera"></div>
          </div>
          
          {/* Status bar */}
          <div className="phone-status-bar">
            <span className="status-time">09:41</span>
            <div className="status-icons">
              <Signal size={12} />
              <Wifi size={12} />
              <Battery size={14} />
            </div>
          </div>

          {/* Screen Content Container */}
          <div className="phone-screen-viewport">
            {renderEmulatorContent()}
          </div>

          {/* Home Indicator */}
          <div className="phone-home-indicator-bar">
            <div className="indicator"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
