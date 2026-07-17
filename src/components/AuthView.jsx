import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { authService } from '../services/auth';
import { ShieldCheck, ArrowLeft, Upload, HelpCircle, Check, MapPin } from 'lucide-react';

export default function AuthView() {
  const { 
    emulatorRole, 
    setEmulatorRole, 
    setEmulatorScreen, 
    setEmulatorUser, 
    triggerToast,
    setDemoStep
  } = useApp();

  const [authStep, setAuthStep] = useState('login'); // 'login', 'register_step1', 'register_step2', 'register_step3'
  
  // Login states
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  // Registration states
  const [selectedRole, setSelectedRole] = useState(emulatorRole || 'company');
  const [companyDetails, setCompanyDetails] = useState({ companyName: '', email: '', gst: '', address: '', ownerName: '' });
  const [transportDetails, setTransportDetails] = useState({ transportCompanyName: '', ownerName: '', gst: '', officeAddress: '', trucksCount: '', driversCount: '' });
  
  // Consolidated Lorry Owner + Lorry details
  const [driverDetails, setDriverDetails] = useState({ 
    driverName: '', email: '', dl: '', dob: '', currentAddress: '', emergencyContact: '',
    truckNo: '', truckType: 'Container', truckSize: '32 Ft', bodyType: 'Closed Body'
  });
  
  const [mfaCode, setMfaCode] = useState(['', '', '', '', '', '']);
  const [uploadedFile, setUploadedFile] = useState(null);

  // Auto-fill helper
  const autoFillDemoCreds = (roleType) => {
    if (roleType === 'company') {
      setPhone('9876543210');
      setOtp('123456');
    } else if (roleType === 'transport') {
      setPhone('8765432109');
      setOtp('123456');
    } else if (roleType === 'driver') {
      setPhone('7654321098');
      setOtp('123456');
    }
    setOtpSent(true);
    triggerToast('Demo Payout Loaded', 'OTP auto-filled. Click Verify to authenticate.', 'info');
  };

  const handleSendOTP = async (e) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      triggerToast('Incorrect Entry', 'Please supply a valid 10-digit mobile number.', 'danger');
      return;
    }
    setLoading(true);
    const res = await authService.sendOTP(phone);
    setLoading(false);
    if (res.success) {
      setOtpSent(true);
      setOtp('123456');
      triggerToast('OTP Transmitted', 'Demo code is auto-filled (123456).', 'success');
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      triggerToast('Incorrect Entry', 'MFA verification requires 6 digits.', 'danger');
      return;
    }
    setLoading(true);
    const res = await authService.verifyOTP(phone, otp);
    setLoading(false);

    if (res.success) {
      if (res.isFirstLogin) {
        setAuthStep('register_step1');
        triggerToast('Profile Incomplete', 'Create your role credentials to register.', 'warning');
      } else {
        setEmulatorUser(res.user);
        setEmulatorRole(res.user.role);
        setEmulatorScreen('dashboard');
        
        if (res.user.role === 'company') setDemoStep(2);
        if (res.user.role === 'transport') setDemoStep(3);
        if (res.user.role === 'driver') setDemoStep(6);
      }
    } else {
      triggerToast('Authentication Refused', res.message, 'danger');
    }
  };

  const handleRegisterStep1 = () => {
    setAuthStep('register_step2');
  };

  const handleRegisterStep2 = () => {
    setAuthStep('register_step3');
  };

  const handleMfaChange = (value, index) => {
    if (isNaN(Number(value))) return;
    const newCode = [...mfaCode];
    newCode[index] = value.slice(-1);
    setMfaCode(newCode);

    if (value && index < 5) {
      const nextInput = document.getElementById(`mfa-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file.name);
      triggerToast('File Received', `${file.name} saved to secure temp storage.`, 'success');
    }
  };

  const handleFinalizeRegistration = async () => {
    setLoading(true);
    const details = selectedRole === 'company' 
      ? companyDetails 
      : (selectedRole === 'transport' ? transportDetails : driverDetails);

    const res = await authService.register({
      phone,
      role: selectedRole,
      details,
      documents: { gstFile: uploadedFile || 'doc_upload.pdf', dlFile: uploadedFile || 'dl_upload.jpg', aadharFile: uploadedFile || 'aadhar_upload.jpg' }
    });
    setLoading(false);

    if (res.success) {
      setEmulatorUser(res.user);
      setEmulatorRole(res.user.role);
      setEmulatorScreen('dashboard');
      setDemoStep(1);
      triggerToast('Registration Lodged', 'Profile submitted. KYC approval pending review.', 'warning');
    } else {
      triggerToast('Failed', res.message, 'danger');
    }
  };

  const goBack = () => {
    if (authStep === 'register_step3') setAuthStep('register_step2');
    else if (authStep === 'register_step2') setAuthStep('register_step1');
    else if (authStep === 'register_step1') setAuthStep('login');
    else {
      setEmulatorScreen('landing');
    }
  };

  return (
    <div className="auth-view fade-in">
      {/* 1. LOGIN SCREEN WITH INDIA MAP */}
      {authStep === 'login' && (
        <div className="login-screen-v2">
          <div className="login-header-section">
            <div className="telemetry-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="left-meta" style={{ display: 'flex', alignItems: 'center' }}>
                <img src="/logo_text.png" alt="Sanvahan" style={{ height: '22px', objectFit: 'contain' }} />
              </div>
              <div className="right-telemetry">
                <span>Active Loads: <b>12,482</b></span>
              </div>
            </div>
            <div className="india-map-neon-container">
              <svg viewBox="0 0 400 450" className="neon-map-svg">
                <path d="M160,20 Q180,60 200,80 T250,90 T280,70 T310,120 T350,150 T310,210 T300,280 T260,320 T240,360 T220,420 L200,430 L180,410 L150,380 L140,340 L100,320 L70,300 L50,250 L60,210 L50,170 L70,120 L100,100 L120,70 L140,40 Z" fill="none" stroke="rgba(37, 99, 235, 0.12)" strokeWidth="2" strokeDasharray="3 3" />
                <path d="M160,20 L160,40 L140,50 L130,80 L100,90 L90,110 L100,140 L70,180 L60,200 L70,220 L60,240 L80,260 L90,290 L110,310 L140,310 L150,340 L170,360 L180,390 L195,410 L200,420 L205,405 L215,385 L235,360 L230,345 L245,310 L260,290 L265,270 L275,250 L285,225 L290,210 L300,200 L320,185 L325,160 L345,145 L320,130 L305,100 L285,100 L280,80 L250,75 L230,60 L220,50 L200,35 L190,30 Z" fill="none" stroke="#2563eb" strokeWidth="1.5" className="glow-path-india" />
                <circle cx="160" cy="200" r="5" fill="#2563eb" />
                <circle cx="210" cy="290" r="5" fill="#2563eb" />
                <path d="M160,200 Q180,245 210,290" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 5" />
              </svg>
              <div className="uptime-badge">
                <span>✦</span> Uptime 99.998%
              </div>
            </div>
            <div className="login-banner">
              <h2>Operational Terminal</h2>
              <p>Authorize credentials to access command telemetry.</p>
            </div>
          </div>

          <div className="login-tabs">
            <div className="tab">OTP SECURITY ACCESS</div>
          </div>

          <div className="login-form-container">
            <form onSubmit={otpSent ? handleLogin : handleSendOTP} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="input-group">
                <label>Registered Phone Number</label>
                <div className="phone-input-wrapper">
                  <span className="country-code">+91</span>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="Enter 10-digit number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={otpSent}
                  />
                </div>
              </div>

              {otpSent && (
                <div className="input-group fade-in">
                  <label>MFA Verification Code</label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="Enter 6-digit OTP code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                  <span className="helper-text">OTP automatically generated for testing</span>
                </div>
              )}

              <button type="submit" className="primary-btn login-btn" disabled={loading}>
                {loading ? 'Validating...' : (otpSent ? 'Verify OTP & Connect' : 'Request OTP Code')}
              </button>
            </form>

            <div className="demo-fill-assist">
              <span className="assist-title">Simulator Autofills:</span>
              <div className="assist-chips">
                <button className="chip" onClick={() => autoFillDemoCreds('company')}>Company</button>
                <button className="chip" onClick={() => autoFillDemoCreds('transport')}>Carrier</button>
                <button className="chip" onClick={() => autoFillDemoCreds('driver')}>Lorry Owner</button>
              </div>
            </div>

            <div className="new-operator-link">
              New to the system? <span onClick={() => setAuthStep('register_step1')}>Register Profile</span>
            </div>

            <div className="auth-footer-links">
              <span>Security Protocols</span>
              <span>•</span>
              <span>Encrypted Feed</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. REGISTRATION WIZARD */}
      {authStep !== 'login' && (
        <div className="register-wizard-container">
          <div className="wizard-header">
            <div className="header-meta">
              <ArrowLeft className="back-icon" onClick={goBack} size={18} />
              <div className="wizard-logo">
                <ShieldCheck size={16} className="shield-icon" />
                <span>SANVAHAN REGISTRATION</span>
              </div>
              <HelpCircle size={16} className="help-icon" />
            </div>

            <div className="wizard-steps-indicator">
              <div className={`step-ind ${authStep === 'register_step1' ? 'active' : 'completed'}`}>
                <span className="step-no">STEP 1</span>
                <span className="step-label">ROLE TYPE</span>
              </div>
              <div className={`step-ind ${authStep === 'register_step2' ? 'active' : authStep === 'register_step3' ? 'completed' : ''}`}>
                <span className="step-no">STEP 2</span>
                <span className="step-label">DETAILS</span>
              </div>
              <div className={`step-ind ${authStep === 'register_step3' ? 'active' : ''}`}>
                <span className="step-no">STEP 3</span>
                <span className="step-label">SECURITY</span>
              </div>
            </div>
          </div>

          <div className="wizard-body">
            {/* STEP 1: ROLE SELECTION */}
            {authStep === 'register_step1' && (
              <div className="wizard-step1 fade-in">
                <h2>Select Profile Scope</h2>
                <p className="step-desc">Establish your functional interface within the logistics network.</p>

                <div className="wizard-role-options">
                  <div className={`role-opt ${selectedRole === 'company' ? 'selected' : ''}`} onClick={() => setSelectedRole('company')}>
                    <div className="role-opt-left">
                      <div className="opt-icon-box">🏢</div>
                      <div>
                        <h4>Enterprise Company</h4>
                        <p>Post industrial loads & verify routes</p>
                      </div>
                    </div>
                    <div className="opt-checkbox">{selectedRole === 'company' && <Check size={10} />}</div>
                  </div>

                  <div className={`role-opt ${selectedRole === 'transport' ? 'selected' : ''}`} onClick={() => setSelectedRole('transport')}>
                    <div className="role-opt-left">
                      <div className="opt-icon-box">🚚</div>
                      <div>
                        <h4>Transport Partner</h4>
                        <p>Accept corporate dispatches & optimize fleet</p>
                      </div>
                    </div>
                    <div className="opt-checkbox">{selectedRole === 'transport' && <Check size={10} />}</div>
                  </div>

                  <div className={`role-opt ${selectedRole === 'driver' ? 'selected' : ''}`} onClick={() => setSelectedRole('driver')}>
                    <div className="role-opt-left">
                      <div className="opt-icon-box">🚗</div>
                      <div>
                        <h4>Lorry Owner / Driver</h4>
                        <p>Direct owner-operator load execution</p>
                      </div>
                    </div>
                    <div className="opt-checkbox">{selectedRole === 'driver' && <Check size={10} />}</div>
                  </div>
                </div>

                <button className="primary-btn wizard-btn" onClick={handleRegisterStep1}>
                  Continue to Details ➔
                </button>
              </div>
            )}

            {/* STEP 2: PROFILE DETAILS */}
            {authStep === 'register_step2' && (
              <div className="wizard-step2 fade-in">
                <h2>{selectedRole === 'driver' ? 'Lorry Owner' : selectedRole.toUpperCase()} PROFILE</h2>
                <p className="step-desc">Provide register legal details for KYC audit verification.</p>

                {selectedRole === 'company' && (
                  <div className="wizard-form">
                    <div className="wiz-input-group">
                      <label>Legal Company Name</label>
                      <input 
                        type="text" 
                        placeholder="Enter full legal company name" 
                        value={companyDetails.companyName}
                        onChange={(e) => setCompanyDetails({...companyDetails, companyName: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Official Email</label>
                      <input 
                        type="email" 
                        placeholder="Enter official email" 
                        value={companyDetails.email}
                        onChange={(e) => setCompanyDetails({...companyDetails, email: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>GSTIN / Tax ID</label>
                      <input 
                        type="text" 
                        placeholder="Enter GSTIN Number" 
                        value={companyDetails.gst}
                        onChange={(e) => setCompanyDetails({...companyDetails, gst: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Registered Address</label>
                      <textarea 
                        rows={2}
                        placeholder="Registered business address" 
                        value={companyDetails.address}
                        onChange={(e) => setCompanyDetails({...companyDetails, address: e.target.value})}
                      />
                    </div>
                  </div>
                )}

                {selectedRole === 'transport' && (
                  <div className="wizard-form">
                    <div className="wiz-input-group">
                      <label>Transport Name (Legal)</label>
                      <input 
                        type="text" 
                        placeholder="Enter legal transport name" 
                        value={transportDetails.transportCompanyName}
                        onChange={(e) => setTransportDetails({...transportDetails, transportCompanyName: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Authorized Director Name</label>
                      <input 
                        type="text" 
                        placeholder="Enter legal owner name" 
                        value={transportDetails.ownerName}
                        onChange={(e) => setTransportDetails({...transportDetails, ownerName: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Transport GSTIN</label>
                      <input 
                        type="text" 
                        placeholder="Enter GSTIN Number" 
                        value={transportDetails.gst}
                        onChange={(e) => setTransportDetails({...transportDetails, gst: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Estimated Fleet Size</label>
                      <input 
                        type="number" 
                        placeholder="Number of trucks owned" 
                        value={transportDetails.trucksCount}
                        onChange={(e) => setTransportDetails({...transportDetails, trucksCount: e.target.value})}
                      />
                    </div>
                  </div>
                )}

                {selectedRole === 'driver' && (
                  <div className="wizard-form" style={{ maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
                    <div className="wiz-input-group">
                      <label>Lorry Owner Full Name</label>
                      <input 
                        type="text" 
                        placeholder="Enter name as on Aadhaar" 
                        value={driverDetails.driverName}
                        onChange={(e) => setDriverDetails({...driverDetails, driverName: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Email Address</label>
                      <input 
                        type="email" 
                        placeholder="Enter communication email" 
                        value={driverDetails.email}
                        onChange={(e) => setDriverDetails({...driverDetails, email: e.target.value})}
                      />
                    </div>
                    <div className="wiz-input-group">
                      <label>Driver License (DL)</label>
                      <input 
                        type="text" 
                        placeholder="Enter DL License Number" 
                        value={driverDetails.dl}
                        onChange={(e) => setDriverDetails({...driverDetails, dl: e.target.value})}
                      />
                    </div>
                    
                    <div className="wiz-input-group">
                      <label>Lorry Plate Number (RC No)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. MH 43 AL 9876" 
                        value={driverDetails.truckNo}
                        onChange={(e) => setDriverDetails({...driverDetails, truckNo: e.target.value})}
                      />
                    </div>

                    <div className="form-row-mob">
                      <div className="wiz-input-group" style={{ flex: 1 }}>
                        <label>Lorry Type</label>
                        <select 
                          value={driverDetails.truckType} 
                          onChange={(e) => setDriverDetails({...driverDetails, truckType: e.target.value})}
                          style={{ width: '100%', background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', color: 'white', padding: '10px', borderRadius: '8px', fontSize: '12px' }}
                        >
                          <option>Container</option>
                          <option>Open Body</option>
                          <option>Trailer</option>
                        </select>
                      </div>
                      <div className="wiz-input-group" style={{ flex: 1 }}>
                        <label>Lorry Size</label>
                        <select 
                          value={driverDetails.truckSize} 
                          onChange={(e) => setDriverDetails({...driverDetails, truckSize: e.target.value})}
                          style={{ width: '100%', background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', color: 'white', padding: '10px', borderRadius: '8px', fontSize: '12px' }}
                        >
                          <option>20 Ft</option>
                          <option>32 Ft</option>
                          <option>40 Ft</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <button className="primary-btn wizard-btn" style={{ marginTop: '16px' }} onClick={handleRegisterStep2}>
                  Continue to Verification ➔
                </button>
              </div>
            )}

            {/* STEP 3: KYC UPLOAD & MFA */}
            {authStep === 'register_step3' && (
              <div className="wizard-step3 fade-in">
                <h2>Security Credentials</h2>
                <p className="step-desc">Establish transmission security parameters for this connection.</p>

                <div className="mfa-section">
                  <div className="mfa-label">
                    <span>MFA TRANSMISSION KEYS</span>
                    <span className="phone-hl">+91 (***) ***-8981</span>
                  </div>
                  <label className="sub-label">Enter the 6-digit session security code</label>
                  <div className="mfa-inputs">
                    {mfaCode.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`mfa-${idx}`}
                        type="text"
                        maxLength={1}
                        className="mfa-box"
                        value={digit}
                        onChange={(e) => handleMfaChange(e.target.value, idx)}
                      />
                    ))}
                  </div>
                  <div className="mfa-meta">
                    <span>MFA Expires in: <b className="orange-text">02:45</b></span>
                    <span className="resend-pulse-btn">Resend Pulse</span>
                  </div>
                </div>

                <div className="kyc-upload-section">
                  <label className="section-title">
                    <span>SUBMIT GOVERNMENT KYC CERTIFICATE</span>
                    <span className="req-tag">REQUIRED</span>
                  </label>
                  
                  <div className="upload-dropzone">
                    <input 
                      type="file" 
                      id="kyc-file-input" 
                      style={{ display: 'none' }} 
                      onChange={handleFileUpload}
                    />
                    <label htmlFor="kyc-file-input" className="dropzone-label">
                      <Upload size={28} className="upload-icon" />
                      <h4>Drag & drop government file</h4>
                      <p>Accepts Aadhaar, GSTIN, DL (Max 10MB)</p>
                    </label>
                  </div>

                  {uploadedFile && (
                    <div className="uploaded-file-tag">
                      ✓ Document Attached: <b>{uploadedFile}</b>
                    </div>
                  )}
                </div>

                <button className="primary-btn wizard-btn" onClick={handleFinalizeRegistration} disabled={loading}>
                  {loading ? 'Finalizing...' : 'Finalize Profile Activation'}
                </button>
              </div>
            )}
          </div>

          <div className="wizard-footer">
            <p>© 2026 SANVAHAN SECURITY PROTOCOL. ENCRYPTED TELEMETRY.</p>
            <div className="footer-links">
              <span>SUPPORT</span>
              <span>•</span>
              <span>COMPLIANCE</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
