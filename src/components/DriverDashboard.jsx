import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { shipmentService } from '../services/shipment';
import { getRouteCoordinate } from '../data/gpsRoute';
import { 
  Home, 
  Wallet, 
  User, 
  AlertTriangle, 
  CheckCircle2, 
  Upload, 
  FileText, 
  Wifi, 
  Navigation, 
  Compass, 
  Layers, 
  CreditCard,
  Camera,
  ArrowRight,
  TrendingUp,
  MapPin,
  Clock,
  ShieldAlert,
  ChevronRight
} from 'lucide-react';
import GoogleMapsNav from './GoogleMapsNav';

export default function DriverDashboard() {
  const { db, syncDB, triggerToast, setDemoStep, demoStep, setSimulatedShipmentId, setSimActive, simProgress, simulatedShipmentId } = useApp();
  
  // Get live telemetry from current simProgress
  const liveCoord = simProgress > 0 ? getRouteCoordinate(simProgress) : null;
  const activeTracking = db.tracking.find(t => t.assignmentId === `asg_${simulatedShipmentId}`);
  const [activeTab, setActiveTab] = useState('home'); // 'home', 'wallet', 'profile'
  const [loading, setLoading] = useState(false);
  const [podUploading, setPodUploading] = useState(false);
  
  // Custom HUD states for offline/online toggle
  const [isOnline, setIsOnline] = useState(true);
  const [isNavigatingToPickup, setIsNavigatingToPickup] = useState(false);

  const myDriverId = 'drv_rajesh';
  const driverProfile = db.drivers.find(d => d.id === myDriverId);
  const isKycPending = driverProfile.status === 'pending';

  // Get driver's active shipments & dispatches
  const myTrips = db.shipments.filter(s => s.driverId === myDriverId);
  const tripRequest = myTrips.find(s => s.status === 'WAITING_FOR_DRIVER_ACCEPT');
  const activeTrip = myTrips.find(s => ['APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED'].includes(s.status));

  // Get driver's DigiLocker documents
  const myDocs = db.documents.filter(doc => doc.entityId === myDriverId);
  const myWallet = db.wallets.find(w => w.entityId === myDriverId) || { balance: 0, transactions: [] };

  const handleTripResponse = async (shipmentId, accept) => {
    setLoading(true);
    const res = await shipmentService.driverAcceptTrip(myDriverId, shipmentId, accept);
    setLoading(false);

    if (res.success) {
      syncDB();
      if (accept) {
        triggerToast('Freight Secured', 'Contract accepted. Advance payout processed to wallet.', 'success');
        if (demoStep === 5) setDemoStep(6);
      } else {
        triggerToast('Trip Refused', 'Freight rejected and returned to backlog.', 'warning');
      }
    }
  };

  const handleUpdateStatus = async (shipmentId, nextStatus) => {
    setLoading(true);
    const res = await shipmentService.updateDriverStatus(myDriverId, shipmentId, nextStatus);
    setLoading(false);

    if (res.success) {
      syncDB();
      triggerToast('Status Logged', `Status set to ${nextStatus}`, 'success');

      if (nextStatus === 'STARTED') {
        setSimulatedShipmentId(shipmentId);
        setSimActive(true);
        triggerToast('GPS Live Stream Active', 'Mock positions streaming on Vadodara Highway!', 'warning');
      }
    }
  };

  const handleMockPODUpload = async (shipmentId) => {
    setPodUploading(true);
    await new Promise(r => setTimeout(r, 1200));
    const res = await shipmentService.uploadPOD(myDriverId, shipmentId, {
      podUrl: 'pod_receipt_signed.jpg',
      invoiceUrl: 'lr_invoice_vrl.pdf',
      signature: 'R. K. Nair',
      photos: ['truck_empty_weight.jpg']
    });
    setPodUploading(false);

    if (res.success) {
      syncDB();
      triggerToast('POD Invoice Stored', 'Proof of delivery submitted successfully.', 'success');
    }
  };

  // Mock DigiLocker Upload Executor
  const handleDigiLockerUpload = async (docType, e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    await new Promise(r => setTimeout(r, 800)); // mock network delay
    
    const dbData = JSON.parse(localStorage.getItem('sanvahan_db_prod_v2'));
    
    // Find index or create new document record
    const docIdx = dbData.documents.findIndex(d => d.entityId === myDriverId && d.type === docType);
    const newDoc = {
      id: docIdx !== -1 ? dbData.documents[docIdx].id : `doc_drv_${docType}_${Date.now()}`,
      entityId: myDriverId,
      type: docType,
      name: file.name,
      status: 'approved', // auto-approve mock uploads for demo convenience
      verifiedBy: 'usr_admin',
      verifiedAt: new Date().toISOString()
    };

    if (docIdx !== -1) {
      dbData.documents[docIdx] = newDoc;
    } else {
      dbData.documents.push(newDoc);
    }

    // Write audit log
    dbData.auditLogs.unshift({
      id: `aud_lock_${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'DIGILOCKER_SAVE',
      details: `Lorry Owner uploaded and secured document: ${file.name} (${docType.toUpperCase()}) in DigiLocker`,
      user: driverProfile.name
    });

    localStorage.setItem('sanvahan_db_prod_v2', JSON.stringify(dbData));
    syncDB();
    setLoading(false);
    triggerToast('DigiLocker Updated', `${file.name} successfully saved to DigiLocker vaults.`, 'success');
  };

  const triggerSOS = () => {
    triggerToast('SOS Alert Transmitted', 'Emergency coordinates transmitted to VRL desk & highway help centers.', 'danger');
  };

  const getStatusButtonText = (status) => {
    switch (status) {
      case 'APPROVED': return isNavigatingToPickup ? { text: 'CONFIRM ARRIVAL AT LOAD SITE', nextStatus: 'ARRIVED' } : { text: 'START NAVIGATION TO LOAD SITE', nextAction: 'START_NAV' };
      case 'ARRIVED': return { text: 'INITIATE CARGO LOADING', nextStatus: 'LOADING' };
      case 'LOADING': return { text: 'CARGO LOADED - READY', nextStatus: 'LOADED' };
      case 'LOADED': return { text: 'START JOURNEY (ACTIVATE GPS)', nextStatus: 'STARTED' };
      case 'STARTED': return { text: 'CONFIRM DESTINATION ARRIVAL', nextStatus: 'DELIVERED' };
      default: return null;
    }
  };

  const currentAction = activeTrip ? getStatusButtonText(activeTrip.status) : null;

  // DigiLocker stack card colors mapping
  const docColorClasses = {
    dl: { bg: '#2563eb', border: 'rgba(37,99,235,0.2)', title: 'Driving License' },
    aadhar: { bg: '#ef4444', border: 'rgba(239,68,68,0.2)', title: 'Aadhaar ID Card' },
    rc: { bg: '#10b981', border: 'rgba(16,185,129,0.2)', title: 'Registration Certificate (RC)' },
    insurance: { bg: '#8b5cf6', border: 'rgba(139,92,246,0.2)', title: 'Vehicle Insurance Book' },
    fitness: { bg: '#f59e0b', border: 'rgba(245,158,11,0.2)', title: 'Fitness Certificate' },
    permit: { bg: '#ec4899', border: 'rgba(236,72,153,0.2)', title: 'National permit' }
  };

  // Find document status helper for DigiLocker rows
  const getLockerDoc = (type) => {
    return myDocs.find(d => d.type === type);
  };

  return (
    <div className="mobile-dashboard-container" style={{ background: '#070a13', color: '#f8fafc' }}>
      
      {/* 1. NATIVE-STYLE HEADER */}
      <div className="dash-header" style={{ background: 'rgba(7, 10, 19, 0.75)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '12px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '800', color: '#fff' }}>R</div>
          <div>
            <h4 style={{ fontSize: '13px', fontWeight: '700', fontFamily: 'var(--font-display)', letterSpacing: '0.2px' }}>Rajesh Kumar</h4>
            <span style={{ fontSize: '9px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: isOnline ? '#22c55e' : '#64748b' }}></span>
              {isOnline ? 'Online HUD Mode' : 'Offline Mode'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* OFFLINE/ONLINE TOGGLE */}
          <button 
            onClick={() => setIsOnline(!isOnline)} 
            style={{ border: 'none', background: isOnline ? '#22c55e' : 'rgba(255,255,255,0.06)', color: isOnline ? '#070a13' : '#94a3b8', padding: '4px 10px', borderRadius: '20px', fontSize: '9px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s ease' }}
          >
            {isOnline ? 'GO OFFLINE' : 'GO ONLINE'}
          </button>
        </div>
      </div>

      {/* 2. DYNAMIC WORKSPACE CONTENT */}
      <div className="dash-content-area" style={{ padding: '16px' }}>
        
        {/* ==========================================
           TAB 1: HUD HOME CONSOLE
           ========================================== */}
        {activeTab === 'home' && (
          <div className="driver-hud-main fade-in">
            {isKycPending ? (
              <div style={{ textAlign: 'center', padding: '48px 16px', background: '#111827', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.06)', boxShadow: 'var(--shadow-md)', marginTop: '20px' }}>
                <ShieldAlert className="animate-pulse" size={44} style={{ color: 'var(--warning)', margin: '0 auto 16px' }} />
                <h3 style={{ fontSize: '18px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Profile Verification Pending</h3>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.5' }}>Your Lorry Owner credentials (DL, Aadhaar, RC papers) are currently undergoing system audit checks.</p>
              </div>
            ) : (
              <div>
                
                {/* 1. INCOMING TRIP OVERLAY CARD */}
                {tripRequest && (
                  <div style={{ background: 'rgba(15, 23, 42, 0.95)', border: '1.5px solid rgba(37, 99, 235, 0.4)', borderRadius: '24px', padding: '20px', boxShadow: 'var(--shadow-lg)', marginBottom: '20px', position: 'relative', overflow: 'hidden' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <span style={{ fontSize: '9px', fontWeight: '800', background: 'rgba(37,99,235,0.15)', color: '#2563eb', padding: '4px 8px', borderRadius: '6px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Incoming Dispatch offer</span>
                      <span style={{ fontSize: '10px', color: '#94a3b8', fontFamily: 'var(--font-mono)' }}>ID: #{tripRequest.id}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '16px' }}>
                      <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#22c55e', fontFamily: 'var(--font-display)', letterSpacing: '-0.5px' }}>₹{tripRequest.pricing.finalPrice.toLocaleString()}</h2>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>Payout (Net)</span>
                    </div>

                    <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', padding: '14px', marginBottom: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <MapPin size={14} style={{ color: '#2563eb', marginTop: '2px' }} />
                        <div>
                          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Pickup Hub</span>
                          <p style={{ fontSize: '11px', fontWeight: '600' }}>{tripRequest.pickupDistrict}, {tripRequest.pickupState}</p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <MapPin size={14} style={{ color: '#f59e0b', marginTop: '2px' }} />
                        <div>
                          <span style={{ fontSize: '8px', color: '#64748b', textTransform: 'uppercase', fontWeight: '700' }}>Delivery Unload</span>
                          <p style={{ fontSize: '11px', fontWeight: '600' }}>{tripRequest.dropDistrict}, {tripRequest.dropState}</p>
                        </div>
                      </div>
                    </div>

                    <div style={{ fontSize: '11px', color: '#94a3b8', marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Cargo: <b>{tripRequest.goodsCategory} ({tripRequest.goodsWeight}T)</b></span>
                      <span>Lorry: <b>{tripRequest.truckNo}</b></span>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button 
                        className="primary-btn" 
                        style={{ flex: 1, padding: '14px 0', borderRadius: '12px', fontSize: '12px', fontWeight: '700', background: '#22c55e', color: '#070a13' }}
                        onClick={() => handleTripResponse(tripRequest.id, true)} 
                        disabled={loading}
                      >
                        ACCEPT FREIGHT
                      </button>
                      <button 
                        className="secondary-btn" 
                        style={{ flex: 1, padding: '14px 0', borderRadius: '12px', fontSize: '12px', fontWeight: '700', border: '1.5px solid #ef4444', color: '#ef4444', background: 'transparent' }}
                        onClick={() => handleTripResponse(tripRequest.id, false)} 
                        disabled={loading}
                      >
                        DECLINE
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. ACTIVE HUD TRIP CONTROL CONSOLE */}
                {activeTrip && !tripRequest && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    
                    {/* ETA COMMAND CARD */}
                    <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', padding: '18px', boxShadow: 'var(--shadow-md)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '14px' }}>
                        <div>
                          <span style={{ fontSize: '8px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Shipment</span>
                          <h4 style={{ fontSize: '14px', fontWeight: '700', fontFamily: 'var(--font-display)', marginTop: '2px' }}>{activeTrip.pickupDistrict} ➔ {activeTrip.dropDistrict}</h4>
                        </div>
                        <span style={{ fontSize: '9px', fontWeight: '700', background: 'rgba(37,99,235,0.1)', color: '#2563eb', padding: '3px 8px', borderRadius: '4px' }}>
                          {activeTrip.status}
                        </span>
                      </div>

                      {/* Route Timeline Progress bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                        <Clock size={14} style={{ color: '#2563eb' }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#94a3b8', marginBottom: '4px' }}>
                            <span>Target ETA: 18:00 (Today)</span>
                            <span>Remaining: 520 km</span>
                          </div>
                          <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{ width: activeTrip.status === 'STARTED' ? '60%' : (['DELIVERED', 'COMPLETED'].includes(activeTrip.status) ? '100%' : '15%'), height: '100%', background: '#2563eb' }}></div>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#94a3b8', background: 'rgba(255,255,255,0.02)', padding: '10px 14px', borderRadius: '10px' }}>
                        <span>Lorry: <b>{activeTrip.truckNo}</b></span>
                        <span>Advance Payout: <b>₹{activeTrip.pricing.advance.toLocaleString()}</b></span>
                      </div>
                    </div>

                    {/* LIVE MAP TRACKING */}
                    {(activeTrip.status === 'STARTED' || isNavigatingToPickup) && (
                      <div className="fade-in" style={{ borderRadius: '20px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <GoogleMapsNav 
                          activeTrip={activeTrip}
                          isNavigatingToPickup={isNavigatingToPickup}
                          progress={isNavigatingToPickup ? (simProgress || 0.05) : (simProgress || 0.3)} 
                          speed={liveCoord?.speed || (isNavigatingToPickup ? 45 : 68)}
                          battery={liveCoord?.battery || (activeTracking?.battery || 82)}
                          signal={liveCoord?.networkStatus || activeTracking?.networkStatus || 'good'}
                        />
                      </div>
                    )}

                    {/* GIANT ACTION TOUCH TARGET */}
                    {currentAction ? (
                      <button 
                        className="driver-action-btn-huge fade-in"
                        style={{ height: '72px', borderRadius: '20px', background: '#2563eb', color: '#fff', fontSize: '14px', fontWeight: '800', border: 'none', cursor: 'pointer', boxShadow: '0 8px 24px rgba(37, 99, 235, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                        onClick={() => {
                          if (currentAction.nextAction === 'START_NAV') {
                            setIsNavigatingToPickup(true);
                            triggerToast('Navigation Started', 'Opening Google Maps navigation to load site...', 'info');
                            
                            const dest = `${activeTrip.pickupAddress || activeTrip.pickupDistrict}, ${activeTrip.pickupState}`;
                            window.open(`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent('Ahmedabad, Gujarat')}&destination=${encodeURIComponent(dest)}&travelmode=driving`, '_blank');
                          } else {
                            handleUpdateStatus(activeTrip.id, currentAction.nextStatus);
                            if (currentAction.nextStatus === 'ARRIVED') setIsNavigatingToPickup(false);
                            
                            if (currentAction.nextStatus === 'STARTED') {
                              triggerToast('Journey Started', 'Opening Google Maps routing to drop destination...', 'info');
                              const origin = `${activeTrip.pickupAddress || activeTrip.pickupDistrict}, ${activeTrip.pickupState}`;
                              const dest = `${activeTrip.dropAddress || activeTrip.dropDistrict}, ${activeTrip.dropState}`;
                              window.open(`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(dest)}&travelmode=driving`, '_blank');
                            }
                          }
                        }}
                        disabled={loading}
                      >
                        <Navigation size={18} className="animate-bounce" /> {currentAction.text}
                      </button>
                    ) : (
                      activeTrip.status === 'DELIVERED' && !activeTrip.pod?.signature ? (
                        <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', padding: '18px', boxShadow: 'var(--shadow-md)' }} className="fade-in">
                          <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                            <CheckCircle2 size={24} style={{ color: '#22c55e', marginTop: '2px' }} />
                            <div>
                              <h4 style={{ fontSize: '14px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Reached Destination</h4>
                              <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px', lineHeight: '1.4' }}>Upload signed copy of proof-of-delivery (consignee signature) to request balance settlement.</p>
                            </div>
                          </div>
                          
                          <button 
                            className="primary-btn"
                            style={{ width: '100%', height: '54px', borderRadius: '14px', background: '#22c55e', color: '#070a13', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                            onClick={() => handleMockPODUpload(activeTrip.id)}
                            disabled={podUploading}
                          >
                            <Camera size={16} /> {podUploading ? 'Transmitting POD...' : 'SCAN & UPLOAD SIGNED POD'}
                          </button>
                        </div>
                      ) : (
                        <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', padding: '24px 18px', textAlign: 'center', boxShadow: 'var(--shadow-md)' }} className="fade-in">
                          <CheckCircle2 size={36} style={{ color: '#22c55e', margin: '0 auto 12px' }} />
                          <h3 style={{ fontSize: '14px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>POD Invoice Stored</h3>
                          <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px', lineHeight: '1.4' }}>Escrow ledger is active. Waiting for shipper validation to release balance payment.</p>
                        </div>
                      )
                    )}

                    {/* RED EMERGENCY BUTTON */}
                    <button 
                      onClick={triggerSOS}
                      style={{ width: '100%', height: '54px', background: 'rgba(239, 68, 68, 0.08)', border: '1.5px solid rgba(239, 68, 68, 0.25)', borderRadius: '16px', color: '#ef4444', fontWeight: '700', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                    >
                      <ShieldAlert size={16} /> TRANSMIT EMERGENCY SOS
                    </button>
                  </div>
                )}

                {/* 3. RADAR SCANNING HOME STATE (NO REQUESTS / TRIPS) */}
                {!activeTrip && !tripRequest && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="fade-in">
                    
                    {/* RADAR RING AND SCANNER */}
                    <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '24px', padding: '32px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-md)' }}>
                      {isOnline ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <div style={{ width: '90px', height: '90px', borderRadius: '50%', background: 'rgba(34,197,94,0.05)', border: '2px solid rgba(34,197,94,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px', position: 'relative' }}>
                            <div className="animate-ping" style={{ position: 'absolute', width: '70px', height: '70px', borderRadius: '50%', border: '2px solid rgba(34,197,94,0.3)' }}></div>
                            <Compass size={36} className="text-green animate-spin" style={{ animationDuration: '6s' }} />
                          </div>
                          <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Searching for Dispatches</h3>
                          <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px', textAlign: 'center', lineHeight: '1.5' }}>Online radar active. Shippers in your district are matching cargo offers to your flatbed.</p>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: 0.5 }}>
                          <div style={{ width: '90px', height: '90px', borderRadius: '50%', background: 'rgba(255,255,255,0.03)', border: '2px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '20px' }}>
                            <Compass size={36} style={{ color: '#64748b' }} />
                          </div>
                          <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Lorry offline</h3>
                          <p style={{ fontSize: '11px', color: '#94a3b8', marginTop: '6px', textAlign: 'center', lineHeight: '1.5' }}>Go online to activate the dispatch radar and start receiving cargo offers.</p>
                        </div>
                      )}
                    </div>

                    {/* QUICK STATS HUB */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', padding: '14px', borderRadius: '16px' }}>
                        <span style={{ fontSize: '9px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Today's Earnings</span>
                        <h4 style={{ fontSize: '18px', fontWeight: '800', fontFamily: 'var(--font-display)', color: '#22c55e', marginTop: '4px' }}>₹14,500</h4>
                      </div>
                      <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', padding: '14px', borderRadius: '16px' }}>
                        <span style={{ fontSize: '9px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Trips Logged</span>
                        <h4 style={{ fontSize: '18px', fontWeight: '800', fontFamily: 'var(--font-display)', color: '#2563eb', marginTop: '4px' }}>1 Completed</h4>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>
        )}

        {/* ==========================================
           TAB 2: REVOLUT FINTECH WALLET
           ========================================== */}
        {activeTab === 'wallet' && (
          <div className="driver-tab-wallet fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* STYLED METAL CREDIT CARD */}
            <div style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #311042 100%)', border: '1.5px solid rgba(255,255,255,0.1)', padding: '24px 20px', borderRadius: '24px', boxShadow: 'var(--shadow-md)', display: 'flex', flexDirection: 'column', height: '180px', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.02)', filter: 'blur(10px)' }}></div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '9px', fontWeight: '800', letterSpacing: '2px', color: '#ec4899', textTransform: 'uppercase' }}>SANVAHAN PLATINUM</span>
                <CreditCard size={18} style={{ color: 'rgba(255,255,255,0.6)' }} />
              </div>

              <div>
                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Available Balance</span>
                <h2 style={{ fontSize: '28px', fontWeight: '800', color: '#fff', fontFamily: 'var(--font-display)', marginTop: '4px', letterSpacing: '-0.5px' }}>₹{myWallet.balance.toLocaleString()}</h2>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px', color: 'rgba(255,255,255,0.5)', fontFamily: 'var(--font-mono)' }}>
                <span>**** **** **** 8981</span>
                <span>RAJESH KUMAR</span>
              </div>
            </div>

            {/* LEDGER HISTORY */}
            <div className="transactions-list-mob">
              <h4>Freight Ledger History</h4>
              
              {myWallet.transactions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No transfers logged yet.</div>
              ) : (
                myWallet.transactions.map((txn, idx) => (
                  <div key={idx} className="txn-card-mob" style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'rgba(34,197,94,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <TrendingUp size={14} style={{ color: '#22c55e' }} />
                      </div>
                      <div>
                        <h5 style={{ fontSize: '11px', fontWeight: '600' }}>{txn.description}</h5>
                        <span className="txn-date">{new Date(txn.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <span className="txn-amount credit" style={{ fontSize: '13px', fontWeight: '700', color: '#22c55e' }}>
                      + ₹{txn.amount.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ==========================================
           TAB 3: APPLE WALLET DIGILOCKER
           ========================================== */}
        {activeTab === 'profile' && (
          <div className="driver-tab-profile fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* LORRY OWNER DETAILS CARD */}
            <div style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)', padding: '16px', borderRadius: '20px' }}>
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px', marginBottom: '10px' }}>
                <h4 style={{ fontSize: '11px', color: '#ef4444', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Lorry Credentials</h4>
              </div>
              <div style={{ fontSize: '11px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <p><b>Lorry Plate:</b> {driverProfile.truckNo}</p>
                <p><b>Configuration:</b> {driverProfile.truckSize} {driverProfile.truckType} ({driverProfile.bodyType})</p>
                <p><b>Registered Address:</b> {driverProfile.currentAddress}</p>
                <p><b>Emergency Phone:</b> {driverProfile.emergencyContact}</p>
              </div>
            </div>

            {/* DIGILOCKER EXPANDABLE STACK CARDS */}
            <div>
              <h4 style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '12px', fontWeight: '700' }}>🛡️ DIGILOCKER WALLET</h4>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {Object.keys(docColorClasses).map((docType) => {
                  const config = docColorClasses[docType];
                  const doc = getLockerDoc(docType);
                  
                  return (
                    <div 
                      key={docType}
                      style={{ 
                        background: `linear-gradient(135deg, ${config.bg} 0%, rgba(7, 10, 19, 0.9) 100%)`,
                        border: `1.5px solid ${config.border}`,
                        borderRadius: '18px',
                        padding: '16px',
                        boxShadow: 'var(--shadow-sm)',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      {/* Barcode watermark effect */}
                      <div style={{ position: 'absolute', bottom: '10px', right: '10px', opacity: 0.1, fontFamily: 'var(--font-mono)', fontSize: '8px', color: '#fff', transform: 'rotate(-90deg)', origin: 'bottom right' }}>
                        ||||| | ||| || |||
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <FileText size={14} style={{ color: '#fff' }} />
                          <h5 style={{ fontSize: '11px', fontWeight: '700', color: '#fff' }}>{config.title}</h5>
                        </div>
                        {doc ? (
                          <span style={{ fontSize: '8px', fontWeight: '800', background: 'rgba(255,255,255,0.15)', color: '#fff', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                            {doc.status}
                          </span>
                        ) : (
                          <span style={{ fontSize: '8px', fontWeight: '800', background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.4)', padding: '2px 6px', borderRadius: '4px' }}>EMPTY</span>
                        )}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                        <div>
                          <p style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                            {doc ? doc.name : 'No file stored in lock'}
                          </p>
                          {docType === 'dl' && <p style={{ fontSize: '8px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>Expiry: {driverProfile.dlExpiry}</p>}
                          {docType === 'rc' && <p style={{ fontSize: '8px', color: 'rgba(255,255,255,0.5)', marginTop: '4px' }}>Lorry: {driverProfile.truckNo}</p>}
                        </div>

                        <label style={{ cursor: 'pointer', background: 'rgba(255,255,255,0.12)', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}>
                          <Upload size={12} style={{ color: '#fff' }} />
                          <input 
                            type="file" 
                            style={{ display: 'none' }} 
                            onChange={(e) => handleDigiLockerUpload(docType, e)}
                          />
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

      </div>

      {/* 3. STICKY BOTTOM NAV BAR */}
      <div className="dash-bottom-nav driver-bottom-nav" style={{ background: 'rgba(7, 10, 19, 0.85)', backdropFilter: 'blur(20px)', borderTop: '1px solid rgba(255,255,255,0.06)', height: '64px' }}>
        <div className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => setActiveTab('home')}>
          <Home size={18} />
          <span>HUD Home</span>
        </div>
        <div className={`nav-item ${activeTab === 'wallet' ? 'active' : ''}`} onClick={() => setActiveTab('wallet')}>
          <Wallet size={18} />
          <span>Finances</span>
        </div>
        <div className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => setActiveTab('profile')}>
          <User size={18} />
          <span>DigiLocker</span>
        </div>
      </div>
    </div>
  );
}
