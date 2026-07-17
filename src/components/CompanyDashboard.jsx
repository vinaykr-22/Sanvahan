import React, { useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { shipmentService } from '../services/shipment';
import { PlusCircle, List, Wallet, Home, User, CheckCircle2, FileText, MapPin, ArrowRight, ArrowLeft } from 'lucide-react';
import LocationPickerMap from './LocationPickerMap';

const MOCK_INDIA_LOCATIONS = [
  { name: 'Isnapur', district: 'Hyderabad', state: 'Telangana', pincode: '502307', full: 'Isnapur, Hyderabad, Telangana (502307)' },
  { name: 'Indore', district: 'Indore', state: 'Madhya Pradesh', pincode: '452001', full: 'Indore, Madhya Pradesh (452001)' },
  { name: 'Ins Hamla', district: 'Mumbai', state: 'Maharashtra', pincode: '400095', full: 'Ins Hamla, Mumbai, Maharashtra (400095)' },
  { name: 'Hyderabad', district: 'Hyderabad', state: 'Telangana', pincode: '500001', full: 'Hyderabad, Telangana (500001)' },
  { name: 'Ahmedabad Logistics Hub', district: 'Ahmedabad', state: 'Gujarat', pincode: '382421', full: 'Adani Logistics Hub, Khodiyar, Ahmedabad, Gujarat' },
  { name: 'Mumbai Port Trust', district: 'Mumbai', state: 'Maharashtra', pincode: '400707', full: 'Jawaharlal Nehru Port Trust, Nhava Sheva, Mumbai, Maharashtra' },
  { name: 'Bengaluru Logistics Park', district: 'Bengaluru', state: 'Karnataka', pincode: '562123', full: 'Bengaluru, Karnataka (560001)' },
  { name: 'Chennai Port', district: 'Chennai', state: 'Tamil Nadu', pincode: '600001', full: 'Chennai Port, Chennai, Tamil Nadu' },
  { name: 'Delhi Cargo Terminal', district: 'New Delhi', state: 'Delhi', pincode: '110037', full: 'IGI Airport Cargo Terminal, New Delhi, Delhi' },
  { name: 'Kolkata Dock System', district: 'Kolkata', state: 'West Bengal', pincode: '700043', full: 'Kolkata Port Trust, Kolkata, West Bengal' },
  { name: 'Jaipur Transport Nagar', district: 'Jaipur', state: 'Rajasthan', pincode: '302004', full: 'Jaipur Transport Nagar, Rajasthan (302004)' },
  { name: 'Pune MIDC', district: 'Pune', state: 'Maharashtra', pincode: '411018', full: 'Pune MIDC, Pimpri-Chinchwad, Maharashtra' },
  { name: 'Lucknow Transport Nagar', district: 'Lucknow', state: 'Uttar Pradesh', pincode: '226012', full: 'Lucknow Transport Nagar, Uttar Pradesh' },
  { name: 'Kanpur Logistics', district: 'Kanpur', state: 'Uttar Pradesh', pincode: '208001', full: 'Kanpur Central Logistics, Uttar Pradesh' },
  { name: 'Kochi Port', district: 'Kochi', state: 'Kerala', pincode: '682009', full: 'Kochi Port Trust, Kerala' },
  { name: 'Visakhapatnam Port', district: 'Visakhapatnam', state: 'Andhra Pradesh', pincode: '530035', full: 'Visakhapatnam Port, Andhra Pradesh' },
  { name: 'Guwahati Hub', district: 'Guwahati', state: 'Assam', pincode: '781035', full: 'Guwahati Logistics Hub, Assam' },
  { name: 'Ludhiana Dry Port', district: 'Ludhiana', state: 'Punjab', pincode: '141010', full: 'Ludhiana Dry Port, Punjab' }
];

export default function CompanyDashboard() {
  const { db, syncDB, triggerToast, setDemoStep, demoStep } = useApp();
  const [activeTab, setActiveTab] = useState('home'); // 'home', 'post', 'trips', 'wallet', 'profile'
  
  // Post Shipment Form State with Hyderabad defaults matching Screenshot 3
  const [formData, setFormData] = useState({
    pickupState: 'Telangana', pickupDistrict: 'Hyderabad', pickupAddress: 'Hyderabad, Hyderabad, Telangana',
    dropState: '', dropDistrict: '', dropAddress: '',
    goodsCategory: 'Steel', goodsValue: '65000', goodsWeight: '7.5',
    truckType: 'Container', truckSize: '20 Feet', bodyType: 'Container',
    pickupDate: new Date().toISOString().split('T')[0], pickupTime: '09:00', specialInstructions: ''
  });

  const [loading, setLoading] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState(null);

  // Wizard States
  const [wizardStep, setWizardStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [activeSearchField, setActiveSearchField] = useState(null); // 'pickup' or 'drop'
  const [showMapAdjust, setShowMapAdjust] = useState(false);
  const [adjustingField, setAdjustingField] = useState('pickup');
  const [tempMapAddress, setTempMapAddress] = useState('');
  
  const [selectedBodyType, setSelectedBodyType] = useState('Container');
  const [selectedContainerType, setSelectedContainerType] = useState('20 Feet - 7.5 tons');
  const [priceNegotiable, setPriceNegotiable] = useState('Fixed Price');
  const [advanceType, setAdvanceType] = useState('Percentage');
  const [advancePercent, setAdvancePercent] = useState(30);
  const [advanceFixedAmount, setAdvanceFixedAmount] = useState(15000);

  // Stats calculation
  const companyShipments = db.shipments.filter(s => s.companyId === 'co_adani');
  const pendingCount = companyShipments.filter(s => ['OPEN', 'WAITING_FOR_DRIVER', 'WAITING_FOR_DRIVER_ACCEPT'].includes(s.status)).length;
  const transitCount = companyShipments.filter(s => ['APPROVED', 'ARRIVED', 'LOADING', 'LOADED', 'STARTED'].includes(s.status)).length;
  const deliveredCount = companyShipments.filter(s => s.status === 'DELIVERED').length;

  const handlePostShipment = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await shipmentService.postShipment('co_adani', formData);
    setLoading(false);

    if (res.success) {
      triggerToast('Load Dispatched', `Shipment #${res.shipment.id} published to market.`, 'success');
      syncDB();
      setActiveTab('trips');
      
      if (demoStep === 2) {
        setDemoStep(3);
      }
    } else {
      triggerToast('Error', res.message, 'danger');
    }
  };

  const handleSettleShipment = async (shipmentId, approve) => {
    setLoading(true);
    const res = await shipmentService.verifyPODAndSettle('co_adani', shipmentId, approve);
    setLoading(false);

    if (res.success) {
      syncDB();
      setSelectedShipment(null);
      if (approve) {
        triggerToast('Payout Released', 'Balance settled. Trip transaction completed.', 'success');
        if (demoStep === 7) setDemoStep(8);
      } else {
        triggerToast('POD Rejected', 'Disputed flag placed on trip.', 'danger');
      }
    }
  };

  const myWallet = db.wallets.find(w => w.entityId === 'co_adani') || { balance: 0, transactions: [] };
  const companyProfile = db.companies.find(c => c.id === 'co_adani') || {};
  const myDocs = db.documents.filter(doc => doc.entityId === 'co_adani');

  const getSuggestionsList = () => {
    return suggestions;
  };

  const DETAILED_GOOGLE_MAP_LOCATIONS = {
    hyderabad: [
      { name: 'Hyderabad Airport (RGIA), Shamshabad, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500108', shortName: 'Hyderabad Airport (RGIA)', desc: 'Shamshabad, Telangana' },
      { name: 'Hyderabad Railway Station, Nampally, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500001', shortName: 'Hyderabad Railway Station', desc: 'Nampally, Telangana' },
      { name: 'Hyderabad District, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500002', shortName: 'Hyderabad District', desc: 'Telangana' },
      { name: 'Hitech City Tech Park, Madhapur, Hyderabad, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500081', shortName: 'Hitech City Tech Park', desc: 'Madhapur, Telangana' },
      { name: 'Gachibowli Financial District, Hyderabad, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500032', shortName: 'Gachibowli Financial District', desc: 'Hyderabad, Telangana' },
      { name: 'Cherlapally Industrial Area, Hyderabad, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500051', shortName: 'Cherlapally Industrial Area', desc: 'Hyderabad, Telangana' },
      { name: 'Nizampet Metro Station, Hyderabad, Telangana', district: 'Hyderabad', state: 'Telangana', pincode: '500090', shortName: 'Nizampet Metro Station', desc: 'Nizampet Road, Hyderabad' },
      { name: 'Nizampet Road, Bachupally mandal, Medchal-Malkajgiri, Telangana, 500090, India', district: 'Hyderabad', state: 'Telangana', pincode: '500090', shortName: 'Nizampet Road', desc: 'Bachupally mandal, Telangana' },
      { name: 'Nizampet Village, Hyderabad, Telangana, 500090, India', district: 'Hyderabad', state: 'Telangana', pincode: '500090', shortName: 'Nizampet Village', desc: 'Hyderabad, Telangana' }
    ],
    mumbai: [
      { name: 'Jawaharlal Nehru Port Trust (JNPT), Nhava Sheva, Navi Mumbai, Maharashtra', district: 'Mumbai', state: 'Maharashtra', pincode: '400707', shortName: 'Jawaharlal Nehru Port Trust (JNPT)', desc: 'Nhava Sheva, Navi Mumbai' },
      { name: 'Chhatrapati Shivaji Maharaj International Airport (BOM), Andheri, Mumbai, Maharashtra', district: 'Mumbai', state: 'Maharashtra', pincode: '400099', shortName: 'Chhatrapati Shivaji International Airport', desc: 'Andheri, Mumbai, Maharashtra' },
      { name: 'Mumbai Central Railway Station, Tardeo, Mumbai, Maharashtra', district: 'Mumbai', state: 'Maharashtra', pincode: '400008', shortName: 'Mumbai Central Railway Station', desc: 'Tardeo, Mumbai, Maharashtra' },
      { name: 'Bhiwandi Logistics Park, Thane, Maharashtra', district: 'Thane', state: 'Maharashtra', pincode: '421302', shortName: 'Bhiwandi Logistics Park', desc: 'Thane, Maharashtra' },
      { name: 'Kalamboli Steel Market, Navi Mumbai, Maharashtra', district: 'Navi Mumbai', state: 'Maharashtra', pincode: '410218', shortName: 'Kalamboli Steel Market', desc: 'Navi Mumbai, Maharashtra' }
    ],
    ahmedabad: [
      { name: 'Adani Logistics Hub, Khodiyar, Ahmedabad, Gujarat', district: 'Ahmedabad', state: 'Gujarat', pincode: '382421', shortName: 'Adani Logistics Hub', desc: 'Khodiyar, Ahmedabad, Gujarat' },
      { name: 'Sardar Vallabhbhai Patel International Airport (AMD), Hansol, Ahmedabad, Gujarat', district: 'Ahmedabad', state: 'Gujarat', pincode: '380003', shortName: 'Sardar Vallabhbhai Patel Airport (AMD)', desc: 'Hansol, Ahmedabad, Gujarat' },
      { name: 'Kalupur Railway Station, Kalupur, Ahmedabad, Gujarat', district: 'Ahmedabad', state: 'Gujarat', pincode: '380002', shortName: 'Kalupur Railway Station', desc: 'Kalupur, Ahmedabad, Gujarat' },
      { name: 'Sanand Industrial GIDC, Ahmedabad, Gujarat', district: 'Ahmedabad', state: 'Gujarat', pincode: '382110', shortName: 'Sanand Industrial GIDC', desc: 'Ahmedabad, Gujarat' },
      { name: 'Changodar Logistics & Industrial Area, Ahmedabad, Gujarat', district: 'Ahmedabad', state: 'Gujarat', pincode: '382213', shortName: 'Changodar Logistics Hub', desc: 'Ahmedabad, Gujarat' }
    ],
    delhi: [
      { name: 'IGI Airport Cargo Terminal, New Delhi, Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110037', shortName: 'IGI Airport Cargo Terminal', desc: 'New Delhi, Delhi' },
      { name: 'Sanjay Gandhi Transport Nagar, Delhi', district: 'North West Delhi', state: 'Delhi', pincode: '110042', shortName: 'Sanjay Gandhi Transport Nagar', desc: 'Delhi' },
      { name: 'Tughlakabad Inland Container Depot (ICD), New Delhi, Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110020', shortName: 'Inland Container Depot (ICD)', desc: 'Tughlakabad, New Delhi, Delhi' },
      { name: 'New Delhi Railway Station, Connaught Place, New Delhi, Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110001', shortName: 'New Delhi Railway Station', desc: 'Connaught Place, New Delhi, Delhi' }
    ],
    bengaluru: [
      { name: 'Kempegowda International Airport (BLR), Devanahalli, Bengaluru, Karnataka', district: 'Bengaluru', state: 'Karnataka', pincode: '560300', shortName: 'Kempegowda International Airport (BLR)', desc: 'Devanahalli, Bengaluru, Karnataka' },
      { name: 'Nelamangala Logistics Hub, Bengaluru, Karnataka', district: 'Bengaluru', state: 'Karnataka', pincode: '562123', shortName: 'Nelamangala Logistics Hub', desc: 'Bengaluru, Karnataka' },
      { name: 'Peenya Industrial Area, Bengaluru, Karnataka', district: 'Bengaluru', state: 'Karnataka', pincode: '560058', shortName: 'Peenya Industrial Area', desc: 'Bengaluru, Karnataka' },
      { name: 'Whitefield Industrial Area, Bengaluru, Karnataka', district: 'Bengaluru', state: 'Karnataka', pincode: '560066', shortName: 'Whitefield Industrial Area', desc: 'Bengaluru, Karnataka' }
    ],
    chennai: [
      { name: 'Chennai Port Trust, Chennai, Tamil Nadu', district: 'Chennai', state: 'Tamil Nadu', pincode: '600001', shortName: 'Chennai Port Trust', desc: 'Chennai, Tamil Nadu' },
      { name: 'Chennai International Airport Cargo, Meenambakkam, Chennai, Tamil Nadu', district: 'Chennai', state: 'Tamil Nadu', pincode: '600027', shortName: 'Chennai International Airport Cargo', desc: 'Meenambakkam, Chennai, Tamil Nadu' },
      { name: 'Sriperumbudur Industrial Corridor, Chennai, Tamil Nadu', district: 'Kanchipuram', state: 'Tamil Nadu', pincode: '602105', shortName: 'Sriperumbudur Industrial Corridor', desc: 'Chennai, Tamil Nadu' }
    ]
  };

  // Async fetching of suggestions
  React.useEffect(() => {
    const queryLower = searchQuery.toLowerCase().trim();

    if (!queryLower || queryLower.length < 2) {
      setSuggestions([
        { name: 'Delhi Cargo Terminal, New Delhi, Delhi', district: 'New Delhi', state: 'Delhi', pincode: '110037', shortName: 'Delhi Cargo Terminal', desc: 'New Delhi, Delhi' },
        { name: 'Bengaluru Logistics Park, Karnataka', district: 'Bengaluru', state: 'Karnataka', pincode: '562123', shortName: 'Bengaluru Logistics Park', desc: 'Karnataka' },
        { name: 'Mumbai Port Trust, Maharashtra', district: 'Mumbai', state: 'Maharashtra', pincode: '400707', shortName: 'Mumbai Port Trust', desc: 'Maharashtra' },
        { name: 'Chennai Port, Tamil Nadu', district: 'Chennai', state: 'Tamil Nadu', pincode: '600001', shortName: 'Chennai Port', desc: 'Tamil Nadu' }
      ]);
      return;
    }

    const delayDebounceFn = setTimeout(() => {
      // Try Google Places Autocomplete first
      if (window.google && window.google.maps && window.google.maps.places) {
        try {
          const service = new window.google.maps.places.AutocompleteService();
          service.getPlacePredictions({ 
            input: searchQuery, 
            componentRestrictions: { country: 'in' } 
          }, (predictions, status) => {
            if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions && predictions.length > 0) {
              const sugs = predictions.map(p => {
                const mainName = p.structured_formatting.main_text;
                const secondaryName = p.structured_formatting.secondary_text || '';
                return {
                  name: p.description,
                  district: mainName,
                  state: secondaryName.split(',').pop()?.trim() || '',
                  pincode: '',
                  shortName: mainName,
                  desc: secondaryName
                };
              });
              setSuggestions(sugs);
            } else {
              fallbackSearch();
            }
          });
          return;
        } catch (e) {
          console.log('Google autocomplete error, falling back:', e);
        }
      }

      fallbackSearch();
    }, 500);

    const fallbackSearch = () => {
      // Match static detailed Google Map locations globally
      let matchedDetailed = [];
      Object.values(DETAILED_GOOGLE_MAP_LOCATIONS).flat().forEach(loc => {
        const matchText = `${loc.name} ${loc.shortName} ${loc.desc} ${loc.district} ${loc.state}`.toLowerCase();
        if (matchText.includes(queryLower)) {
          matchedDetailed.push(loc);
        }
      });

      if (matchedDetailed.length > 0) {
        setSuggestions(matchedDetailed);
        return;
      }

      fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&countrycodes=in`)
        .then(res => res.json())
        .then(data => {
          if (data && data.length > 0) {
            const newSugs = data.slice(0, 5).map(item => {
              const nameParts = item.display_name.split(',');
              const mainName = nameParts[0];
              const restName = nameParts.slice(1).join(',').trim();
              return {
                name: item.display_name,
                district: mainName,
                state: nameParts.length > 2 ? nameParts[nameParts.length - 2].trim() : '',
                pincode: '',
                shortName: mainName,
                desc: restName
              };
            });
            setSuggestions(newSugs);
          }
        })
        .catch(err => console.log('Autocomplete error:', err));
    };

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const selectSuggestion = (loc) => {
    if (activeSearchField === 'pickup') {
      setFormData({
        ...formData,
        pickupAddress: loc.name,
        pickupDistrict: loc.district,
        pickupState: loc.state
      });
      setAdjustingField('pickup');
      setTempMapAddress(loc.name);
      setShowMapAdjust(true);
    } else {
      setFormData({
        ...formData,
        dropAddress: loc.name,
        dropDistrict: loc.district,
        dropState: loc.state
      });
      setAdjustingField('drop');
      setTempMapAddress(loc.name);
      setShowMapAdjust(true);
    }
    setActiveSearchField(null);
    setShowSuggestions(false);
  };

  const handleUseCurrentLocation = () => {
    const fallbackLocation = () => {
      setFormData({
        ...formData,
        pickupAddress: 'Connaught Place, New Delhi, Delhi (110001)',
        pickupDistrict: 'New Delhi',
        pickupState: 'Delhi'
      });
      triggerToast('Location Defaulted', 'Could not get exact GPS, using New Delhi.', 'warning');
    };

    if (navigator.geolocation) {
      triggerToast('Locating...', 'Fetching GPS coordinates...', 'info');
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            const data = await res.json();
            if (data && data.address) {
              const city = data.address.city || data.address.town || data.address.village || 'Unknown Location';
              const state = data.address.state || '';
              const postcode = data.address.postcode || '';
              const fullAddress = `${city}, ${state} ${postcode}`.trim();
              
              setFormData({
                ...formData,
                pickupAddress: fullAddress,
                pickupDistrict: city,
                pickupState: state
              });
              triggerToast('GPS Location Verified', `${city} linked as loading site.`, 'success');
            } else {
              fallbackLocation();
            }
          } catch (e) {
            fallbackLocation();
          }
        },
        (error) => {
          fallbackLocation();
        }
      );
    } else {
      fallbackLocation();
    }
  };

  return (
    <div className="mobile-dashboard-container">
      {/* Top Brand Nav */}
      <div className="dash-header">
        <div className="header-user">
          <div className="user-avatar">🏢</div>
          <div>
            <h4>Adani Logistics</h4>
            <span className="badge-active">Verified Enterprise</span>
          </div>
        </div>
      </div>

      {/* Main Panel Content */}
      <div className="dash-content-area">
        
        {/* TAB 1: HOME/SUMMARY */}
        {activeTab === 'home' && (
          <div className="dashboard-tab-home fade-in">
            {/* Dashboard Cards Grid */}
            <div className="stats-grid-mobile">
              <div className="stat-card-mob blue-border">
                <span className="card-label">Open Bids</span>
                <span className="card-val">{pendingCount}</span>
              </div>
              <div className="stat-card-mob cyan-border">
                <span className="card-label">In Transit</span>
                <span className="card-val">{transitCount}</span>
              </div>
              <div className="stat-card-mob green-border" style={{ gridColumn: 'span 2' }}>
                <span className="card-label">Deliveries Awaiting Settlement</span>
                <span className="card-val text-green">{deliveredCount}</span>
              </div>
            </div>

            <div className="info-block-large">
              <h4>Create Cargo Request</h4>
              <p>Post industrial freight parameters directly to authorized carrier bidding pools.</p>
              <button className="primary-btn flex-btn" onClick={() => { setActiveTab('post'); setWizardStep(1); }}>
                <PlusCircle size={16} /> Create Dispatch Order
              </button>
            </div>

            {/* List of active loads */}
            <div className="active-shipments-preview">
              <h4 className="card-label" style={{ marginBottom: '8px' }}>Active Dispatches</h4>
              {companyShipments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No shipments recorded.</div>
              ) : (
                companyShipments.slice(0, 3).map(ship => (
                  <div key={ship.id} className="shipment-mini-card" onClick={() => { setSelectedShipment(ship); setActiveTab('trips'); }}>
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

        {/* TAB 2: POST SHIPMENT FORM WIZARD */}
        {activeTab === 'post' && (
          <div className="dashboard-tab-post fade-in">
            {/* WIZARD CONTAINER */}
            <div className="wizard-box-mob">
              
              {/* Wizard Step 1: Locations */}
              {wizardStep === 1 && (
                <div className="wizard-step-pane fade-in" style={{ position: 'relative' }}>
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => { setActiveTab('home'); setWizardStep(1); }} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Enter Loading & Unloading Points</h3>
                  </div>

                  <div className="wiz-form-body">
                    {/* Loading Point */}
                    <div className="wiz-input-group" style={{ marginBottom: '16px', position: 'relative' }}>
                      <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block', fontWeight: '700' }}>Loading Point</label>
                      <div className="input-with-icon-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-dark-inner)', border: '1px solid var(--bg-dark-border)', borderRadius: '10px', padding: '10px 14px' }}>
                        <span style={{ color: '#22c55e', fontSize: '16px' }}>●</span>
                        <input 
                          type="text" 
                          value={activeSearchField === 'pickup' ? searchQuery : formData.pickupAddress}
                          onFocus={() => {
                            setActiveSearchField('pickup');
                            setSearchQuery(formData.pickupAddress || '');
                            setShowSuggestions(true);
                          }}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setFormData({...formData, pickupAddress: e.target.value});
                            setShowSuggestions(true);
                          }}
                          placeholder="Search Loading Point" 
                          style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '13px', flex: 1, outline: 'none' }}
                        />
                        {formData.pickupAddress && (
                          <button type="button" onClick={() => { setFormData({...formData, pickupAddress: '', pickupDistrict: '', pickupState: ''}); setSearchQuery(''); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '14px', cursor: 'pointer' }}>×</button>
                        )}
                      </div>
                      {formData.pickupAddress && activeSearchField !== 'pickup' && (
                        <button 
                          type="button" 
                          onClick={() => {
                            setAdjustingField('pickup');
                            setTempMapAddress(formData.pickupAddress);
                            setShowMapAdjust(true);
                          }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontSize: '11px', fontWeight: '700', cursor: 'pointer', marginTop: '6px', display: 'block', padding: 0 }}
                        >
                          📍 Choose exact pickup point on map
                        </button>
                      )}
                    </div>

                    {/* Unloading Point */}
                    <div className="wiz-input-group" style={{ marginBottom: '16px', position: 'relative' }}>
                      <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px', display: 'block', fontWeight: '700' }}>Enter Unloading Point</label>
                      <div className="input-with-icon-row" style={{ display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-dark-inner)', border: '1px solid var(--bg-dark-border)', borderRadius: '10px', padding: '10px 14px' }}>
                        <span style={{ color: '#ef4444', fontSize: '16px' }}>●</span>
                        <input 
                          type="text" 
                          value={activeSearchField === 'drop' ? searchQuery : formData.dropAddress}
                          onFocus={() => {
                            setActiveSearchField('drop');
                            setSearchQuery(formData.dropAddress || '');
                            setShowSuggestions(true);
                          }}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setFormData({...formData, dropAddress: e.target.value});
                            setShowSuggestions(true);
                          }}
                          placeholder="Enter Unloading Point" 
                          style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '13px', flex: 1, outline: 'none' }}
                        />
                        {formData.dropAddress && (
                          <button type="button" onClick={() => { setFormData({...formData, dropAddress: '', dropDistrict: '', dropState: ''}); setSearchQuery(''); }} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '14px', cursor: 'pointer' }}>×</button>
                        )}
                      </div>
                      {formData.dropAddress && activeSearchField !== 'drop' && (
                        <button 
                          type="button" 
                          onClick={() => {
                            setAdjustingField('drop');
                            setTempMapAddress(formData.dropAddress);
                            setShowMapAdjust(true);
                          }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontSize: '11px', fontWeight: '700', cursor: 'pointer', marginTop: '6px', display: 'block', padding: 0 }}
                        >
                          📍 Choose exact unloading point on map
                        </button>
                      )}
                    </div>

                    {/* Autocomplete Suggestions Box */}
                    {showSuggestions && activeSearchField && (
                      <div className="wiz-suggestions-box" style={{ marginTop: '14px', maxHeight: '220px', overflowY: 'auto', background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', borderRadius: '12px', padding: '8px' }}>
                        <h5 style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', padding: '4px 8px', fontWeight: '700', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          {activeSearchField === 'pickup' ? 'Loading Point Suggestions' : 'Unloading Point Suggestions'}
                        </h5>
                        {getSuggestionsList().map((loc, idx) => (
                          <div 
                            key={idx} 
                            onClick={() => selectSuggestion(loc)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 8px', borderBottom: '1px solid rgba(255,255,255,0.03)', cursor: 'pointer', borderRadius: '6px' }}
                          >
                            <MapPin size={14} style={{ color: 'var(--text-muted)' }} />
                            <div style={{ flex: 1 }}>
                              <h4 style={{ fontSize: '13px', fontWeight: '600', color: '#fff' }}>{loc.shortName || loc.name.split(',')[0]}</h4>
                              <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{loc.desc || loc.name.split(',').slice(1).join(',')}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Current Location Button */}
                    {!activeSearchField && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
                        <button 
                          type="button"
                          className="secondary-btn flex-btn" 
                          onClick={handleUseCurrentLocation}
                          style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--bg-dark-border)', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer' }}
                        >
                          <MapPin size={14} /> Use Current Location (Loading Point)
                        </button>

                        <button 
                          type="button"
                          className="primary-btn"
                          disabled={!formData.pickupAddress || !formData.dropAddress}
                          onClick={() => setWizardStep(2)}
                          style={{ width: '100%', padding: '12px', borderRadius: '10px', fontWeight: '700', fontSize: '12px', border: 'none' }}
                        >
                          CONTINUE
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Map Adjust Overlay Panel */}
              {showMapAdjust && (
                <div className="map-adjust-overlay fade-in" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: '#070a13', zIndex: 500, display: 'flex', flexDirection: 'column', borderRadius: '36px', overflow: 'hidden' }}>
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px', borderBottom: '1px solid var(--bg-dark-border)', background: 'var(--bg-dark-card)' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setShowMapAdjust(false)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <div>
                      <h3 style={{ fontSize: '14px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Confirm Pin on Map</h3>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Drag map to position pin at exact site</span>
                    </div>
                  </div>

                  {/* Interactive Leaflet Map for Location Picking */}
                  <div style={{ flex: 1, display: 'flex', position: 'relative' }}>
                    <LocationPickerMap 
                      address={tempMapAddress} 
                      type={adjustingField} 
                      onLocationChange={(newAddress, city, state) => {
                        setTempMapAddress(newAddress);
                        if (adjustingField === 'pickup') {
                          setFormData(prev => ({...prev, pickupAddress: newAddress, pickupDistrict: city, pickupState: state}));
                        } else {
                          setFormData(prev => ({...prev, dropAddress: newAddress, dropDistrict: city, dropState: state}));
                        }
                      }}
                    />
                  </div>

                  {/* Bins/Details Card */}
                  <div style={{ background: 'var(--bg-dark-card)', padding: '20px', borderTop: '1px solid var(--bg-dark-border)' }}>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '16px' }}>
                      <MapPin size={18} style={{ color: adjustingField === 'pickup' ? '#22c55e' : '#ef4444', marginTop: '3px' }} />
                      <div>
                        <h4 style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>
                          {adjustingField === 'pickup' ? 'Exact Pickup Pin Address' : 'Exact Dropoff Pin Address'}
                        </h4>
                        <p style={{ fontSize: '13px', fontWeight: '700', color: '#fff', marginTop: '4px', lineHeight: '1.4' }}>
                          {tempMapAddress}
                        </p>
                      </div>
                    </div>

                    <button 
                      type="button" 
                      onClick={() => {
                        setShowMapAdjust(false);
                        triggerToast('Pin Confirmed', 'Exact logistics coordinates linked to order.', 'success');
                        if (adjustingField === 'drop') {
                          setWizardStep(2); // Auto advance to Step 2 if dropoff is set!
                        }
                      }}
                      style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'var(--primary)', border: 'none', color: '#fff', fontSize: '13px', fontWeight: '800', cursor: 'pointer' }}
                    >
                      Confirm Pin Location
                    </button>
                  </div>
                </div>
              )}

              {/* Wizard Step 2: Material Type */}
              {wizardStep === 2 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(1)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Select Material Type</h3>
                  </div>

                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>Choose the type of material being transported.</p>

                  <div className="material-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    {[
                      { name: 'Cement', icon: '🧱' },
                      { name: 'Steel', icon: '⛓️' },
                      { name: 'Sand', icon: '🏜️' },
                      { name: 'Machinery', icon: '⚙️' },
                      { name: 'Chemicals', icon: '🧪' },
                      { name: 'Food Grains', icon: '🌾' },
                      { name: 'Fruits & Veg', icon: '🍎' },
                      { name: 'Electronics', icon: '🔌' },
                      { name: 'Other', icon: '📦' }
                    ].map((mat, idx) => (
                      <div 
                        key={idx}
                        onClick={() => {
                          setFormData({...formData, goodsCategory: mat.name});
                          setWizardStep(3); // Advance to truck body selection
                        }}
                        style={{
                          background: formData.goodsCategory === mat.name ? 'var(--primary-glow)' : 'var(--bg-dark-card)',
                          border: formData.goodsCategory === mat.name ? '1px solid var(--primary)' : '1px solid var(--bg-dark-border)',
                          borderRadius: '12px',
                          padding: '16px 8px',
                          textAlign: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <span style={{ fontSize: '24px', display: 'block', marginBottom: '6px' }}>{mat.icon}</span>
                        <span style={{ fontSize: '11px', fontWeight: '600', color: formData.goodsCategory === mat.name ? 'var(--primary)' : '#fff' }}>{mat.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Wizard Step 3: Truck Body Type & Size (Screenshot 2 and 1) */}
              {wizardStep === 3 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(2)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Choose a Body Type</h3>
                  </div>

                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>What type of truck do you require?</p>

                  <div className="body-types-list" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {[
                      { name: 'Open Body', desc: '7-43 tons, Trucks with open body', icon: '🚚' },
                      { name: 'Container', desc: '7.5-30 tons, Closed body trucks', icon: '🚛' },
                      { name: 'LCV Open Body', desc: '2.5-7 tons, Trucks with LCV Open Body', icon: '🛻' },
                      { name: 'LCV Container', desc: '3-7 tons, Trucks with LCV Container', icon: '📦' },
                      { name: 'Trailer Dala Body', desc: '22-43 tons, Trailer trucks with open body', icon: '🚛' },
                      { name: 'Trailer Flat Bed', desc: '16-43 tons, Trucks with flat bed', icon: '🚛' },
                      { name: 'Tanker', desc: '8-36 tons, Trucks with Tankers', icon: '🛢️' },
                      { name: 'Tipper', desc: '9-30 tons, Trucks with Tipper', icon: '🚜' },
                      { name: 'Bulker', desc: '21-30 tons, Trucks with Bulker', icon: '🏢' }
                    ].map((body, idx) => (
                      <div 
                        key={idx}
                        onClick={() => {
                          setFormData({...formData, truckType: body.name, bodyType: body.name});
                          setSelectedBodyType(body.name);
                          if (body.name.includes('Container') || body.name === 'Open Body') {
                            setWizardStep(35); // Container size sub-selector
                          } else {
                            setWizardStep(4);
                          }
                        }}
                        style={{
                          background: 'var(--bg-dark-card)',
                          border: '1px solid var(--bg-dark-border)',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <span style={{ fontSize: '24px' }}>{body.icon}</span>
                        <div style={{ flex: 1 }}>
                          <h4 style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>{body.name}</h4>
                          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{body.desc}</span>
                        </div>
                        <span style={{ color: 'var(--text-muted)' }}>➔</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Wizard Step 3.5: Container Type Sub-Details (Screenshot 1) */}
              {wizardStep === 35 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(3)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <div>
                      <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Select Container type</h3>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>We need some more details from you</span>
                    </div>
                  </div>

                  <div className="container-details-grid" style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '380px', overflowY: 'auto', paddingRight: '4px' }}>
                    {[
                      { size: '19 Feet', cap: '9 tons' },
                      { size: '20 Feet', cap: '7.5 tons' },
                      { size: '22 Feet', cap: '9 tons' },
                      { size: '24 Feet', cap: '9 tons' },
                      { size: '32 Feet Single Axle', cap: '7.5 tons' },
                      { size: '32 Feet Multi Axle', cap: '9 tons' },
                      { size: '32 Feet Triple Axle', cap: '7.5 tons' }
                    ].map((detail, idx) => (
                      <div 
                        key={idx}
                        onClick={() => {
                          setSelectedContainerType(`${detail.size} - ${detail.cap}`);
                          setFormData({
                            ...formData,
                            truckSize: detail.size,
                            goodsWeight: parseFloat(detail.cap).toString()
                          });
                        }}
                        style={{
                          background: 'var(--bg-dark-card)',
                          border: selectedContainerType === `${detail.size} - ${detail.cap}` ? '1px solid var(--primary)' : '1px solid var(--bg-dark-border)',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          cursor: 'pointer'
                        }}
                      >
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#fff' }}>{detail.size}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{detail.cap}</span>
                          <input 
                            type="checkbox" 
                            checked={selectedContainerType === `${detail.size} - ${detail.cap}`}
                            readOnly
                            style={{ accentColor: 'var(--primary)' }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                    <button 
                      type="button"
                      onClick={() => setWizardStep(4)}
                      style={{ flex: 1, padding: '12px', borderRadius: '10px', background: 'transparent', border: '1px solid var(--bg-dark-border)', color: '#fff', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      ADD MORE DETAILS
                    </button>
                    <button 
                      type="button"
                      onClick={() => setWizardStep(4)}
                      disabled={!selectedContainerType}
                      style={{ flex: 1, padding: '12px', borderRadius: '10px', background: selectedContainerType ? 'var(--primary)' : '#475569', color: '#fff', border: 'none', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      DONE
                    </button>
                  </div>
                </div>
              )}

              {/* Wizard Step 4: Load Capacity */}
              {wizardStep === 4 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(selectedBodyType?.includes('Container') || selectedBodyType === 'Open Body' ? 35 : 3)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Enter Load Capacity</h3>
                  </div>

                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>Specify how many tons of material need to be transported.</p>

                  <div className="capacity-options-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                    {['1 Ton', '3 Tons', '5 Tons', '10 Tons', '20 Tons'].map((opt, idx) => (
                      <button 
                        key={idx}
                        type="button"
                        onClick={() => {
                          setFormData({...formData, goodsWeight: parseFloat(opt).toString()});
                          setWizardStep(5);
                        }}
                        style={{
                          background: parseFloat(formData.goodsWeight) === parseFloat(opt) ? 'var(--primary-glow)' : 'var(--bg-dark-card)',
                          border: parseFloat(formData.goodsWeight) === parseFloat(opt) ? '1px solid var(--primary)' : '1px solid var(--bg-dark-border)',
                          borderRadius: '10px',
                          padding: '12px',
                          color: '#fff',
                          fontWeight: '700',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {/* Custom Value input */}
                  <div className="form-group-mob" style={{ marginBottom: '20px' }}>
                    <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Custom Weight (Tons)</label>
                    <input 
                      type="number"
                      value={formData.goodsWeight}
                      onChange={(e) => setFormData({...formData, goodsWeight: e.target.value})}
                      placeholder="Enter custom weight"
                      style={{ background: 'var(--bg-dark-inner)', border: '1px solid var(--bg-dark-border)', borderRadius: '10px', padding: '12px 14px', width: '100%', color: '#fff', outline: 'none' }}
                    />
                  </div>

                  <button 
                    type="button"
                    onClick={() => setWizardStep(5)}
                    disabled={!formData.goodsWeight}
                    className="primary-btn"
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', fontWeight: '700' }}
                  >
                    CONTINUE
                  </button>
                </div>
              )}

              {/* Wizard Step 5: Freight Price */}
              {wizardStep === 5 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(4)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Enter Freight Price</h3>
                  </div>

                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>What transport/freight price are you offering for this load?</p>

                  <div className="form-group-mob" style={{ marginBottom: '20px' }}>
                    <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Total Freight Amount (₹)</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-dark-inner)', border: '1px solid var(--bg-dark-border)', borderRadius: '10px', padding: '12px 14px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-muted)' }}>₹</span>
                      <input 
                        type="number"
                        value={formData.goodsValue}
                        onChange={(e) => setFormData({...formData, goodsValue: e.target.value})}
                        placeholder="Enter amount"
                        style={{ background: 'transparent', border: 'none', width: '100%', color: '#fff', fontSize: '14px', fontWeight: '700', outline: 'none' }}
                      />
                    </div>
                  </div>

                  {/* Negotiable Toggle */}
                  <div className="form-group-mob" style={{ marginBottom: '20px' }}>
                    <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px', display: 'block', fontWeight: '700' }}>Pricing Term</label>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      {['Fixed Price', 'Negotiable'].map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => setPriceNegotiable(term)}
                          style={{
                            flex: 1,
                            padding: '12px',
                            borderRadius: '10px',
                            background: priceNegotiable === term ? 'var(--primary-glow)' : 'var(--bg-dark-card)',
                            border: priceNegotiable === term ? '1px solid var(--primary)' : '1px solid var(--bg-dark-border)',
                            color: '#fff',
                            fontWeight: '600',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          {term.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button 
                    type="button"
                    onClick={() => setWizardStep(6)}
                    disabled={!formData.goodsValue}
                    className="primary-btn"
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', fontWeight: '700' }}
                  >
                    CONTINUE
                  </button>
                </div>
              )}

              {/* Wizard Step 6: Advance Payment */}
              {wizardStep === 6 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(5)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Enter Advance Payment</h3>
                  </div>

                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>Specify advance payment percentage or amount.</p>

                  {/* Toggle Mode */}
                  <div style={{ display: 'flex', background: 'var(--bg-dark-inner)', padding: '4px', borderRadius: '8px', border: '1px solid var(--bg-dark-border)', marginBottom: '16px' }}>
                    {['Percentage', 'Fixed Amount'].map(mode => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setAdvanceType(mode)}
                        style={{
                          flex: 1,
                          padding: '8px',
                          borderRadius: '6px',
                          border: 'none',
                          background: advanceType === mode ? 'var(--bg-dark-card)' : 'transparent',
                          color: '#fff',
                          fontSize: '11px',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        {mode.toUpperCase()}
                      </button>
                    ))}
                  </div>

                  {advanceType === 'Percentage' ? (
                    <div>
                      {/* Percent pills */}
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                        {[20, 30, 40, 50].map(pct => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setAdvancePercent(pct)}
                            style={{
                              flex: 1,
                              padding: '10px',
                              borderRadius: '8px',
                              background: advancePercent === pct ? 'var(--primary-glow)' : 'var(--bg-dark-card)',
                              border: advancePercent === pct ? '1px solid var(--primary)' : '1px solid var(--bg-dark-border)',
                              color: '#fff',
                              fontWeight: '700',
                              fontSize: '12px',
                              cursor: 'pointer'
                            }}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--text-muted)', background: 'var(--bg-dark-card)', padding: '12px', borderRadius: '10px', border: '1px solid var(--bg-dark-border)' }}>
                        <span>Estimated Advance Value:</span>
                        <b style={{ color: 'var(--success)' }}>₹{Math.round((parseFloat(formData.goodsValue) || 0) * (advancePercent / 100)).toLocaleString()}</b>
                      </div>
                    </div>
                  ) : (
                    <div className="form-group-mob" style={{ marginBottom: '16px' }}>
                      <label style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '700' }}>Fixed Advance Value (₹)</label>
                      <input 
                        type="number"
                        value={advanceFixedAmount}
                        onChange={(e) => setAdvanceFixedAmount(e.target.value)}
                        placeholder="Enter advance amount"
                        style={{ background: 'var(--bg-dark-inner)', border: '1px solid var(--bg-dark-border)', borderRadius: '10px', padding: '12px 14px', width: '100%', color: '#fff', outline: 'none' }}
                      />
                    </div>
                  )}

                  <button 
                    type="button"
                    onClick={() => setWizardStep(7)}
                    className="primary-btn"
                    style={{ width: '100%', padding: '12px', borderRadius: '10px', fontWeight: '700', marginTop: '20px' }}
                  >
                    CONTINUE
                  </button>
                </div>
              )}

              {/* Wizard Step 7: Review & Post Load */}
              {wizardStep === 7 && (
                <div className="wizard-step-pane fade-in">
                  <div className="wiz-header-bar" style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                    <button type="button" className="wiz-back-btn" onClick={() => setWizardStep(6)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', padding: 0 }}>
                      <ArrowLeft size={20} />
                    </button>
                    <h3 style={{ fontSize: '15px', fontWeight: '700', fontFamily: 'var(--font-display)' }}>Review Cargo Parameters</h3>
                  </div>

                  <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>Review the parameters of your dispatch request before publishing.</p>

                  <div style={{ background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', borderRadius: '16px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
                    <div>
                      <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Route Nodes</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                        <b style={{ fontSize: '13px', color: '#fff' }}>{formData.pickupAddress.split(',')[0]}</b>
                        <span style={{ color: 'var(--text-muted)' }}>➔</span>
                        <b style={{ fontSize: '13px', color: '#fff' }}>{formData.dropAddress.split(',')[0]}</b>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Material Type</span>
                        <b style={{ fontSize: '12px', color: '#fff', marginTop: '2px', display: 'block' }}>{formData.goodsCategory}</b>
                      </div>
                      <div>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Gross Weight</span>
                        <b style={{ fontSize: '12px', color: '#fff', marginTop: '2px', display: 'block' }}>{formData.goodsWeight} Tons</b>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Truck Type</span>
                        <b style={{ fontSize: '12px', color: '#fff', marginTop: '2px', display: 'block' }}>{formData.truckType}</b>
                      </div>
                      {selectedContainerType && (
                        <div>
                          <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Container Info</span>
                          <b style={{ fontSize: '12px', color: '#fff', marginTop: '2px', display: 'block' }}>{formData.truckSize}</b>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', paddingTop: '10px', borderTop: '1px solid var(--bg-dark-border)' }}>
                      <div>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Freight Price</span>
                        <b style={{ fontSize: '14px', color: 'var(--primary)', marginTop: '2px', display: 'block' }}>₹{(parseFloat(formData.goodsValue) || 0).toLocaleString()} <span style={{ fontSize: '9px', color: 'var(--text-muted)', fontWeight: 'normal' }}>({priceNegotiable})</span></b>
                      </div>
                      <div>
                        <span style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', fontWeight: '700' }}>Advance Payable</span>
                        <b style={{ fontSize: '14px', color: 'var(--success)', marginTop: '2px', display: 'block' }}>
                          {advanceType === 'Percentage' ? `${advancePercent}%` : 'Fixed'}
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 'normal', marginLeft: '4px' }}>
                            (₹{(advanceType === 'Percentage' ? Math.round((parseFloat(formData.goodsValue) || 0) * (advancePercent / 100)) : (parseFloat(advanceFixedAmount) || 0)).toLocaleString()})
                          </span>
                        </b>
                      </div>
                    </div>
                  </div>

                  <button 
                    type="button"
                    onClick={handlePostShipment}
                    disabled={loading}
                    className="primary-btn"
                    style={{ width: '100%', padding: '14px', borderRadius: '12px', background: 'var(--primary)', color: '#fff', fontWeight: '800', fontSize: '13px', display: 'flex', alignItems: 'center', justifySelf: 'center', justifyContent: 'center', gap: '8px', cursor: 'pointer', border: 'none' }}
                  >
                    {loading ? 'Publishing Cargo Request...' : 'Post Load 🚀'}
                  </button>
                </div>
              )}

            </div>
          </div>
        )}

        {/* TAB 3: SHIPMENT MANAGEMENT */}
        {activeTab === 'trips' && (
          <div className="dashboard-tab-trips fade-in">
            {!selectedShipment ? (
              <div>
                <h3>Cargo Pipelines</h3>
                {companyShipments.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>No shipments recorded.</div>
                ) : (
                  companyShipments.map(ship => (
                    <div key={ship.id} className="shipment-detailed-card-mob" onClick={() => setSelectedShipment(ship)}>
                      <div className="mob-card-head">
                        <span className="ship-id">#{ship.id}</span>
                        <span className={`status-badge ${ship.status}`}>{ship.status}</span>
                      </div>
                      <div className="mob-card-details">
                        <div className="route-flow">
                          <span>{ship.pickupDistrict}</span>
                          <span className="route-arrow">➔</span>
                          <span>{ship.dropDistrict}</span>
                        </div>
                        <div className="bottom-meta">
                          <span>{ship.goodsCategory} ({ship.goodsWeight} Tons)</span>
                          {ship.pricing && ship.pricing.finalPrice > 0 && (
                            <span className="price-tag-hl">₹{ship.pricing.finalPrice.toLocaleString()}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="shipment-inspection-mob">
                <button className="text-btn back-btn-mob" onClick={() => setSelectedShipment(null)}>
                  ❮ Return to List
                </button>
                
                <div className="inspection-card-mob">
                  <div className="insp-head">
                    <h3>Cargo #{selectedShipment.id}</h3>
                    <span className={`status-badge ${selectedShipment.status}`}>{selectedShipment.status}</span>
                  </div>

                  <div className="route-timeline-mob">
                    <div className="point-item">
                      <span className="dot teal-dot">●</span>
                      <div>
                        <h5>Origin Node</h5>
                        <p>{selectedShipment.pickupAddress}, {selectedShipment.pickupDistrict}</p>
                      </div>
                    </div>
                    <div className="point-item">
                      <span className="dot orange-dot">●</span>
                      <div>
                        <h5>Destination Node</h5>
                        <p>{selectedShipment.dropAddress}, {selectedShipment.dropDistrict}</p>
                      </div>
                    </div>
                  </div>

                  <div className="specs-mob">
                    <p><b>Cargo Type:</b> {selectedShipment.goodsCategory}</p>
                    <p><b>Capacity:</b> {selectedShipment.goodsWeight} Tons</p>
                    <p><b>Vehicle Specs:</b> {selectedShipment.truckSize} {selectedShipment.truckType}</p>
                  </div>

                  {/* VERIFICATION GATE: DELIVERED */}
                  {selectedShipment.status === 'DELIVERED' && selectedShipment.pod && (
                    <div className="approval-action-box green-callout fade-in">
                      <div className="warning-callout green-callout">
                        <CheckCircle2 className="icon" size={16} />
                        <div>
                          <h5>POD Awaiting Verification</h5>
                          <p>Driver has reached destination and uploaded proof documents.</p>
                        </div>
                      </div>

                      <div className="pod-viewer-mob">
                        <p><b>Consignee Signatory:</b> {selectedShipment.pod.signature}</p>
                        <div className="mock-attachment-card">
                          <span>📄 {selectedShipment.pod.podUrl}</span>
                          <span className="verify-tag-mini">View Attached</span>
                        </div>
                      </div>

                      <div className="action-buttons-mob">
                        <button className="primary-btn green-bg" onClick={() => handleSettleShipment(selectedShipment.id, true)}>
                          Approve & Release Ledger
                        </button>
                        <button className="secondary-btn red-border" onClick={() => handleSettleShipment(selectedShipment.id, false)}>
                          Flag Dispute
                        </button>
                      </div>
                    </div>
                  )}

                  {selectedShipment.status === 'COMPLETED' && (
                    <div className="completed-success-banner">
                      <h4>✓ Payout Settled</h4>
                      <p>Balance transaction processed to transport partner wallet.</p>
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
            <h3>Corporate Wallet</h3>
            
            <div className="balance-display-card">
              <span className="bal-lbl">Outstanding Payouts Payable</span>
              <span className="bal-val">₹{myWallet.balance.toLocaleString()}</span>
            </div>

            <div className="transactions-list-mob">
              <h4>Recent Payout Logs</h4>
              {myWallet.transactions.length === 0 ? (
                <p className="no-txn-text">No corporate payouts logged yet.</p>
              ) : (
                myWallet.transactions.map((txn, idx) => (
                  <div key={idx} className="txn-card-mob">
                    <div>
                      <h5>{txn.description}</h5>
                      <span className="txn-date">{new Date(txn.timestamp).toLocaleDateString()}</span>
                    </div>
                    <span className={`txn-amount ${txn.type}`}>
                      {txn.type === 'credit' ? '-' : '+'} ₹{txn.amount.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 5: COMPANY PROFILE */}
        {activeTab === 'profile' && (
          <div className="dashboard-tab-profile fade-in">
            <h3>Corporate Profile</h3>
            
            <div className="profile-details-card-mob" style={{ background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', padding: '16px', borderRadius: '12px', marginBottom: '16px', marginTop: '12px' }}>
              <div style={{ borderBottom: '1px solid var(--bg-dark-border)', paddingBottom: '8px', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700' }}>ENTERPRISE DATA</h4>
              </div>
              <div style={{ fontSize: '11px', lineHeight: '1.6', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <p><b>Company:</b> {companyProfile.name}</p>
                <p><b>Director:</b> {companyProfile.owner}</p>
                <p><b>Official Email:</b> {companyProfile.email || 'corporate@adani.in'}</p>
                <p><b>GSTIN:</b> {companyProfile.gst}</p>
                <p><b>PAN:</b> {companyProfile.pan}</p>
                <p><b>HQ Address:</b> {companyProfile.address}</p>
              </div>
            </div>

            <div className="digilocker-card-mob" style={{ background: 'var(--bg-dark-card)', border: '1px solid var(--bg-dark-border)', padding: '16px', borderRadius: '12px' }}>
              <div style={{ borderBottom: '1px solid var(--bg-dark-border)', paddingBottom: '8px', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '12px', color: 'var(--success)', fontWeight: '700' }}>KYC VERIFICATIONS</h4>
              </div>
              
              {myDocs.map(doc => (
                <div key={doc.id} className="locker-doc-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark-inner)', padding: '12px', borderRadius: '8px', border: '1px solid var(--bg-dark-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FileText size={18} className="cyan-text" />
                    <div>
                      <h5 style={{ fontSize: '11px', fontWeight: '600' }}>GST Registration Cert</h5>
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
        <div className={`nav-item ${activeTab === 'home' ? 'active' : ''}`} onClick={() => { setActiveTab('home'); setSelectedShipment(null); }}>
          <Home size={18} />
          <span>Dashboard</span>
        </div>
        <div className={`nav-item ${activeTab === 'trips' ? 'active' : ''}`} onClick={() => { setActiveTab('trips'); setSelectedShipment(null); }}>
          <List size={18} />
          <span>Freight</span>
        </div>
        <div className={`nav-item ${activeTab === 'wallet' ? 'active' : ''}`} onClick={() => { setActiveTab('wallet'); setSelectedShipment(null); }}>
          <Wallet size={18} />
          <span>Ledger</span>
        </div>
        <div className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`} onClick={() => { setActiveTab('profile'); setSelectedShipment(null); }}>
          <User size={18} />
          <span>Profile</span>
        </div>
      </div>
    </div>
  );
}
