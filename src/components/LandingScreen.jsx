import React from 'react';
import { useApp } from '../contexts/AppContext';
import { Building2, Truck, User, ShieldCheck } from 'lucide-react';

export default function LandingScreen() {
  const { setEmulatorRole, setEmulatorScreen, triggerToast, setDemoStep } = useApp();

  const handleSelectRole = (role) => {
    setEmulatorRole(role);
    if (role === 'admin') {
      setEmulatorScreen('dashboard');
      triggerToast('Console Active', 'Super Admin security session initialized.', 'success');
      setDemoStep(1);
    } else {
      setEmulatorScreen('auth');
      triggerToast('Authentication Required', 'Please enter your phone number to authorize terminal access.', 'info');
    }
  };

  return (
    <div className="landing-screen fade-in">
      <div className="landing-header" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '24px', width: '100%' }}>
        <img src="/logo_text.png" alt="Sanvahan" style={{ width: '90%', height: 'auto', maxHeight: '54px', objectFit: 'contain' }} />
      </div>

      <div className="hero-section">
        <h2>Move faster,<br />together.</h2>
        <p className="subtitle">Unified operations control center for Indian transport networks & fleet dispatches.</p>
      </div>

      <div className="role-cards-container">
        <div className="role-card" onClick={() => handleSelectRole('company')}>
          <div className="card-icon-wrapper">
            <Building2 className="role-icon" size={20} />
          </div>
          <div className="card-info">
            <h3>Enterprise Company</h3>
          </div>
          <div className="arrow-indicator">➔</div>
        </div>

        <div className="role-card" onClick={() => handleSelectRole('transport')}>
          <div className="card-icon-wrapper">
            <Truck className="role-icon" size={20} />
          </div>
          <div className="card-info">
            <h3>Transport Partner</h3>
          </div>
          <div className="arrow-indicator">➔</div>
        </div>

        <div className="role-card" onClick={() => handleSelectRole('driver')}>
          <div className="card-icon-wrapper">
            <User className="role-icon" size={20} />
          </div>
          <div className="card-info">
            <h3>Lorry Owner / Driver</h3>
          </div>
          <div className="arrow-indicator">➔</div>
        </div>

        <div className="role-card" onClick={() => handleSelectRole('admin')}>
          <div className="card-icon-wrapper">
            <ShieldCheck className="role-icon" size={20} />
          </div>
          <div className="card-info">
            <h3>Super Admin</h3>
          </div>
          <div className="arrow-indicator">➔</div>
        </div>
      </div>

      <div className="landing-footer">
        <button className="primary-btn landing-btn" onClick={() => handleSelectRole('company')}>
          Launch Command Center ➔
        </button>
        <p className="create-account-text">
          New to the network? <span onClick={() => handleSelectRole('company')}>Request access</span>
        </p>
      </div>
    </div>
  );
}
