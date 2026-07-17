import React from 'react';
import { useApp } from '../contexts/AppContext';
import { Clock, Landmark, Info, MapPin } from 'lucide-react';

export default function InspectorPanel() {
  const { db, simulatedShipmentId, simProgress, simActive } = useApp();

  const activeShipment = db.shipments.find(s => s.id === simulatedShipmentId) || db.shipments[0];
  const activeTracking = db.tracking.find(t => t.assignmentId === `asg_${activeShipment?.id}`);

  if (!activeShipment) {
    return (
      <div className="inspector-panelempty">
        <Info size={32} className="cyan-text" style={{ margin: '0 auto 12px' }} />
        <h4>No Cargo Selected</h4>
        <p>Post a shipment or select one in the emulator to view operational telemetry.</p>
      </div>
    );
  }

  return (
    <div className="inspector-panel-container fade-in">
      <div className="inspector-header">
        <span className="insp-label">freight metadata inspector</span>
        <h3>Cargo #{activeShipment.id}</h3>
        <span className={`status-badge-insp ${activeShipment.status}`}>
          {activeShipment.status}
        </span>
      </div>

      <div className="inspector-scroll-area">
        {/* SECTION 1: ROUTE PARAMETERS */}
        <div className="inspector-section">
          <h4><MapPin size={12} className="blue-text" /> Route Milestones</h4>
          <div className="route-details-box">
            <div className="route-point">
              <span className="route-dot start">●</span>
              <div>
                <h5>Origin Location</h5>
                <p className="loc-addr">{activeShipment.pickupAddress}</p>
                <p className="loc-dist">{activeShipment.pickupDistrict}, {activeShipment.pickupState}</p>
              </div>
            </div>
            <div className="route-point">
              <span className="route-dot end">●</span>
              <div>
                <h5>Destination Location</h5>
                <p className="loc-addr">{activeShipment.dropAddress}</p>
                <p className="loc-dist">{activeShipment.dropDistrict}, {activeShipment.dropState}</p>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: PHYSICAL CARGO SPECS */}
        <div className="inspector-section">
          <h4>📦 Cargo Specifications</h4>
          <div className="specs-table-insp">
            <div className="spec-row">
              <span>Goods Category</span>
              <b>{activeShipment.goodsCategory}</b>
            </div>
            <div className="spec-row">
              <span>Gross Payload</span>
              <b>{activeShipment.goodsWeight} Tons</b>
            </div>
            <div className="spec-row">
              <span>Commercial Value</span>
              <b>₹{activeShipment.goodsValue.toLocaleString()}</b>
            </div>
            <div className="spec-row">
              <span>Lorry Specs Required</span>
              <b>{activeShipment.truckSize} {activeShipment.truckType}</b>
            </div>
          </div>
        </div>

        {/* SECTION 3: FINANCIAL AGREEMENT LEDGER */}
        <div className="inspector-section">
          <h4><Landmark size={12} className="green-text" /> Payout Escrow Ledger</h4>
          {activeShipment.pricing && activeShipment.pricing.finalPrice > 0 ? (
            <div className="financials-box-insp">
              <div className="f-row-insp highlight-row">
                <span>Contract Value (GTV)</span>
                <b>₹{activeShipment.pricing.finalPrice.toLocaleString()}</b>
              </div>
              <div className="f-row-insp">
                <span>Advance Paid (40%)</span>
                <b>₹{activeShipment.pricing.advance.toLocaleString()}</b>
              </div>
              <div className="f-row-insp">
                <span>Balance Payable on POD</span>
                <b>₹{activeShipment.pricing.balance.toLocaleString()}</b>
              </div>
              <div className="f-row-insp border-top">
                <span>Platform Commission Fee (1%)</span>
                <b className="orange-text">₹{activeShipment.pricing.commission.toLocaleString()}</b>
              </div>
              <div className="f-row-insp">
                <span>Lorry Owner Net Payout (70%)</span>
                <b className="green-text">₹{Math.floor(activeShipment.pricing.finalPrice * 0.7).toLocaleString()}</b>
              </div>
            </div>
          ) : (
            <p className="no-financials-msg">
              Financial ledger parameters will initialize once a Transport Partner accepts this load.
            </p>
          )}
        </div>

        {/* SECTION 4: STATE MACHINE TIMELINE */}
        <div className="inspector-section">
          <h4><Clock size={12} className="purple-text" /> Dispatch Workflow Timeline</h4>
          <div className="stepper-timeline">
            {[
              { label: 'Post Cargo Order', key: 'OPEN', active: true },
              { label: 'Carrier Accepted Bid', key: 'WAITING_FOR_DRIVER', active: ['WAITING_FOR_DRIVER', 'WAITING_FOR_DRIVER_ACCEPT', 'APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED', 'COMPLETED'].includes(activeShipment.status) },
              { label: 'Lorry Assigned', key: 'WAITING_FOR_DRIVER_ACCEPT', active: ['WAITING_FOR_DRIVER_ACCEPT', 'APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED', 'COMPLETED'].includes(activeShipment.status) },
              { label: 'Contract Approved & Advance Payout', key: 'APPROVED', active: ['APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED', 'COMPLETED'].includes(activeShipment.status) },
              { label: 'In Transit (Live GPS Tracking)', key: 'STARTED', active: ['STARTED', 'DELIVERED', 'COMPLETED'].includes(activeShipment.status) },
              { label: 'POD Uploaded', key: 'DELIVERED', active: ['DELIVERED', 'COMPLETED'].includes(activeShipment.status) },
              { label: 'Balance Payout Settled', key: 'COMPLETED', active: activeShipment.status === 'COMPLETED' }
            ].map((step, idx) => (
              <div key={idx} className={`stepper-node ${step.active ? 'active' : ''}`}>
                <div className="stepper-dot">
                  {step.active ? '✓' : idx + 1}
                </div>
                <div className="stepper-content">
                  <h5>{step.label}</h5>
                  <span className="step-key">{step.key}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 5: REAL-TIME TELEMETRY DATA */}
        {activeShipment.status === 'STARTED' && activeTracking && (
          <div className="inspector-section telemetry-fade">
            <h4>📡 Real-time GPS Telemetry</h4>
            <div className="telemetry-bar-insp">
              <div className="t-row">
                <span>Speedometer</span>
                <b>{activeTracking.speed} km/h</b>
              </div>
              <div className="t-row">
                <span>Lorry Plate</span>
                <b>{activeShipment.truckNo}</b>
              </div>
              <div className="t-row">
                <span>GPS Signal Strength</span>
                <b style={{ color: activeTracking.networkStatus === 'poor' ? 'var(--warning)' : 'var(--success)' }}>
                  {activeTracking.networkStatus.toUpperCase()}
                </b>
              </div>
              <div className="t-row">
                <span>Milestone Landmark</span>
                <b>{activeTracking.waypoint}</b>
              </div>
              <div className="t-row">
                <span>Battery Level</span>
                <b>{activeTracking.battery}%</b>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
