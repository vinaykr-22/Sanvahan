import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { getDB, saveDB, logAudit, addNotification } from '../utils/db';
import { gpsRoute, getRouteCoordinate } from '../data/gpsRoute';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [dbState, setDbState] = useState(getDB());
  const [currentUser, setCurrentUser] = useState(null); // Sidebar visual focus user or app user
  const [activeTab, setActiveTab] = useState('landing'); // landing, dashboard, analytics, logs, settings
  
  // Emulator Specific States
  const [emulatorRole, setEmulatorRole] = useState(null); // 'company', 'transport', 'driver', 'admin'
  const [emulatorUser, setEmulatorUser] = useState(null); // Active user profile in emulator
  const [emulatorScreen, setEmulatorScreen] = useState('landing'); // landing, auth, register, kyc_wizard, dashboard, active_trip, wallet, post_shipment, load_market, driver_assign, pod_upload
  
  // Interactive Guided Demo script states
  const [demoStep, setDemoStep] = useState(1); // 1: Login, 2: Post, 3: Accept, 4: Assign, 5: Approve, 6: Driver Journey, 7: POD, 8: Complete
  const [showDemoScript, setShowDemoScript] = useState(true);

  // GPS Simulation variables
  const [simActive, setSimActive] = useState(false);
  const [simProgress, setSimProgress] = useState(0); // 0 to 1
  const [simSpeedMultiplier, setSimSpeedMultiplier] = useState(1); // 1x, 2x, 5x, 10x
  const [simulatedShipmentId, setSimulatedShipmentId] = useState(null);
  
  // Toast notifications state
  const [toasts, setToasts] = useState([]);

  const simTimerRef = useRef(null);

  // Sync DB helper
  const syncDB = () => {
    setDbState(getDB());
  };

  // Helper to trigger toast notifications in bottom right
  const triggerToast = (title, message, type = 'info') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter(t => t.id !== id));
    }, 6000);
  };

  // Reset database to default seed state
  const resetDatabase = () => {
    localStorage.removeItem('sanvahan_db_prod_v2');
    const freshDB = getDB();
    setDbState(freshDB);
    setCurrentUser(null);
    setActiveTab('landing');
    setEmulatorRole(null);
    setEmulatorUser(null);
    setEmulatorScreen('landing');
    setDemoStep(1);
    setSimActive(false);
    setSimProgress(0);
    setSimulatedShipmentId(null);
    triggerToast('Database Reset', 'Simulated database has been restored to default demo state.', 'success');
  };

  // Run GPS loop
  useEffect(() => {
    if (simActive && simulatedShipmentId) {
      const intervalDuration = 3000 / simSpeedMultiplier;
      
      simTimerRef.current = setInterval(() => {
        setSimProgress((prev) => {
          const next = prev + 0.05; // 20 steps to complete
          if (next >= 1.0) {
            clearInterval(simTimerRef.current);
            setSimActive(false);
            
            // Auto update shipment status to DELIVERED
            const db = getDB();
            const shipment = db.shipments.find(s => s.id === simulatedShipmentId);
            const assignment = db.assignments.find(a => a.shipmentId === simulatedShipmentId);
            
            if (shipment) {
              shipment.status = 'DELIVERED';
              
              // Upload mock POD info automatically on complete
              shipment.pod = {
                podUrl: 'pod_mumbai_receipt.pdf',
                invoiceUrl: 'invoice_released.pdf',
                signature: 'R. K. Nair (Warehouse Lead)',
                uploadedAt: new Date().toISOString(),
                photos: ['delivery_rear_gate.jpg']
              };
              
              if (assignment) {
                assignment.status = 'delivered_pending_verification';
              }
              
              db.auditLogs.unshift({
                id: `aud_${Date.now()}`,
                timestamp: new Date().toISOString(),
                action: 'TRIP_ARRIVED',
                details: `Driver reached JNPT Logistics Warehouse (Mumbai). Mock POD automatically uploaded.`,
                user: shipment.driverName || 'Driver'
              });
              
              // Notify company and transport
              const coUser = db.users.find(u => u.role === 'company');
              if (coUser) {
                db.notifications.unshift({
                  id: `nt_arr_${Date.now()}`,
                  userId: coUser.id,
                  title: 'Shipment Delivered',
                  message: `Driver has arrived at Mumbai and uploaded POD for #${simulatedShipmentId}. Verify to settle.`,
                  type: 'warning',
                  isRead: false,
                  timestamp: new Date().toISOString()
                });
              }

              const tpUser = db.users.find(u => u.role === 'transport');
              if (tpUser) {
                db.notifications.unshift({
                  id: `nt_arr_tp_${Date.now()}`,
                  userId: tpUser.id,
                  title: 'Trip Arrived',
                  message: `Driver Rajesh reached Mumbai for trip #${simulatedShipmentId}. Awaiting company payout.`,
                  type: 'success',
                  isRead: false,
                  timestamp: new Date().toISOString()
                });
              }

              saveDB(db);
              syncDB();
              triggerToast('Destination Reached', `Trip #${simulatedShipmentId} reached Mumbai. POD uploaded!`, 'success');
              
              // Advance demo step to POD Verification
              if (demoStep === 6) {
                setDemoStep(7);
              }
            }
            return 1.0;
          }

          // In progress: Update GPS coordinates
          const coord = getRouteCoordinate(next);
          const db = getDB();
          
          // Find assignment
          const assignment = db.assignments.find(a => a.shipmentId === simulatedShipmentId);
          if (assignment) {
            const trkId = `trk_${assignment.id}`;
            // Add tracking point
            const trkIndex = db.tracking.findIndex(t => t.assignmentId === assignment.id);
            const trkObj = {
              id: trkId,
              assignmentId: assignment.id,
              latitude: coord.lat,
              longitude: coord.lng,
              speed: coord.speed,
              heading: coord.heading,
              timestamp: new Date().toISOString(),
              battery: coord.battery,
              networkStatus: coord.networkStatus,
              waypoint: coord.nextWaypoint
            };

            if (trkIndex !== -1) {
              db.tracking[trkIndex] = trkObj;
            } else {
              db.tracking.push(trkObj);
            }

            db.auditLogs.unshift({
              id: `aud_gps_${Date.now()}`,
              timestamp: new Date().toISOString(),
              action: 'GPS_TELEMETRY',
              details: `GPS position ping. Near ${coord.currentWaypoint}. Speed: ${coord.speed} km/h, Signal: ${coord.networkStatus}, Batt: ${coord.battery}%`,
              user: 'GPS_RECEIVER'
            });

            saveDB(db);
            syncDB();
            
            // Periodically toast waypoint transitions
            if (Math.round(next * 100) % 20 === 0) {
              triggerToast('GPS Ping', `Truck is passing through ${coord.currentWaypoint}. Speed: ${coord.speed}km/h.`, 'info');
            }
          }

          return next;
        });
      }, intervalDuration);
    } else {
      if (simTimerRef.current) {
        clearInterval(simTimerRef.current);
      }
    }

    return () => {
      if (simTimerRef.current) clearInterval(simTimerRef.current);
    };
  }, [simActive, simulatedShipmentId, simSpeedMultiplier]);

  // Fast forward trigger
  const fastForwardTrip = () => {
    if (!simulatedShipmentId) return;
    setSimSpeedMultiplier(5);
    setSimActive(true);
    triggerToast('Time Warp Activated', 'GPS simulation speed boosted to 5x speed!', 'warning');
  };

  // Toggle GPS Tracking
  const toggleGpsTracking = () => {
    if (!simulatedShipmentId) {
      // Pick first active shipment
      const active = dbState.shipments.find(s => s.status === 'STARTED');
      if (active) {
        setSimulatedShipmentId(active.id);
      } else {
        triggerToast('No Active Trip', 'Post, accept, and start a shipment first to track.', 'danger');
        return;
      }
    }
    setSimActive(!simActive);
    triggerToast(simActive ? 'Simulation Paused' : 'Simulation Started', simActive ? 'Live GPS feeds paused.' : 'Live vehicle telemetry flowing.', 'info');
  };

  return (
    <AppContext.Provider value={{
      db: dbState,
      syncDB,
      currentUser,
      setCurrentUser,
      activeTab,
      setActiveTab,
      
      // Emulator
      emulatorRole,
      setEmulatorRole,
      emulatorUser,
      setEmulatorUser,
      emulatorScreen,
      setEmulatorScreen,
      
      // Demo Script
      demoStep,
      setDemoStep,
      showDemoScript,
      setShowDemoScript,
      
      // GPS Sim
      simActive,
      setSimActive,
      simProgress,
      setSimProgress,
      simSpeedMultiplier,
      setSimSpeedMultiplier,
      simulatedShipmentId,
      setSimulatedShipmentId,
      fastForwardTrip,
      toggleGpsTracking,

      // Toast alerts
      toasts,
      triggerToast,

      // Reset
      resetDatabase
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
export { gpsRoute };
