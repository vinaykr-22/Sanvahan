import React, { useState } from 'react';
import { useApp } from './contexts/AppContext';
import { Capacitor } from '@capacitor/core';
import EmulatorFrame from './components/EmulatorFrame';
import AdminPanel from './components/AdminPanel';
import InspectorPanel from './components/InspectorPanel';
import { adminService } from './services/admin';
import { shipmentService } from './services/shipment';
import { 
  Shield, 
  HelpCircle, 
  RefreshCw, 
  Map, 
  BarChart, 
  Settings, 
  FastForward, 
  Trash2
} from 'lucide-react';

export default function App() {
  const {
    db,
    syncDB,
    activeTab,
    setActiveTab,
    
    // Emulator
    setEmulatorRole,
    emulatorScreen,
    setEmulatorScreen,
    setEmulatorUser,
    
    // Demo Script
    demoStep,
    setDemoStep,
    showDemoScript,
    setShowDemoScript,
    
    // Sim variables
    simActive,
    setSimActive,
    setSimProgress,
    simSpeedMultiplier,
    setSimSpeedMultiplier,
    simulatedShipmentId,
    setSimulatedShipmentId,
    fastForwardTrip,
    toggleGpsTracking,

    // Toasts
    toasts,
    triggerToast,
    resetDatabase
  } = useApp();

  const [zoomLevel, setZoomLevel] = useState(1.2);

  const handleNavClick = (tabName) => {
    setActiveTab(tabName);
    
    if (tabName === 'admin') {
      setEmulatorRole('admin');
      setEmulatorScreen('dashboard');
      setEmulatorUser({ id: 'usr_admin', phone: '9999999999', role: 'admin', name: 'Super Admin' });
    } else if (tabName === 'landing') {
      setEmulatorRole(null);
      setEmulatorScreen('landing');
    }
  };

  // Demo step auto-run executor
  const runDemoStepAutomatic = async () => {
    const openShip = db.shipments.find(s => s.status === 'OPEN') || db.shipments[0];
    const openShipId = openShip ? openShip.id : 'ship_101';

    if (demoStep === 1) {
      triggerToast('Demo Executor', 'Approving KYC credentials for Baldev Singh...', 'info');
      await adminService.approveKYC('drv_baldev', 'driver', true);
      syncDB();
      setDemoStep(2);
      
      setEmulatorRole('company');
      setEmulatorScreen('dashboard');
      setEmulatorUser(db.users.find(u => u.role === 'company'));
      
      triggerToast('KYC Completed', 'Baldev Singh profile is now Active. Company console opened.', 'success');
    }
    else if (demoStep === 2) {
      triggerToast('Demo Executor', 'Posting industrial shipment (Steel Coils) to market...', 'info');
      await shipmentService.postShipment('co_adani', {
        pickupState: 'Gujarat',
        pickupDistrict: 'Ahmedabad',
        pickupAddress: 'Adani Logistics Hub, Khodiyar',
        dropState: 'Maharashtra',
        dropDistrict: 'Mumbai',
        dropAddress: 'JNPT Port, Nhava Sheva',
        goodsCategory: 'Steel Coils',
        goodsValue: '3500000',
        goodsWeight: '18.0',
        truckType: 'Trailer / Flatbed',
        truckSize: '40 Ft',
        bodyType: 'Open Body',
        pickupDate: '2026-07-12',
        pickupTime: '10:00'
      });
      syncDB();
      setDemoStep(3);

      setEmulatorRole('transport');
      setEmulatorScreen('dashboard');
      setEmulatorUser(db.users.find(u => u.role === 'transport'));

      triggerToast('Freight Published', 'Shipment order posted. Open market dashboard.', 'success');
    }
    else if (demoStep === 3) {
      triggerToast('Demo Executor', 'Transport Partner accepting open market load...', 'info');
      await shipmentService.acceptLoad('tp_vrl', openShipId);
      syncDB();
      setDemoStep(4);
      triggerToast('Load Accepted', 'VRL secured load. Assign driver & submit quote.', 'success');
    }
    else if (demoStep === 4) {
      triggerToast('Demo Executor', 'Assigning Rajesh Kumar & quoting contract rate...', 'info');
      await shipmentService.assignDriverAndPrice('tp_vrl', openShipId, 'drv_rajesh', {
        finalPrice: 65000,
        advanceAmount: 25000,
        commission: 650,
        expectedDelivery: '2026-07-12T18:00',
        remarks: 'Direct dispatch via flatbed.'
      });
      syncDB();
      setDemoStep(5);

      setEmulatorRole('driver');
      setEmulatorScreen('dashboard');
      setEmulatorUser(db.users.find(u => u.role === 'driver'));

      triggerToast('Fleet Assigned', 'Quotation forwarded. Open Driver HUD to accept.', 'success');
    }
    else if (demoStep === 5) {
      triggerToast('Demo Executor', 'Lorry Owner accepting dispatch offer...', 'info');
      await shipmentService.driverAcceptTrip('drv_rajesh', openShipId, true);
      syncDB();
      setDemoStep(6);

      setEmulatorRole('driver');
      setEmulatorScreen('dashboard');
      setEmulatorUser(db.users.find(u => u.role === 'driver'));

      triggerToast('Trip Approved', 'Advance released. Start journey inside Driver HUD.', 'success');
    }
    else if (demoStep === 6) {
      triggerToast('Demo Executor', 'Starting live GPS tracking stream...', 'info');
      await shipmentService.updateDriverStatus('drv_rajesh', openShipId, 'STARTED');
      syncDB();
      
      setSimulatedShipmentId(openShipId);
      setSimProgress(0.01);
      setSimSpeedMultiplier(10);
      setSimActive(true);

      setActiveTab('telemetry');
      
      triggerToast('GPS Active', 'Vehicle moving along NH-48 Vadodara-Mumbai corridor.', 'warning');
    }
    else if (demoStep === 7) {
      triggerToast('Demo Executor', 'Uploading proof-of-delivery (consignee signed POD)...', 'info');
      await shipmentService.uploadPOD('drv_rajesh', openShipId, {
        signature: 'R. K. Nair'
      });
      syncDB();
      setDemoStep(8);

      setEmulatorRole('company');
      setEmulatorScreen('dashboard');
      setEmulatorUser(db.users.find(u => u.role === 'company'));

      triggerToast('POD Submitted', 'Signed invoice uploaded. Return to Company panel to settle balance.', 'success');
    }
    else if (demoStep === 8) {
      triggerToast('Demo Executor', 'Releasing final balance ledger payout...', 'info');
      await shipmentService.verifyPODAndSettle('co_adani', openShipId, true);
      syncDB();
      
      triggerToast('Workflow Complete 🏁', 'All dispatches completed and financial ledgers balanced.', 'success');
      setDemoStep(1);
    }
  };

  if (Capacitor.isNativePlatform()) {
    return (
      <div style={{ width: '100vw', height: '100vh', background: '#070a13', color: '#f8fafc', overflow: 'hidden' }}>
        <EmulatorFrame />
        {/* TOAST SYSTEM CONTAINER */}
        <div className="toast-container">
          {toasts.map(toast => (
            <div key={toast.id} className={`toast-message ${toast.type}`}>
              <h4>{toast.title}</h4>
              <p>{toast.message}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* 1. LEFT SIDEBAR: NAV & GUIDED SCRIPT */}
      <div className="sidebar-container">
        <div className="sidebar-header" style={{ display: 'flex', alignItems: 'center', padding: '24px 20px' }}>
          <img src="/logo_text.png" alt="Sanvahan" style={{ width: '90%', height: 'auto', maxHeight: '28px', objectFit: 'contain' }} />
        </div>

        {/* Guided Demo Steps Walkthrough */}
        {showDemoScript && (
          <div className="demo-script-box fade-in">
            <div className="script-header">
              <h4>GUIDED DEMO CHECKLIST</h4>
              <button className="text-btn" onClick={() => setShowDemoScript(false)}>Hide</button>
            </div>

            <div className="step-card-active">
              <h5>
                {demoStep === 1 && '1. Admin Approves KYC'}
                {demoStep === 2 && '2. Post Cargo Shipment'}
                {demoStep === 3 && '3. Carrier Accepts Load'}
                {demoStep === 4 && '4. Assign Lorry & Price'}
                {demoStep === 5 && '5. Owner Accepts Request'}
                {demoStep === 6 && '6. Start GPS Journey'}
                {demoStep === 7 && '7. Upload Delivery POD'}
                {demoStep === 8 && '8. Release Payout Ledger'}
              </h5>
              <p>
                {demoStep === 1 && "Baldev Singh registered as Lorry Owner. In the Command Console's KYC Verification, review and approve his DL & Lorry RC."}
                {demoStep === 2 && "Log in as Company (phone: 9876543210). Go to 'Post Load' tab and submit a shipment from Ahmedabad to Mumbai."}
                {demoStep === 3 && "Log in as Transport Partner (phone: 8765432109). Open 'Market' tab, find the newly posted load, and click Accept."}
                {demoStep === 4 && "As Transport Partner, go to 'Fleet Assign', select Lorry Owner Rajesh, input a ₹65,000 price quote (1% fee), and click Assign."}
                {demoStep === 5 && "Log in as Lorry Owner (phone: 7654321098). Tap Accept Trip. This immediately APPROVES the contract and releases advance payout."}
                {demoStep === 6 && "As Lorry Owner, tap 'Start Journey' to initiate active dispatch. Then select 'Live GPS Telemetry' to watch the truck move along the map."}
                {demoStep === 7 && "Wait for the truck to reach Mumbai. Once arrived, log in as Driver/Lorry Owner in the phone, and upload the signed POD."}
                {demoStep === 8 && "Log in as Company. Go to trips, select the shipment, review the uploaded POD document, and click Settle Payout."}
              </p>
              <button className="auto-run-btn" onClick={runDemoStepAutomatic}>
                🚀 Auto-run Step
              </button>
            </div>

            <div className="steps-checklist">
              <div className={`checklist-item ${demoStep > 1 ? 'done' : demoStep === 1 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>1. Approve Baldev KYC</span>
              </div>
              <div className={`checklist-item ${demoStep > 2 ? 'done' : demoStep === 2 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>2. Post Cargo Shipment</span>
              </div>
              <div className={`checklist-item ${demoStep > 3 ? 'done' : demoStep === 3 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>3. Accept Market Load</span>
              </div>
              <div className={`checklist-item ${demoStep > 4 ? 'done' : demoStep === 4 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>4. Assign Lorry & Price</span>
              </div>
              <div className={`checklist-item ${demoStep > 5 ? 'done' : demoStep === 5 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>5. Lorry Owner Accepts</span>
              </div>
              <div className={`checklist-item ${demoStep > 6 ? 'done' : demoStep === 6 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>6. Start GPS Journey</span>
              </div>
              <div className={`checklist-item ${demoStep > 7 ? 'done' : demoStep === 7 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>7. Upload Delivery POD</span>
              </div>
              <div className={`checklist-item ${demoStep > 8 ? 'done' : demoStep === 8 ? 'active' : ''}`}>
                <span className="check-dot"></span>
                <span>8. Release Payout Ledger</span>
              </div>
            </div>
          </div>
        )}

        {/* Global Sidebar View Selector */}
        <span className="sidebar-section-title">COMMAND SYSTEM</span>
        <div className="sidebar-menu-links">
          <div className={`nav-link-item ${activeTab === 'landing' ? 'active' : ''}`} onClick={() => handleNavClick('landing')}>
            <HelpCircle size={16} /> Portal Landing
          </div>
          <div className={`nav-link-item ${activeTab === 'admin' ? 'active' : ''}`} onClick={() => handleNavClick('admin')}>
            <Shield size={16} /> KYC Verification Desk
          </div>
          <div className={`nav-link-item ${activeTab === 'telemetry' ? 'active' : ''}`} onClick={() => handleNavClick('telemetry')}>
            <Map size={16} /> Live GPS Telemetry
          </div>
          <div className={`nav-link-item ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => handleNavClick('analytics')}>
            <BarChart size={16} /> Market Analytics
          </div>
          <div className={`nav-link-item ${activeTab === 'audit' ? 'active' : ''}`} onClick={() => handleNavClick('audit')}>
            <Settings size={16} /> System Audit Logs
          </div>
        </div>

        {/* Floating Demo Actions Console */}
        <div className="demo-console-panel">
          <span className="console-title">SIMULATOR REMOTE</span>
          <div className="console-grid">
            <button className={`console-btn ${simActive ? 'active-btn' : ''}`} onClick={toggleGpsTracking}>
              {simActive ? '⏸ Pause GPS' : '▶ Play GPS'}
            </button>
            <button className="console-btn" onClick={fastForwardTrip}>
              <FastForward size={10} style={{ marginRight: 2 }} /> 10x Warp
            </button>
            <button className="console-btn" onClick={syncDB}>
              <RefreshCw size={10} style={{ marginRight: 2 }} /> Sync DB
            </button>
            <button className="console-btn danger-btn" onClick={resetDatabase}>
              <Trash2 size={10} style={{ marginRight: 2 }} /> Reset Data
            </button>
          </div>
        </div>
      </div>

      {/* 2. CENTER PANEL: PHONE FRAME EMULATOR */}
      <div className="emulator-center-panel" style={{ flexDirection: 'column', gap: '20px', padding: '40px 20px', overflowY: 'auto' }}>
        <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-dark-card)', padding: '6px 12px', borderRadius: '20px', border: '1px solid var(--bg-dark-border)', zIndex: 10 }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginRight: '6px', alignSelf: 'center', fontWeight: '700', letterSpacing: '0.5px' }}>EMULATOR ZOOM:</span>
          {[0.8, 1.0, 1.2, 1.4].map(z => (
            <button 
              key={z} 
              onClick={() => setZoomLevel(z)}
              style={{
                background: zoomLevel === z ? 'var(--primary)' : 'transparent',
                border: 'none',
                color: zoomLevel === z ? '#fff' : 'var(--text-secondary)',
                fontSize: '10px',
                fontWeight: '700',
                padding: '4px 8px',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {Math.round(z * 100)}%
            </button>
          ))}
        </div>

        <div style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center top', transition: 'transform 0.2s ease', margin: '10px 0 60px' }}>
          <EmulatorFrame />
        </div>
        
        {!showDemoScript && (
          <button className="primary-btn toggle-script-btn" onClick={() => setShowDemoScript(true)} style={{ position: 'absolute', bottom: 24, left: 24, padding: '10px 16px', borderRadius: '30px', fontSize: '11px', fontWeight: '600' }}>
            Show Guided Demo Script
          </button>
        )}
      </div>

      {/* 3. RIGHT PANEL */}
      <div className="right-panel-workspace">
        {activeTab === 'admin' || activeTab === 'telemetry' || activeTab === 'analytics' || activeTab === 'audit' ? (
          <AdminPanel />
        ) : (
          <InspectorPanel />
        )}
      </div>

      {/* TOAST SYSTEM CONTAINER */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast-message ${toast.type}`}>
            <h4>{toast.title}</h4>
            <p>{toast.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
