import { getDB, saveDB, logAudit, addNotification } from '../utils/db';

export const authService = {
  sendOTP: async (phone) => {
    // Simulated API call
    await new Promise((resolve) => setTimeout(resolve, 500));
    const db = getDB();
    const user = db.users.find(u => u.phone === phone);
    
    // Simulate OTP generation (always return 123456 for easy testing in demo)
    const mockOTP = '123456';
    logAudit('OTP_SENT', `OTP requested for mobile: ${phone}`, 'GUEST');
    return { success: true, otp: mockOTP, exists: !!user, role: user ? user.role : null };
  },

  verifyOTP: async (phone, otp) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (otp !== '123456') {
      return { success: false, message: 'Invalid OTP transmission code.' };
    }

    const db = getDB();
    let user = db.users.find(u => u.phone === phone);

    if (user) {
      logAudit('LOGIN_SUCCESS', `User logged in: ${user.name} (${user.role})`, user.name);
      return { success: true, user, isFirstLogin: false };
    } else {
      // First login flow - need to complete registration
      return { success: true, user: { phone, role: null, status: 'guest' }, isFirstLogin: true };
    }
  },

  register: async (registrationData) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    const db = getDB();
    const { phone, role, details, documents } = registrationData;

    // Check if phone number already has a user
    if (db.users.find(u => u.phone === phone)) {
      return { success: false, message: 'Phone number already registered.' };
    }

    const userId = `usr_${Date.now()}`;
    const newUser = {
      id: userId,
      phone,
      role,
      name: details.name || details.companyName || details.driverName || 'New User',
      status: 'pending' // KYC Pending by default
    };

    db.users.push(newUser);

    if (role === 'company') {
      const companyId = `co_${Date.now()}`;
      db.companies.push({
        id: companyId,
        userId,
        name: details.companyName,
        gst: details.gst || 'PENDING',
        pan: details.pan || 'PENDING',
        address: details.address,
        owner: details.ownerName || details.name,
        logo: '',
        status: 'pending'
      });
      // Seed files in documents
      db.documents.push({
        id: `doc_${Date.now()}`,
        entityId: companyId,
        type: 'gst',
        name: documents.gstFile || 'gst_doc.pdf',
        status: 'pending'
      });
      addNotification('usr_admin', 'New Company Registered', `New company registration submitted: ${details.companyName}. KYC pending approval.`, 'warning');
    } else if (role === 'transport') {
      const transportId = `tp_${Date.now()}`;
      db.transportPartners.push({
        id: transportId,
        userId,
        name: details.transportCompanyName || details.companyName,
        owner: details.ownerName || details.name,
        officeAddress: details.officeAddress || details.address,
        gst: details.gst || 'PENDING',
        pan: details.pan || 'PENDING',
        trucksCount: parseInt(details.trucksCount) || 0,
        driversCount: parseInt(details.driversCount) || 0
      });
      db.documents.push({
        id: `doc_${Date.now()}`,
        entityId: transportId,
        type: 'gst',
        name: documents.gstFile || 'gst_doc.pdf',
        status: 'pending'
      });
      addNotification('usr_admin', 'New Transport Partner Registered', `New transport partner registration submitted: ${details.transportCompanyName}. KYC pending approval.`, 'warning');
    } else if (role === 'driver') {
      const driverId = `drv_${Date.now()}`;
      db.drivers.push({
        id: driverId,
        userId,
        name: details.driverName || details.name,
        phone,
        aadhar: details.aadhar,
        dl: details.dl,
        dlExpiry: details.dlExpiry,
        currentAddress: details.currentAddress || details.address,
        emergencyContact: details.emergencyContact,
        status: 'pending'
      });
      db.documents.push({
        id: `doc_${Date.now()}_dl`,
        entityId: driverId,
        type: 'dl',
        name: documents.dlFile || 'dl_doc.jpg',
        status: 'pending'
      });
      db.documents.push({
        id: `doc_${Date.now()}_aadhar`,
        entityId: driverId,
        type: 'aadhar',
        name: documents.aadharFile || 'aadhar_doc.jpg',
        status: 'pending'
      });
      addNotification('usr_admin', 'New Driver Registered', `New driver registration submitted: ${details.driverName}. KYC pending approval.`, 'warning');
    }

    // Initialize wallet
    db.wallets.push({
      id: `wal_${role}_${userId}`,
      entityId: role === 'company' ? `co_${userId}` : (role === 'transport' ? `tp_${userId}` : `drv_${userId}`),
      entityType: role,
      balance: 0,
      transactions: []
    });

    saveDB(db);
    logAudit('REGISTRATION_SUBMITTED', `New user registered as ${role}: ${newUser.name}`, newUser.name);

    return { success: true, user: newUser };
  },

  getCurrentProfile: (user) => {
    if (!user) return null;
    const db = getDB();
    if (user.role === 'company') {
      return db.companies.find(c => c.userId === user.id);
    } else if (user.role === 'transport') {
      return db.transportPartners.find(t => t.userId === user.id);
    } else if (user.role === 'driver') {
      return db.drivers.find(d => d.userId === user.id);
    }
    return user;
  }
};
