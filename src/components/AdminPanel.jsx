import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { adminService } from '../services/admin';
import LiveMap from './LiveMap';
import { ShieldCheck, Users, Activity, FileCheck2, Cpu, AlertCircle, Compass, FileText, Check, X } from 'lucide-react';

export default function AdminPanel() {
  const { db, syncDB, triggerToast, simActive, simProgress, simulatedShipmentId } = useApp();
  const [activeSubTab, setActiveSubTab] = useState('kyc'); // 'kyc', 'telemetry', 'analytics', 'audit'
  const [loading, setLoading] = useState(false);

  // Fetch data
  const kycQueue = adminService.getKYCList();
  const analytics = adminService.getAnalytics();
  const logs = adminService.getAuditLogs();

  // Find active simulated shipment tracking data
  const activeShipment = db.shipments.find(s => s.id === simulatedShipmentId);
  const activeTracking = db.tracking.find(t => t.assignmentId === `asg_${simulatedShipmentId}`);

  const handleVerifyKYC = async (id, type, approve) => {
    setLoading(true);
    const res = await adminService.approveKYC(id, type, approve);
    setLoading(false);
    
    if (res.success) {
      triggerToast(approve ? 'KYC Approved' : 'KYC Rejected', `Entity status updated to ${approve ? 'Active' : 'Rejected'}.`, approve ? 'success' : 'danger');
      syncDB();
    }
  };

  // Custom SVG Bar Chart Renderer
  const renderRevenueChart = (data) => {
    const maxVal = Math.max(...data.map(d => d.revenue), 1);
    const chartHeight = 100;
    return (
      <svg viewBox="0 0 320 140" className="svg-chart-admin">
        {/* Y Gridlines */}
        {[0, 0.5, 1].map((ratio, idx) => {
          const y = 20 + (1 - ratio) * chartHeight;
          const valLabel = Math.round(ratio * maxVal / 1000) + 'k';
          return (
            <g key={idx}>
              <line x1="35" y1={y} x2="300" y2={y} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <text x="5" y={y + 3} fill="var(--text-muted)" fontSize="8" fontFamily="var(--font-mono)">{valLabel}</text>
            </g>
          );
        })}
        {/* Bars */}
        {data.map((d, i) => {
          const barHeight = (d.revenue / maxVal) * chartHeight;
          const x = 45 + i * 36;
          const y = 120 - barHeight;
          return (
            <g key={i}>
              <rect 
                x={x} 
                y={y} 
                width="16" 
                height={barHeight} 
                fill={i === data.length - 1 ? 'var(--primary)' : 'rgba(37, 99, 235, 0.3)'} 
                rx="3" 
              />
              <text x={x + 8} y="132" fill="var(--text-secondary)" fontSize="9" textAnchor="middle" fontFamily="var(--font-mono)">{d.month}</text>
            </g>
          );
        })}
        <line x1="35" y1="120" x2="300" y2="120" stroke="var(--bg-dark-border)" strokeWidth="1" />
      </svg>
    );
  };

  return (
    <div className="admin-panel-container fade-in">
      {/* Admin Panel Top Stats Dashboard */}
      <div className="admin-dashboard-stats-row">
        <div className="admin-stat-card">
          <div className="stat-icon-lbl">
            <Users size={14} className="blue-text" />
            <span>shippers</span>
          </div>
          <h3>{analytics.stats.companiesCount}</h3>
        </div>
        <div className="admin-stat-card">
          <div className="stat-icon-lbl">
            <Users size={14} className="cyan-text" />
            <span>carriers</span>
          </div>
          <h3>{analytics.stats.transportsCount}</h3>
        </div>
        <div className="admin-stat-card">
          <div className="stat-icon-lbl">
            <Activity size={14} className="green-text" />
            <span>active fleet</span>
          </div>
          <h3>{analytics.stats.onlineDrivers} <span className="lbl-mini">/ {analytics.stats.driversCount}</span></h3>
        </div>
        <div className="admin-stat-card">
          <div className="stat-icon-lbl">
            <FileCheck2 size={14} className="purple-text" />
            <span>total gtv</span>
          </div>
          <h3>₹{analytics.stats.totalGTV.toLocaleString()}</h3>
        </div>
        <div className="admin-stat-card">
          <div className="stat-icon-lbl">
            <Cpu size={14} className="orange-text" />
            <span>revenue (1%)</span>
          </div>
          <h3>₹{analytics.stats.platformCommission.toLocaleString()}</h3>
        </div>
      </div>

      {/* Grid: Menu Navigation + Workspace view */}
      <div className="admin-workspace-grid">
        {/* Workspace Menu Tabs */}
        <div className="admin-workspace-menu">
          <button className={`menu-btn ${activeSubTab === 'kyc' ? 'active' : ''}`} onClick={() => setActiveSubTab('kyc')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><ShieldCheck size={14} /> KYC Queue</span>
            {kycQueue.length > 0 && <span className="badge-alert-dot">{kycQueue.length}</span>}
          </button>
          <button className={`menu-btn ${activeSubTab === 'telemetry' ? 'active' : ''}`} onClick={() => setActiveSubTab('telemetry')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Compass size={14} /> Live Telemetry</span>
          </button>
          <button className={`menu-btn ${activeSubTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveSubTab('analytics')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><Activity size={14} /> Market Intelligence</span>
          </button>
          <button className={`menu-btn ${activeSubTab === 'audit' ? 'active' : ''}`} onClick={() => setActiveSubTab('audit')}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><FileText size={14} /> Audit Trail</span>
          </button>
        </div>

        {/* Workspace Content Pane */}
        <div className="admin-workspace-content">
          
          {/* 1. KYC VERIFICATION LIST */}
          {activeSubTab === 'kyc' && (
            <div className="workspace-tab-kyc fade-in">
              <h3>KYC Verifications Queue</h3>
              <p className="subtitle">Audit legal company identities, vehicle registration records, and driver licenses.</p>

              {kycQueue.length === 0 ? (
                <div className="empty-kyc-callout">
                  <ShieldCheck size={40} className="green-text" style={{ margin: '0 auto 12px' }} />
                  <h4>KYC Backlog Clear</h4>
                  <p>All registered shippers and Lorry Owner DL records are approved and verified.</p>
                </div>
              ) : (
                <div className="kyc-list-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {kycQueue.map(item => (
                    <div key={item.id} className="kyc-approval-card fade-in">
                      <div className="kyc-card-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className={`role-badge ${item.type}`}>{item.type === 'driver' ? 'LORRY OWNER' : item.type.toUpperCase()}</span>
                          <h4 style={{ fontSize: '13px', fontWeight: '700' }}>{item.name}</h4>
                        </div>
                        <span style={{ fontSize: '9px', fontWeight: '700', color: 'var(--warning)', background: 'var(--warning-glow)', padding: '2px 6px', borderRadius: '4px' }}>AWAITING AUDIT</span>
                      </div>

                      <div className="kyc-card-body">
                        {item.type === 'company' && (
                          <div className="kyc-details-grid">
                            <p><b>Legal Name:</b> {item.details.name}</p>
                            <p><b>GSTIN:</b> {item.details.gst}</p>
                            <p><b>PAN:</b> {item.details.pan}</p>
                            <p><b>Director:</b> {item.details.owner}</p>
                            <p style={{ gridColumn: 'span 2' }}><b>HQ Address:</b> {item.details.address}</p>
                          </div>
                        )}

                        {item.type === 'driver' && (
                          <div className="kyc-details-grid">
                            <p><b>Owner Legal Name:</b> {item.details.name}</p>
                            <p><b>DL License:</b> {item.details.dl}</p>
                            <p><b>Aadhaar ID:</b> {item.details.aadhar}</p>
                            <p><b>Lorry Number:</b> {item.details.truckNo}</p>
                            <p><b>Lorry Config:</b> {item.details.truckSize} {item.details.truckType}</p>
                            <p><b>Emergency Phone:</b> {item.details.emergencyContact}</p>
                          </div>
                        )}

                        {/* Documents File Preview */}
                        <div className="kyc-docs-preview-row">
                          <h5>Submitted Attachments</h5>
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {item.documents.map(doc => (
                              <div key={doc.id} className="mock-file-card">
                                <FileText size={12} className="blue-text" />
                                <span>{doc.name}</span>
                                <span className="file-status">{doc.status.toUpperCase()}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="kyc-card-footer">
                        <button 
                          className="primary-btn green-bg inline-btn" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                          onClick={() => handleVerifyKYC(item.id, item.type, true)} 
                          disabled={loading}
                        >
                          <Check size={12} /> APPROVE KYC
                        </button>
                        <button 
                          className="secondary-btn red-border inline-btn" 
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                          onClick={() => handleVerifyKYC(item.id, item.type, false)} 
                          disabled={loading}
                        >
                          <X size={12} /> REJECT KYC
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. LIVE GPS TELEMETRY & ROUTE MAP */}
          {activeSubTab === 'telemetry' && (
            <div className="workspace-tab-telemetry fade-in" style={{ height: '100%' }}>
              <h3>Live Fleet Telemetry</h3>
              <p className="subtitle">Real-time GPS coordinates stream, network latency, and dashboard speed tracking.</p>

              <div className="telemetry-workspace-split">
                <div className="tel-map-side">
                  <LiveMap 
                    progress={simProgress}
                    activeWaypoint={activeTracking ? activeTracking.waypoint : 'Not Started'}
                    speed={activeTracking ? activeTracking.speed : 0}
                    battery={activeTracking ? activeTracking.battery : 100}
                    signal={activeTracking ? activeTracking.networkStatus : 'good'}
                  />
                </div>

                <div className="tel-logs-side">
                  <h4 style={{ fontSize: '11px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>GPS Telemetry Feed</h4>
                  
                  {simActive && activeShipment ? (
                    <div className="gps-activity-log-wrapper">
                      <div className="active-tracker-badge">
                        <span>🛰️ ACTIVE DISPATCH TRACKER #{activeShipment.id}</span>
                        <p>{activeShipment.companyName} ➔ {activeShipment.transportName}</p>
                      </div>
                      
                      <div className="gps-live-ping-feed">
                        <div className="ping-log-row animate-pulse">
                          <span className="ping-time">{new Date().toLocaleTimeString()}</span>
                          <span>PING OK: Lat {activeTracking?.latitude.toFixed(4)}, Lng {activeTracking?.longitude.toFixed(4)}</span>
                        </div>
                        <div className="ping-log-row">
                          <span>Target Landmark:</span> <b>{activeTracking?.waypoint}</b>
                        </div>
                        <div className="ping-log-row">
                          <span>Lorry Registration:</span> <b>{activeShipment.truckNo}</b>
                        </div>
                        <div className="ping-log-row">
                          <span>Dispatch Velocity:</span> <b>{activeTracking?.speed} km/h</b>
                        </div>
                        <div className="ping-log-row">
                          <span>Telemetry Heading:</span> <b>{activeTracking?.heading}° N</b>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="empty-tracker-box">
                      <AlertCircle className="orange-text" size={32} style={{ margin: '0 auto 12px' }} />
                      <h4>No Active Telemetry Streams</h4>
                      <p>Start a highway journey inside the **Lorry Driver** HUD panel to initiate active GPS streams.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. BUSINESS ANALYTICS */}
          {activeSubTab === 'analytics' && (
            <div className="workspace-tab-analytics fade-in">
              <h3>Market Intelligence Panel</h3>
              <p className="subtitle">Track platform Gross Transaction Value (GTV) and dispatches.</p>

              <div className="analytics-charts-grid">
                <div className="analytics-chart-box">
                  <h4>Platform Payout Trend (GTV Volume)</h4>
                  {renderRevenueChart(analytics.charts.revenueTrend)}
                </div>

                <div className="analytics-chart-box">
                  <h4>AI Insights Engine</h4>
                  
                  <div className="ai-stats-list">
                    <div className="ai-stat-row">
                      <span>Platform Commission Rate</span>
                      <b className="cyan-text">1.0% Flat Fee</b>
                    </div>
                    <div className="ai-stat-row">
                      <span>Predictive Delay Accuracy</span>
                      <b className="green-text">98.2% Accurate</b>
                    </div>
                    <div className="ai-stat-row">
                      <span>NH-48 Traffic Density Index</span>
                      <b className="orange-text">MODERATE (Surat-Mumbai)</b>
                    </div>
                    <div className="ai-stat-row">
                      <span>Fleet Contract SLA Rate</span>
                      <b className="green-text">99.4% On-Time</b>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. AUDIT LOGS */}
          {activeSubTab === 'audit' && (
            <div className="workspace-tab-audit fade-in">
              <h3>Security Audit Trail</h3>
              <p className="subtitle">Immutable ledger documenting every console authentication, dispatch quotation, and payload release.</p>

              <div className="audit-table-wrapper">
                <table className="audit-table">
                  <thead>
                    <tr>
                      <th>Timestamp</th>
                      <th>Operator</th>
                      <th>Action</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, idx) => (
                      <tr key={log.id || idx}>
                        <td className="time-col">{new Date(log.timestamp).toLocaleTimeString()}</td>
                        <td style={{ fontWeight: '600' }}>{log.user}</td>
                        <td className="action-col"><span className={`action-tag ${log.action}`}>{log.action}</span></td>
                        <td style={{ color: 'var(--text-secondary)' }}>{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
