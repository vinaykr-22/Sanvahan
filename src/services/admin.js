import { getDB, saveDB, logAudit, addNotification } from '../utils/db';

export const adminService = {
  getKYCList: () => {
    const db = getDB();
    const list = [];
    
    // Scan drivers
    db.drivers.forEach(d => {
      if (d.status === 'pending') {
        const user = db.users.find(u => u.id === d.userId);
        const docs = db.documents.filter(doc => doc.entityId === d.id);
        list.push({ id: d.id, userId: d.userId, name: d.name, type: 'driver', details: d, documents: docs, status: d.status });
      }
    });

    // Scan companies
    db.companies.forEach(c => {
      if (c.status === 'pending') {
        const user = db.users.find(u => u.id === c.userId);
        const docs = db.documents.filter(doc => doc.entityId === c.id);
        list.push({ id: c.id, userId: c.userId, name: c.name, type: 'company', details: c, documents: docs, status: c.status });
      }
    });

    // Scan transports
    db.transportPartners.forEach(t => {
      const user = db.users.find(u => u.id === t.userId);
      if (user && user.status === 'pending') {
        const docs = db.documents.filter(doc => doc.entityId === t.id);
        list.push({ id: t.id, userId: t.userId, name: t.name, type: 'transport', details: t, documents: docs, status: user.status });
      }
    });

    return list;
  },

  approveKYC: async (id, type, approve) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    let name = 'User';
    let userId = '';

    if (type === 'driver') {
      const driver = db.drivers.find(d => d.id === id);
      if (driver) {
        driver.status = approve ? 'active' : 'rejected';
        name = driver.name;
        userId = driver.userId;
        const user = db.users.find(u => u.id === driver.userId);
        if (user) user.status = approve ? 'active' : 'rejected';
        
        // Update document status
        db.documents.forEach(doc => {
          if (doc.entityId === id) doc.status = approve ? 'approved' : 'rejected';
        });
      }
    } else if (type === 'company') {
      const company = db.companies.find(c => c.id === id);
      if (company) {
        company.status = approve ? 'active' : 'rejected';
        name = company.name;
        userId = company.userId;
        const user = db.users.find(u => u.id === company.userId);
        if (user) user.status = approve ? 'active' : 'rejected';

        db.documents.forEach(doc => {
          if (doc.entityId === id) doc.status = approve ? 'approved' : 'rejected';
        });
      }
    } else if (type === 'transport') {
      const transport = db.transportPartners.find(t => t.id === id);
      if (transport) {
        userId = transport.userId;
        name = transport.name;
        const user = db.users.find(u => u.id === transport.userId);
        if (user) user.status = approve ? 'active' : 'rejected';

        db.documents.forEach(doc => {
          if (doc.entityId === id) doc.status = approve ? 'approved' : 'rejected';
        });
      }
    }

    logAudit('KYC_APPROVAL', `Admin ${approve ? 'APPROVED' : 'REJECTED'} KYC for ${type}: ${name}`, 'Super Admin');
    
    if (userId) {
      addNotification(
        userId,
        approve ? 'KYC Approved! 🎉' : 'KYC Verification Failed',
        approve 
          ? 'Your profile verification is complete. You now have full access to the Sanvahan Logistics platform.' 
          : 'Documents submitted were not clear or invalid. Please re-register or contact support.',
        approve ? 'success' : 'danger'
      );
    }

    saveDB(db);
    return { success: true };
  },

  getAnalytics: () => {
    const db = getDB();
    const companiesCount = db.companies.filter(c => c.status === 'active').length;
    const transportsCount = db.transportPartners.length;
    const driversCount = db.drivers.filter(d => d.status === 'active').length;
    const totalShipments = db.shipments.length;
    const activeShipments = db.shipments.filter(s => ['WAITING_FOR_DRIVER', 'WAITING_FOR_APPROVAL', 'APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED', 'DELIVERED'].includes(s.status)).length;
    const completedShipments = db.shipments.filter(s => s.status === 'COMPLETED').length;
    
    // Revenue calculations (based on assignments finalPrice where status is completed)
    const completedAssignments = db.assignments.filter(a => a.status === 'completed');
    const totalGTV = completedAssignments.reduce((acc, curr) => acc + curr.finalPrice, 0);
    const platformCommission = completedAssignments.reduce((acc, curr) => acc + curr.commission, 0);

    const onlineDrivers = db.drivers.filter(d => d.status === 'active').length; // Mock all active drivers online
    const offlineDrivers = db.drivers.filter(d => d.status === 'pending' || d.status === 'rejected').length;

    // Monthly charts data simulation
    const revenueTrend = [
      { month: 'Jan', revenue: 120000 },
      { month: 'Feb', revenue: 150000 },
      { month: 'Mar', revenue: 210000 },
      { month: 'Apr', revenue: 190000 },
      { month: 'May', revenue: 260000 },
      { month: 'Jun', revenue: 320000 },
      { month: 'Jul', revenue: totalGTV } // Add current run
    ];

    const loadTrend = [
      { day: 'Mon', count: 12 },
      { day: 'Tue', count: 19 },
      { day: 'Wed', count: 15 },
      { day: 'Thu', count: 22 },
      { day: 'Fri', count: 30 },
      { day: 'Sat', count: 18 },
      { day: 'Sun', count: 10 }
    ];

    return {
      stats: {
        companiesCount,
        transportsCount,
        driversCount,
        totalShipments,
        activeShipments,
        completedShipments,
        totalGTV,
        platformCommission,
        onlineDrivers,
        offlineDrivers,
        slaCompletionRate: 98.4,
        averageDeliveryTime: '31.2 hrs'
      },
      charts: {
        revenueTrend,
        loadTrend
      }
    };
  },

  getAuditLogs: () => {
    const db = getDB();
    return db.auditLogs;
  }
};
