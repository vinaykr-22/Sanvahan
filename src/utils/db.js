const DB_KEY = 'sanvahan_db_prod_v2';

const seedData = {
  users: [
    { id: 'usr_admin', phone: '9999999999', role: 'admin', name: 'Super Admin', status: 'active' },
    { id: 'usr_company', phone: '9876543210', role: 'company', name: 'Adani Logistics Div', status: 'active' },
    { id: 'usr_transport', phone: '8765432109', role: 'transport', name: 'VRL Logistics Ltd', status: 'active' },
    { id: 'usr_driver_1', phone: '7654321098', role: 'driver', name: 'Rajesh Kumar (Lorry Owner)', status: 'active' },
    { id: 'usr_driver_2', phone: '6543210987', role: 'driver', name: 'Baldev Singh (Lorry Owner)', status: 'pending' }
  ],
  companies: [
    {
      id: 'co_adani',
      userId: 'usr_company',
      name: 'Adani Logistics Div',
      gst: '24AAAAC1234C1Z5',
      pan: 'AAAAC1234C',
      address: 'Adani House, Shantigram, SG Highway, Ahmedabad - 382421',
      owner: 'Gautam Adani',
      logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?w=100&auto=format&fit=crop&q=60',
      status: 'active'
    }
  ],
  transportPartners: [
    {
      id: 'tp_vrl',
      userId: 'usr_transport',
      name: 'VRL Logistics Ltd',
      owner: 'Vijay Sankeshwar',
      officeAddress: 'VRL House, Giriraj Annexe, Hubballi - 580029',
      gst: '29AAACV5678D2Z1',
      pan: 'AACV5678D',
      trucksCount: 15,
      driversCount: 12
    }
  ],
  drivers: [
    {
      id: 'drv_rajesh',
      userId: 'usr_driver_1',
      name: 'Rajesh Kumar',
      phone: '7654321098',
      aadhar: '123456789012',
      dl: 'DL1420210098765',
      dlExpiry: '2031-10-15',
      currentAddress: 'Sector 15, Gurgaon, Haryana',
      emergencyContact: 'Sita Devi - 9988776655',
      status: 'active',
      truckNo: 'HR 55 AJ 4210',
      truckType: 'Trailer / Flatbed',
      truckSize: '40 Ft',
      bodyType: 'Open Body'
    },
    {
      id: 'drv_baldev',
      userId: 'usr_driver_2',
      name: 'Baldev Singh',
      phone: '6543210987',
      aadhar: '987654321098',
      dl: 'PB0220190012345',
      dlExpiry: '2029-05-20',
      currentAddress: 'GT Road, Ludhiana, Punjab',
      emergencyContact: 'Gurpreet Kaur - 8877665544',
      status: 'pending',
      truckNo: 'PB 10 CK 8976',
      truckType: 'Container',
      truckSize: '32 Ft',
      bodyType: 'Closed Body'
    }
  ],
  shipments: [
    {
      id: 'ship_101',
      companyId: 'co_adani',
      companyName: 'Adani Logistics Div',
      pickupState: 'Gujarat',
      pickupDistrict: 'Ahmedabad',
      pickupAddress: 'Adani ICD, Khodiyar, Ahmedabad',
      dropState: 'Maharashtra',
      dropDistrict: 'Mumbai',
      dropAddress: 'JNPT Port, Nhava Sheva, Navi Mumbai',
      goodsCategory: 'Industrial Machinery',
      goodsValue: 4500000,
      goodsWeight: 14.5,
      truckType: 'Trailer / Flatbed',
      truckSize: '40 Ft',
      bodyType: 'Open Body',
      pickupDate: '2026-07-12',
      pickupTime: '10:00',
      specialInstructions: 'Handle with care. Needs double lashing.',
      status: 'OPEN',
      datePosted: '2026-07-10T12:00:00Z'
    },
    {
      id: 'ship_102',
      companyId: 'co_adani',
      companyName: 'Adani Logistics Div',
      pickupState: 'Gujarat',
      pickupDistrict: 'Mehsana',
      pickupAddress: 'Adani Solar Plant, Kadi Road, Mehsana',
      dropState: 'Rajasthan',
      dropDistrict: 'Jodhpur',
      dropAddress: 'Solar Farm Project Site, Bhadla, Jodhpur',
      goodsCategory: 'Solar Panels',
      goodsValue: 7500000,
      goodsWeight: 9.0,
      truckType: 'Container',
      truckSize: '32 Ft',
      bodyType: 'Closed Body',
      pickupDate: '2026-07-11',
      pickupTime: '08:00',
      specialInstructions: 'Waterproof container required.',
      status: 'COMPLETED',
      datePosted: '2026-07-08T09:00:00Z'
    }
  ],
  assignments: [
    {
      id: 'asg_102',
      shipmentId: 'ship_102',
      transportId: 'tp_vrl',
      driverId: 'drv_rajesh',
      finalPrice: 65000,
      advanceAmount: 25000,
      balanceAmount: 40000,
      commission: 650,
      expectedDelivery: '2026-07-10T18:00',
      status: 'completed',
      remarks: 'Delivered successfully.'
    }
  ],
  tracking: [
    {
      id: 'trk_102',
      assignmentId: 'asg_102',
      latitude: 26.2389,
      longitude: 73.0243,
      speed: 0,
      heading: 0,
      timestamp: '2026-07-10T11:00:00Z',
      battery: 88,
      networkStatus: 'good'
    }
  ],
  notifications: [
    { id: 'nt_1', userId: 'usr_company', title: 'Shipment Posted', message: 'Your shipment #ship_101 has been posted successfully.', type: 'info', isRead: false, timestamp: '2026-07-10T12:00:00Z' },
    { id: 'nt_2', userId: 'usr_company', title: 'Trip Completed', message: 'Shipment #ship_102 has been successfully delivered and completed.', type: 'success', isRead: true, timestamp: '2026-07-10T12:00:00Z' }
  ],
  wallets: [
    { id: 'wal_driver_usr_driver_1', entityId: 'drv_rajesh', entityType: 'driver', balance: 14500, transactions: [{ id: 'tx_1', amount: 2500, type: 'credit', description: 'Advance for Trip #ship_102', timestamp: '2026-07-08T12:00:00Z' }] },
    { id: 'wal_transport_usr_transport', entityId: 'tp_vrl', entityType: 'transport', balance: 350000, transactions: [{ id: 'tx_2', amount: 65000, type: 'credit', description: 'Payment for Trip #ship_102', timestamp: '2026-07-10T12:00:00Z' }] }
  ],
  payments: [
    { id: 'pay_1', shipmentId: 'ship_102', payerId: 'co_adani', payeeId: 'tp_vrl', amount: 25000, type: 'advance', status: 'completed', refNo: 'TXN987654321', timestamp: '2026-07-08T12:30:00Z' },
    { id: 'pay_2', shipmentId: 'ship_102', payerId: 'co_adani', payeeId: 'tp_vrl', amount: 40000, type: 'balance', status: 'completed', refNo: 'TXN987654322', timestamp: '2026-07-10T12:00:00Z' }
  ],
  documents: [
    { id: 'doc_co_gst', entityId: 'co_adani', type: 'gst', name: 'gst_cert.pdf', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },
    { id: 'doc_tp_gst', entityId: 'tp_vrl', type: 'gst', name: 'vrl_gst.pdf', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },
    
    // Seeded Driver DigiLocker documents (Rajesh - Verified)
    { id: 'doc_drv_dl', entityId: 'drv_rajesh', type: 'dl', name: 'driving_license.jpg', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },
    { id: 'doc_drv_aadhar', entityId: 'drv_rajesh', type: 'aadhar', name: 'aadhar_card.jpg', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },
    { id: 'doc_drv_rc', entityId: 'drv_rajesh', type: 'rc', name: 'lorry_rc_book.pdf', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },
    { id: 'doc_drv_ins', entityId: 'drv_rajesh', type: 'insurance', name: 'lorry_insurance.pdf', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },
    { id: 'doc_drv_fit', entityId: 'drv_rajesh', type: 'fitness', name: 'vehicle_fitness.pdf', status: 'expired', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' }, // expired, warning!
    { id: 'doc_drv_prm', entityId: 'drv_rajesh', type: 'permit', name: 'national_permit.pdf', status: 'approved', verifiedBy: 'usr_admin', verifiedAt: '2026-07-10T10:00:00Z' },

    // Seeded Driver Baldev (Pending verification)
    { id: 'doc_drv_baldev_dl', entityId: 'drv_baldev', type: 'dl', name: 'dl_pb_baldev.jpg', status: 'pending', verifiedBy: null, verifiedAt: null },
    { id: 'doc_drv_baldev_aadhar', entityId: 'drv_baldev', type: 'aadhar', name: 'aadhar_baldev.jpg', status: 'pending', verifiedBy: null, verifiedAt: null },
    { id: 'doc_drv_baldev_rc', entityId: 'drv_baldev', type: 'rc', name: 'rc_baldev.pdf', status: 'pending', verifiedBy: null, verifiedAt: null }
  ],
  auditLogs: [
    { id: 'aud_1', timestamp: '2026-07-10T10:00:00Z', action: 'SYSTEM_INIT', details: 'Database initialized with consolidated Lorry Owner profiles and DigiLocker documents', user: 'SYSTEM' }
  ],
  settings: [
    { id: 'st_1', key: 'platform_commission_pct', value: '1' },
    { id: 'st_2', key: 'auto_assign_retry_limit', value: '3' }
  ]
};

export const getDB = () => {
  const data = localStorage.getItem(DB_KEY);
  if (!data) {
    localStorage.setItem(DB_KEY, JSON.stringify(seedData));
    return seedData;
  }
  return JSON.parse(data);
};

export const saveDB = (db) => {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
};

export const logAudit = (action, details, user) => {
  const db = getDB();
  const newLog = {
    id: `aud_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    timestamp: new Date().toISOString(),
    action,
    details,
    user
  };
  db.auditLogs.unshift(newLog);
  if (db.auditLogs.length > 500) {
    db.auditLogs.pop();
  }
  saveDB(db);
  return newLog;
};

export const addNotification = (userId, title, message, type = 'info') => {
  const db = getDB();
  const newNotification = {
    id: `nt_${Date.now()}`,
    userId,
    title,
    message,
    type,
    isRead: false,
    timestamp: new Date().toISOString()
  };
  db.notifications.unshift(newNotification);
  saveDB(db);
  return newNotification;
};
