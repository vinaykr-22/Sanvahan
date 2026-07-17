import { getDB, saveDB, logAudit, addNotification } from '../utils/db';

export const shipmentService = {
  getShipments: () => {
    const db = getDB();
    return db.shipments;
  },

  postShipment: async (companyId, shipmentData) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    const company = db.companies.find(c => c.id === companyId || c.userId === companyId);
    
    if (!company) {
      return { success: false, message: 'Company profile not found.' };
    }

    if (company.status !== 'active') {
      return { success: false, message: 'Your KYC must be approved before posting loads.' };
    }

    const shipmentId = `ship_${Date.now().toString().slice(-4)}`;
    const newShipment = {
      id: shipmentId,
      companyId: company.id,
      companyName: company.name,
      pickupState: shipmentData.pickupState,
      pickupDistrict: shipmentData.pickupDistrict,
      pickupAddress: shipmentData.pickupAddress,
      dropState: shipmentData.dropState,
      dropDistrict: shipmentData.dropDistrict,
      dropAddress: shipmentData.dropAddress,
      goodsCategory: shipmentData.goodsCategory,
      goodsValue: parseFloat(shipmentData.goodsValue) || 0,
      goodsWeight: parseFloat(shipmentData.goodsWeight) || 0,
      truckType: shipmentData.truckType,
      truckSize: shipmentData.truckSize,
      bodyType: shipmentData.bodyType || 'Open Body',
      pickupDate: shipmentData.pickupDate,
      pickupTime: shipmentData.pickupTime,
      specialInstructions: shipmentData.specialInstructions || '',
      status: 'OPEN',
      datePosted: new Date().toISOString()
    };

    db.shipments.unshift(newShipment);
    saveDB(db);
    
    logAudit('SHIPMENT_POSTED', `Posted shipment ${shipmentId} from ${newShipment.pickupDistrict} to ${newShipment.dropDistrict}`, company.name);
    
    db.users.filter(u => u.role === 'transport' && u.status === 'active').forEach(u => {
      addNotification(u.id, 'New Load Available', `A load of ${newShipment.goodsCategory} (${newShipment.goodsWeight}T) from ${newShipment.pickupDistrict} to ${newShipment.dropDistrict} is available.`, 'info');
    });

    return { success: true, shipment: newShipment };
  },

  acceptLoad: async (transportId, shipmentId) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    const transport = db.transportPartners.find(t => t.id === transportId || t.userId === transportId);
    const shipment = db.shipments.find(s => s.id === shipmentId);

    if (!transport) return { success: false, message: 'Transport partner profile not found.' };
    if (!shipment) return { success: false, message: 'Shipment not found.' };
    if (shipment.status !== 'OPEN') return { success: false, message: 'Shipment is no longer available.' };

    shipment.status = 'WAITING_FOR_DRIVER';
    shipment.transportId = transport.id;
    shipment.transportName = transport.name;

    const assignmentId = `asg_${Date.now().toString().slice(-4)}`;
    db.assignments.push({
      id: assignmentId,
      shipmentId: shipment.id,
      transportId: transport.id,
      driverId: null,
      finalPrice: 0,
      advanceAmount: 0,
      balanceAmount: 0,
      commission: 0,
      expectedDelivery: '',
      status: 'pending_driver_assignment',
      remarks: ''
    });

    saveDB(db);
    logAudit('LOAD_ACCEPTED', `Transport partner ${transport.name} accepted load ${shipmentId}`, transport.name);
    
    const companyUser = db.users.find(u => u.id === shipment.companyId || u.role === 'company');
    if (companyUser) {
      addNotification(companyUser.id, 'Load Accepted', `Your shipment #${shipmentId} has been accepted by ${transport.name}. Assigning driver/lorry.`, 'success');
    }

    return { success: true, shipment };
  },

  assignDriverAndPrice: async (transportId, shipmentId, driverId, pricingData) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    const shipment = db.shipments.find(s => s.id === shipmentId);
    const assignment = db.assignments.find(a => a.shipmentId === shipmentId && a.transportId === transportId);
    const driver = db.drivers.find(d => d.id === driverId);

    if (!assignment || !shipment) return { success: false, message: 'Assignment or shipment details not found.' };
    if (!driver) return { success: false, message: 'Driver/Lorry Owner details not found.' };

    const finalPrice = parseFloat(pricingData.finalPrice) || 0;
    const advanceAmount = parseFloat(pricingData.advanceAmount) || 0;
    const balanceAmount = finalPrice - advanceAmount;
    const commission = parseFloat(pricingData.commission) || (finalPrice * 0.01);

    assignment.driverId = driver.id;
    assignment.finalPrice = finalPrice;
    assignment.advanceAmount = advanceAmount;
    assignment.balanceAmount = balanceAmount;
    assignment.commission = commission;
    assignment.expectedDelivery = pricingData.expectedDelivery;
    assignment.remarks = pricingData.remarks || '';
    assignment.status = 'waiting_driver_acceptance';

    shipment.status = 'WAITING_FOR_DRIVER_ACCEPT';
    shipment.driverId = driver.id;
    shipment.driverName = driver.name;
    shipment.truckNo = driver.truckNo;
    shipment.pricing = { 
      finalPrice, 
      advance: advanceAmount, 
      balance: balanceAmount, 
      commission, 
      expectedDelivery: pricingData.expectedDelivery, 
      remarks: pricingData.remarks 
    };

    saveDB(db);
    logAudit('DRIVER_ASSIGNED', `Lorry Owner ${driver.name} (Vehicle: ${driver.truckNo}) assigned to load ${shipmentId} with quote: ₹${finalPrice}`, shipment.transportName);

    const driverUser = db.users.find(u => u.phone === driver.phone);
    if (driverUser) {
      addNotification(driverUser.id, 'New Trip Assigned', `You have a new trip request from ${shipment.pickupDistrict} to ${shipment.dropDistrict}. Lorry: ${driver.truckNo}.`, 'warning');
    }

    return { success: true, shipment };
  },

  driverAcceptTrip: async (driverId, shipmentId, accept) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    const shipment = db.shipments.find(s => s.id === shipmentId);
    const assignment = db.assignments.find(a => a.shipmentId === shipmentId && a.driverId === driverId);

    if (!shipment || !assignment) return { success: false, message: 'Trip details not found.' };

    const driverUser = db.users.find(u => u.id === shipment.driverId || u.phone === db.drivers.find(d => d.id === driverId)?.phone);
    const driverName = driverUser ? driverUser.name : 'Driver';

    if (accept) {
      // Streamlined: Driver accepts, trip immediately APPROVED (company approval gate skipped!)
      shipment.status = 'APPROVED';
      assignment.status = 'approved';
      logAudit('TRIP_ACCEPTED_BY_DRIVER', `Lorry Owner accepted trip ${shipmentId}. Contract approved automatically, advance released.`, driverName);

      // Trigger payments - release mock advance automatically
      const advanceTxn = {
        id: `pay_${Date.now()}`,
        shipmentId: shipment.id,
        payerId: shipment.companyId,
        payeeId: shipment.transportId,
        amount: shipment.pricing.advance,
        type: 'advance',
        status: 'completed',
        refNo: `TXN${Math.floor(100000000 + Math.random() * 900000000)}`,
        timestamp: new Date().toISOString()
      };
      db.payments.push(advanceTxn);

      // Credit wallet
      const tpWallet = db.wallets.find(w => w.entityId === shipment.transportId);
      if (tpWallet) {
        tpWallet.balance += shipment.pricing.advance;
        tpWallet.transactions.unshift({
          id: `tx_${Date.now()}`,
          amount: shipment.pricing.advance,
          type: 'credit',
          description: `Advance for Trip #${shipment.id} (Auto-Approved)`,
          timestamp: new Date().toISOString()
        });
      }

      // Notify Transport, Driver and Company
      const tpUser = db.users.find(u => u.role === 'transport');
      if (tpUser) {
        addNotification(tpUser.id, 'Trip Approved & Advance Released', `Lorry Owner accepted trip #${shipmentId}. Advance of ₹${shipment.pricing.advance} credited.`, 'success');
      }
      const drvUser = db.users.find(u => u.id === shipment.driverId || u.role === 'driver');
      if (drvUser) {
        addNotification(drvUser.id, 'Trip Approved: Start Loading', `Your trip #${shipmentId} from ${shipment.pickupAddress} is approved. Start journey.`, 'success');
      }
      const coUser = db.users.find(u => u.role === 'company');
      if (coUser) {
        addNotification(coUser.id, 'Trip Confirmed & Scheduled', `Lorry Owner ${driverName} accepted trip #${shipmentId}. Dispatch is now active.`, 'success');
      }
    } else {
      shipment.status = 'WAITING_FOR_DRIVER';
      shipment.driverId = null;
      shipment.driverName = null;
      shipment.truckNo = null;

      assignment.driverId = null;
      assignment.status = 'pending_driver_assignment';

      logAudit('TRIP_REJECTED_BY_DRIVER', `Lorry Owner rejected trip ${shipmentId}. Load returned to market list.`, driverName);

      const tpUser = db.users.find(u => u.role === 'transport');
      if (tpUser) {
        addNotification(tpUser.id, 'Driver Rejected Trip', `Lorry Owner ${driverName} rejected trip #${shipmentId}. Please assign another Lorry Owner.`, 'danger');
      }
    }

    saveDB(db);
    return { success: true, shipment };
  },

  updateDriverStatus: async (driverId, shipmentId, newStatus) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const db = getDB();
    const shipment = db.shipments.find(s => s.id === shipmentId);
    const assignment = db.assignments.find(a => a.shipmentId === shipmentId && a.driverId === driverId);

    if (!shipment || !assignment) return { success: false, message: 'Active trip details not found.' };

    const validStatuses = ['ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED'];
    if (!validStatuses.includes(newStatus)) {
      return { success: false, message: 'Invalid shipment status update.' };
    }

    shipment.status = newStatus;
    
    const driverName = shipment.driverName || 'Driver';
    logAudit('TRIP_STATUS_UPDATE', `Lorry Owner updated status of shipment ${shipmentId} to: ${newStatus}`, driverName);

    const tpUser = db.users.find(u => u.role === 'transport');
    if (tpUser) {
      addNotification(tpUser.id, `Trip Status: ${newStatus}`, `Lorry Owner updated #${shipmentId} status to ${newStatus}.`, 'info');
    }
    const coUser = db.users.find(u => u.role === 'company');
    if (coUser) {
      addNotification(coUser.id, `Trip Status: ${newStatus}`, `Your shipment #${shipmentId} is now ${newStatus}.`, 'info');
    }

    saveDB(db);
    return { success: true, shipment };
  },

  uploadPOD: async (driverId, shipmentId, podData) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    const db = getDB();
    const shipment = db.shipments.find(s => s.id === shipmentId);
    const assignment = db.assignments.find(a => a.shipmentId === shipmentId && a.driverId === driverId);

    if (!shipment || !assignment) return { success: false, message: 'Active trip details not found.' };

    shipment.status = 'DELIVERED';
    shipment.pod = {
      podUrl: podData.podUrl || 'pod_invoice.jpg',
      invoiceUrl: podData.invoiceUrl || 'invoice_doc.jpg',
      signature: podData.signature || 'Receiver Signature',
      uploadedAt: new Date().toISOString(),
      photos: podData.photos || ['truck_destination.jpg']
    };

    logAudit('POD_UPLOADED', `Lorry Owner uploaded POD and signed for trip ${shipmentId}`, shipment.driverName);

    const coUser = db.users.find(u => u.role === 'company');
    if (coUser) {
      addNotification(coUser.id, 'POD Uploaded: Verification Pending', `Lorry Owner has uploaded POD for #${shipmentId}. Review to release balance payment.`, 'warning');
    }
    const tpUser = db.users.find(u => u.role === 'transport');
    if (tpUser) {
      addNotification(tpUser.id, 'POD Uploaded by Lorry Owner', `Lorry Owner uploaded POD documents for #${shipmentId}. Waiting company validation.`, 'success');
    }

    saveDB(db);
    return { success: true, shipment };
  },

  verifyPODAndSettle: async (companyId, shipmentId, approve, remarks = '') => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    const shipment = db.shipments.find(s => s.id === shipmentId);
    const assignment = db.assignments.find(a => a.shipmentId === shipmentId);

    if (!shipment || !assignment) return { success: false, message: 'Shipment details not found.' };

    const companyUser = db.users.find(u => u.id === companyId || u.role === 'company');
    const companyName = companyUser ? companyUser.name : 'Company';

    if (approve) {
      shipment.status = 'COMPLETED';
      assignment.status = 'completed';
      logAudit('TRIP_COMPLETED', `Company approved POD and completed shipment ${shipmentId}`, companyName);

      const balanceTxn = {
        id: `pay_${Date.now()}`,
        shipmentId: shipment.id,
        payerId: shipment.companyId,
        payeeId: shipment.transportId,
        amount: shipment.pricing.balance,
        type: 'balance',
        status: 'completed',
        refNo: `TXN${Math.floor(100000000 + Math.random() * 900000000)}`,
        timestamp: new Date().toISOString()
      };
      db.payments.push(balanceTxn);

      const tpWallet = db.wallets.find(w => w.entityId === shipment.transportId);
      if (tpWallet) {
        tpWallet.balance += shipment.pricing.balance;
        tpWallet.transactions.unshift({
          id: `tx_${Date.now()}`,
          amount: shipment.pricing.balance,
          type: 'credit',
          description: `Balance settlement for Trip #${shipment.id}`,
          timestamp: new Date().toISOString()
        });
      }

      const driverPay = Math.floor(shipment.pricing.finalPrice * 0.7);
      const drvWallet = db.wallets.find(w => w.entityId === shipment.driverId);
      if (drvWallet) {
        drvWallet.balance += driverPay;
        drvWallet.transactions.unshift({
          id: `tx_drv_${Date.now()}`,
          amount: driverPay,
          type: 'credit',
          description: `Payout for Trip #${shipment.id}`,
          timestamp: new Date().toISOString()
        });

        if (tpWallet) {
          tpWallet.balance -= driverPay;
          tpWallet.transactions.unshift({
            id: `tx_tp_pay_drv_${Date.now()}`,
            amount: driverPay,
            type: 'debit',
            description: `Payout to Lorry Owner for Trip #${shipment.id}`,
            timestamp: new Date().toISOString()
          });
        }
      }

      const tpUser = db.users.find(u => u.role === 'transport');
      if (tpUser) {
        addNotification(tpUser.id, 'Trip Completed & Settle Success', `Balance of ₹${shipment.pricing.balance} released. Lorry Owner payout of ₹${driverPay} processed.`, 'success');
      }
      const drvUser = db.users.find(u => u.id === shipment.driverId || u.role === 'driver');
      if (drvUser) {
        addNotification(drvUser.id, 'Payment Received', `Payout of ₹${driverPay} credited to your wallet for Trip #${shipmentId}.`, 'success');
      }
    } else {
      shipment.status = 'DELIVERED';
      shipment.pod.status = 'rejected';
      shipment.pod.remarks = remarks;

      logAudit('POD_REJECTED', `Company rejected POD for trip ${shipmentId}. Remarks: ${remarks}`, companyName);

      const tpUser = db.users.find(u => u.role === 'transport');
      if (tpUser) {
        addNotification(tpUser.id, 'POD Verification Rejected', `POD for #${shipmentId} rejected by Company: ${remarks}. Resubmit documents.`, 'danger');
      }
      const drvUser = db.users.find(u => u.id === shipment.driverId || u.role === 'driver');
      if (drvUser) {
        addNotification(drvUser.id, 'POD Issue - Check Support', `Company flagged an issue with your POD for trip #${shipmentId}.`, 'danger');
      }
    }

    saveDB(db);
    return { success: true, shipment };
  }
};
