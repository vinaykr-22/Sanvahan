import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { shipmentService } from '../services/shipment';
import { Home, Compass, ClipboardList, Wallet, User, FileText, ArrowRight } from 'lucide-react';
import LiveMap from './LiveMap';

export default function TransportDashboard() {
  const { db, syncDB, triggerToast, setDemoStep, demoStep, simProgress } = useApp();
  const [activeTab, setActiveTab] = useState('home'); // 'home', 'market', 'trips', 'wallet', 'profile'
  
  // State for driver/pricing assignment form
  const [selectedLoad, setSelectedLoad] = useState(null);
  const [driverId, setDriverId] = useState('');
  const [pricing, setPricing] = useState({
    finalPrice: '65000',
    advanceAmount: '25000',
    commission: '650',
    expectedDelivery: '2026-07-12T18:00',
    remarks: 'Direct delivery via consolidated Lorry Owner.'
  });

  const [loading, setLoading] = useState(false);

  // Stats calculation
  const myLoads = db.shipments.filter(s => s.transportId === 'tp_vrl');
  const marketLoads = db.shipments.filter(s => s.status === 'OPEN');
  const activeTripsCount = myLoads.filter(s => ['APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED'].includes(s.status)).length;
  const pendingAssignmentCount = myLoads.filter(s => s.status === 'WAITING_FOR_DRIVER').length;
  
  const onlineDrivers = db.drivers.filter(d => d.status === 'active');

  const handleAcceptLoad = async (shipmentId) => {
    setLoading(true);
    const res = await shipmentService.acceptLoad('tp_vrl', shipmentId);
    setLoading(false);

    if (res.success) {
      triggerToast('Load Secured', 'Bid accepted. Proceed to Lorry & Price configuration.', 'success');
      syncDB();
      setActiveTab('trips');
      
      if (demoStep === 3) {
        setDemoStep(4);
      }
    } else {
      triggerToast('Error', res.message, 'danger');
    }
  };

  const handleAssignDriver = async (e) => {
    e.preventDefault();
    if (!driverId) {
      triggerToast('Validation Error', 'Please select an online Lorry Owner.', 'danger');
      return;
    }
    setLoading(true);
    const res = await shipmentService.assignDriverAndPrice(
      'tp_vrl',
      selectedLoad.id,
      driverId,
      {
        finalPrice: pricing.finalPrice,
        advanceAmount: pricing.advanceAmount,
        commission: pricing.commission,
        expectedDelivery: pricing.expectedDelivery,
        remarks: pricing.remarks
      }
    );
    setLoading(false);

    if (res.success) {
      triggerToast('Dispatch Assigned', 'Dispatch order transmitted to Lorry Owner.', 'success');
      syncDB();
      setSelectedLoad(null);
      
      if (demoStep === 4) {
        setDemoStep(5);
      }
    } else {
      triggerToast('Error', res.message, 'danger');
    }
  };

  const myWallet = db.wallets.find(w => w.entityId === 'tp_vrl') || { balance: 0, transactions: [] };
  const transportProfile = db.transportPartners.find(t => t.id === 'tp_vrl') || {};
  const myDocs = db.documents.filter(doc => doc.entityId === 'tp_vrl');

  return (
    <div className="mobile-dashboard-container">
      {/* Top Brand Nav */}
      <div className="dash-header blue-theme-header">
        <div className="header-user">
          <div className="user-avatar">🚚</div>
          <div>
            <h4>VRL Operations</h4>
            <span className="badge-active bg-blue">Authorized Carrier</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="dash-content-area">
        
        {/* TAB 1: HOME SUMMARY */}
        {activeTab === 'home' && (
          <div className="dashboard-tab-home fade-in">
            {/* Stats Cards */}
            <div className="stats-grid-mobile">
              <div className="stat-card-mob blue-border">
                <span className="card-label">Active Dispatches</span>
                <span className="card-val">{activeTripsCount}</span>
              </div>
              <div className="stat-card-mob orange-border">
                <span className="card-label">Pending Lorry</span>
                <span className="card-val">{pendingAssignmentCount}</span>
              </div>
              <div className="stat-card-mob green-border" style={{ gridColumn: 'span 2' }}>
                <span className="card-label">Active Registered Fleet</span>
                <span className="card-val" style={{ color: 'var(--success)' }}>{onlineDrivers.length} Lorries Online</span>
              </div>
            </div>

            <div className="info-block-large">
              <h4>Logistics Marketplace</h4>
              <p>Review and secure newly posted freight requests from enterprise shippers.</p>
              <button className="primary-btn flex-btn" onClick={() => setActiveTab('market')}>
                <Compass size={16} /> Open Load Board
              </button>
            </div>

            {/* List of my loads */}
            <div className="active-shipments-preview">
              <h4 className="card-label" style={{ marginBottom: '8px' }}>Active Bids</h4>
              {myLoads.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No secured bids.</div>
              ) : (
                myLoads.slice(0, 3).map(ship => (
                  <div key={ship.id} className="shipment-mini-card blue-hover" onClick={() => { setSelectedLoad(ship); setActiveTab('trips'); }}>
                    <div className="mini-card-header">
                      <span className="ship-id">#{ship.id}</span>
                      <span className={`status-badge ${ship.status}`}>{ship.status}</span>
                    </div>
                    <div className="mini-card-body">
                      <p style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span>{ship.pickupDistrict}</span>
                        <ArrowRight size={10} className="text-muted" />
                        <span>{ship.dropDistrict}</span>
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: LOAD BOARD MARKETPLACE */}
        {activeTab === 'market' && (
          <div className="dashboard-tab-market fade-in">
            <h3>Load Board</h3>
            <p className="step-desc">Secure industrial shipping orders directly from regional shippers.</p>

            {marketLoads.length === 0 ? (
              <div className="empty-tracker-box" style={{ padding: '40px 16px' }}>
                <h4>No Loads Available</h4>
                <p>Freight board backlog is currently clear.</p>
              </div>
            ) : (
              marketLoads.map(load => (
                <div key={load.id} className="market-load-card fade-in">
                  <div className="load-card-header">
                    <span className="load-badge">freight load</span>
                    <span className="load-id">#{load.id}</span>
                  </div>
                  
                  <div className="load-route-box">
                    <div className="point-item-market">
                      <span className="bullet">●</span>
                      <span><b>Origin:</b> {load.pickupDistrict}, {load.pickupState}</span>
                    </div>
                    <div className="point-item-market">
                      <span className="bullet orange">●</span>
                      <span><b>Destination:</b> {load.dropDistrict}, {load.dropState}</span>
                    </div>
                  </div>

                  <div className="load-specs-grid">
                    <div>
                      <span>CARGO</span>
                      <p>{load.goodsCategory}</p>
                    </div>
                    <div>
                      <span>WEIGHT</span>
                      <p>{load.goodsWeight}T</p>
                    </div>
                    <div>
                      <span>LORRY</span>
                      <p>{load.truckSize} {load.truckType}</p>
                    </div>
                  </div>

                  <button className="primary-btn full-btn" onClick={() => handleAcceptLoad(load.id)} disabled={loading}>
                    Secure Freight Contract
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: DISPATCH ASSIGNMENT */}
        {activeTab === 'trips' && (
          <div className="dashboard-tab-trips fade-in">
            {!selectedLoad ? (
              <div>
                <h3>Dispatch Fleet Board</h3>
                {myLoads.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No dispatches recorded.</div>
                ) : (
                  myLoads.map(load => (
                    <div key={load.id} className="shipment-detailed-card-mob" onClick={() => setSelectedLoad(load)}>
                      <div className="mob-card-head">
                        <span className="ship-id">#{load.id}</span>
                        <span className={`status-badge ${load.status}`}>{load.status}</span>
                      </div>
                      <div className="mob-card-details">
                        <div className="route-flow">
                          <span>{load.pickupDistrict}</span>
                          <span className="route-arrow">➔</span>
                          <span>{load.dropDistrict}</span>
                        </div>
                        <div className="bottom-meta">
                          {load.driverName ? (
                            <span>Lorry: <b>{load.truckNo} ({load.driverName})</b></span>
                          ) : (
                            <span className="warning-label-mob">⚠️ Awaiting Lorry & Quotation</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="shipment-inspection-mob">
                <button className="text-btn back-btn-mob" onClick={() => setSelectedLoad(null)}>
                  ❮ Return to Backlog
                </button>

                <div className="inspection-card-mob">
                  <div className="insp-head">
                    <h3>Dispatch #{selectedLoad.id}</h3>
                    <span className={`status-badge ${selectedLoad.status}`}>{selectedLoad.status}</span>
                  </div>

                  <div className="route-timeline-mob">
                    <div className="point-item">
                      <span className="dot teal-dot">●</span>
                      <div>
                        <h5>Pickup Origin</h5>
                        <p>{selectedLoad.pickupAddress}</p>
                      </div>
                    </div>
                    <div className="point-item">
                      <span className="dot orange-dot">●</span>
                      <div>
                        <h5>Unloading Terminal</h5>
                        <p>{selectedLoad.dropAddress}</p>
                      </div>
                    </div>
                  </div>

                  {selectedLoad.status === 'WAITING_FOR_DRIVER' ? (
                    <form onSubmit={handleAssignDriver} className="mobile-form fade-in">
                      <h4 style={{ fontSize: '12px', fontWeight: '700', marginBottom: '8px' }}>Assign Fleet & Quote Price</h4>

                      <div className="form-group-mob">
                        <label>Select Lorry Owner & Truck</label>
                        <select 
                          value={driverId}
                          onChange={(e) => setDriverId(e.target.value)}
                          required
                        >
                          <option value="">-- Choose Lorry Owner --</option>
                          {onlineDrivers.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.name} (Lorry: {d.truckNo} - {d.truckSize} {d.truckType})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-row-mob">
                        <div className="form-group-mob">
                          <label>Negotiated Price (GTV)</label>
                          <input 
                            type="number" 
                            value={pricing.finalPrice}
                            onChange={(e) => setPricing({...pricing, finalPrice: e.target.value, commission: Math.floor(e.target.value * 0.01).toString()})}
                            required
                          />
                        </div>
                        <div className="form-group-mob">
                          <label>Advance Payment Payout</label>
                          <input 
                            type="number" 
                            value={pricing.advanceAmount}
                            onChange={(e) => setPricing({...pricing, advanceAmount: e.target.value})}
                            required
                          />
                        </div>
                      </div>

                      <div className="form-group-mob">
                        <label>Platform Commission Capped (1%)</label>
                        <input 
                          type="text" 
                          value={`₹${pricing.commission}`}
                          disabled
                        />
                      </div>

                      <div className="form-group-mob">
                        <label>Expected Target ETA</label>
                        <input 
                          type="datetime-local" 
                          value={pricing.expectedDelivery}
                          onChange={(e) => setPricing({...pricing, expectedDelivery: e.target.value})}
                          required
                        />
                      </div>

                      <button type="submit" className="primary-btn full-btn" disabled={loading}>
                        {loading ? 'Transmitting Assign...' : 'Assign Lorry & Submit Quotation'}
                      </button>
                    </form>
                  ) : (
                    <div className="specs-mob" style={{ marginTop: '16px' }}>
                      <h4 style={{ fontSize: '11px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>Secured Dispatch Details</h4>
                      <p><b>Lorry Owner Name:</b> {selectedLoad.driverName || 'None'}</p>
                      <p><b>Lorry Registration:</b> {selectedLoad.truckNo || 'None'}</p>
                      
                      {selectedLoad.pricing && (
                        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <p><b>Contract Price:</b> ₹{selectedLoad.pricing.finalPrice.toLocaleString()}</p>
                          <p><b>Advance Released:</b> ₹{selectedLoad.pricing.advance.toLocaleString()}</p>
                          <p><b>ETA:</b> {new Date(selectedLoad.pricing.expectedDelivery).toLocaleString()}</p>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Fleet Tracking Map for Started Trips */}
                  {selectedLoad.status === 'STARTED' && (
                    <div style={{ marginTop: '16px', borderRadius: '12px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <LiveMap 
                        progress={simProgress || 0.5} 
                        activeWaypoint={selectedLoad.dropDistrict} 
                        speed={62} 
                        battery={80} 
                        signal="good" 
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: WALLET */}
        {activeTab === 'wallet' && (
          <div className="dashboard-tab-wallet fade-in">
            <h3>Bank Settlement Ledger</h3>
            
            <div className="balance-display-card">
              <span className="bal-lbl">Liquid Capital Balance</span>
              <span className="bal-val">₹{myWallet.balance.toLocaleString()}</span>
            </div>

            <div className="transactions-list-mob">
              <h4>Freight Ledger Logs</h4>
              {myWallet.transactions.length === 0 ? (
                <p className="no-txn-text">No transaction logs recorded.</p>
              ) : (
                myWallet.transactions.map((txn, idx) => (
                  <div key={idx} className="txn-card-mob">
                    <div>
                      <h5>{txn.description}</h5>
                      <span className="txn-date">{new Date(txn.timestamp).toLocaleDateString()}</span>
                    </div>
                    <span className={`txn-amount ${txn.type}`}>
                      {txn.type === 'debit' ? '-' : '+'} ₹{txn.amount.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: PROFILE */}
        {activeTab === 'profile' && (
          <div className="dashboard-tab-profile fade-in">
            <h3>Carrier Profile</h3>
            
            <div className="profile-details-card-mob" style={{ background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', padding: '16px', borderRadius: '12px', marginBottom: '16px', marginTop: '12px' }}>
              <div style={{ borderBottom: '1px solid var(--bg-dark-border)', paddingBottom: '8px', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700' }}>CARRIER DATA</h4>
              </div>
              <div style={{ fontSize: '11px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <p><b>Company:</b> {transportProfile.name}</p>
                <p><b>Proprietor:</b> {transportProfile.owner}</p>
                <p><b>Official Email:</b> {transportProfile.email || 'operations@vrl.in'}</p>
                <p><b>GSTIN:</b> {transportProfile.gst}</p>
                <p><b>PAN:</b> {transportProfile.pan}</p>
                <p><b>Office Address:</b> {transportProfile.officeAddress}</p>
              </div>
            </div>

            <div className="digilocker-card-mob" style={{ background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', padding: '16px', borderRadius: '12px' }}>
              <div style={{ borderBottom: '1px solid var(--bg-dark-border)', paddingBottom: '8px', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '12px', color: 'var(--success)', fontWeight: '700' }}>REGISTRATION DOCS</h4>
              </div>
              
              {myDocs.map(doc => (
                <div key={doc.id} className="locker-doc-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark-inner)', padding: '12px', borderRadius: '8px', border: '1px solid var(--bg-dark-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileText size={18} className="cyan-text" />
                    <div>
                      <h5 style={{ fontSize: '11px', fontWeight: '600' }}>National Freight Permit</h5>
                      <span style={{ fontSize: '9px', color: 'var(--text-muted)' }}>{doc.name}</span>
                    </div>
                  </div>
                  <span className="status-badge-mini approved" style={{ fontSize: '9px', padding: '2px 6px', borderRadius: '4px', fontWeight: '700', background: 'rgba(34,197,94,0.08)', color: '#22c55e' }}>
                    {doc.status.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Nav bar */}
      <div className="dash-bottom-nav">
        <div className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => { setActiveTab('home'); setSelectedLoad(null); }}>
          <Home size={18} />
          <span>Dashboard</span>
        </div>
        <div className={`nav-item ${activeTab === 'market' ? 'active' : ''}`} onClick={() => { setActiveTab('market'); setSelectedLoad(null); }}>
          <Compass size={18} />
          <span>Load Board</span>
        </div>
        <div className={`nav-item ${activeTab === 'trips' ? 'active' : ''}`} onClick={() => { setActiveTab('trips'); setSelectedLoad(null); }}>
          <ClipboardList size={18} />
          <span>Dispatches</span>
        </div>
        <div className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => { setActiveTab('profile'); setSelectedLoad(null); }}>
          <User size={18} />
          <span>Profile</span>
        </div>
      </div>
    </div>
  );
}
