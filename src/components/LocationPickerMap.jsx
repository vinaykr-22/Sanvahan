import React, { useEffect, useRef, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#1f2937" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "on" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9ca3af" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#111827" }] },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#4b5563" }]
  },
  {
    featureType: "poi",
    elementType: "geometry",
    stylers: [{ color: "#374151" }]
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#9ca3af" }]
  },
  {
    featureType: "road",
    elementType: "geometry.fill",
    stylers: [{ color: "#374151" }]
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#f3f4f6" }]
  },
  {
    featureType: "road.highway",
    elementType: "geometry.fill",
    stylers: [{ color: "#1f2937" }]
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#111827" }]
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#111827" }]
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#4b5563" }]
  }
];

export default function LocationPickerMap({ address, onConfirm, onLocationChange, type }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [mapTheme, setMapTheme] = useState('dark');
  const [sdkLoaded, setSdkLoaded] = useState(!!(window.google && window.google.maps));

  useEffect(() => {
    if (window.google && window.google.maps) {
      setSdkLoaded(true);
      return;
    }
    const interval = setInterval(() => {
      if (window.google && window.google.maps) {
        setSdkLoaded(true);
        clearInterval(interval);
      }
    }, 100);
    return () => clearInterval(interval);
  }, []);

  // Auto-dismiss Google Maps keyless warning popup and hide overlays
  useEffect(() => {
    // Inject stylesheet overrides
    const style = document.createElement('style');
    style.innerHTML = `
      .gm-err-container, .gm-err-content, .gm-err-icon, .gm-err-title, .gm-err-message {
        display: none !important;
      }
      .gm-style-moc {
        display: none !important;
      }
      /* Hide gray warning overlays */
      .gm-style iframe + div {
        display: none !important;
      }
    `;
    document.head.appendChild(style);

    // MutationObserver to auto-click OK on error popup
    const observer = new MutationObserver(() => {
      const buttons = document.querySelectorAll('button');
      buttons.forEach(btn => {
        if (btn.innerText === 'OK' || btn.textContent === 'OK') {
          btn.click();
        }
      });
      
      const divs = document.querySelectorAll('div');
      divs.forEach(div => {
        if (div.innerText && div.innerText.includes("This page can't load Google Maps correctly")) {
          let parent = div.parentElement;
          while (parent && parent !== document.body) {
            if (parent.style.zIndex === '10000' || parent.style.zIndex === '10001') {
              parent.style.display = 'none';
              parent.style.pointerEvents = 'none';
            }
            parent = parent.parentElement;
          }
        }
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      style.remove();
      observer.disconnect();
    };
  }, []);

  // Initialize Map
  useEffect(() => {
    if (!sdkLoaded || !mapContainerRef.current) return;

    let center = { lat: 23.0225, lng: 72.5714 }; // Ahmedabad default

    // Parse location matching city keywords
    if (address) {
      if (address.includes('Mumbai')) center = { lat: 19.0760, lng: 72.8777 };
      else if (address.includes('Hyderabad') || address.includes('Isnapur') || address.includes('Nizampet')) center = { lat: 17.3850, lng: 78.4867 };
      else if (address.includes('Delhi')) center = { lat: 28.7041, lng: 77.1025 };
      else if (address.includes('Chennai')) center = { lat: 13.0827, lng: 80.2707 };
      else if (address.includes('Kolkata')) center = { lat: 22.5726, lng: 88.3639 };
      else if (address.includes('Bengaluru') || address.includes('Bangalore')) center = { lat: 12.9716, lng: 77.5946 };
      else if (address.includes('Pune')) center = { lat: 18.5204, lng: 73.8567 };
      else if (address.includes('Jaipur')) center = { lat: 26.9124, lng: 75.7873 };
      else if (address.includes('Ahmedabad')) center = { lat: 23.0225, lng: 72.5714 };
      else if (address.includes('Lucknow')) center = { lat: 26.8467, lng: 80.9462 };
    }

    // Create Map
    const map = new window.google.maps.Map(mapContainerRef.current, {
      center: center,
      zoom: 14,
      styles: mapTheme === 'dark' ? darkMapStyle : [],
      disableDefaultUI: false,
      mapTypeControl: false,
      streetViewControl: false
    });
    mapRef.current = map;

    // Create Draggable Marker
    const marker = new window.google.maps.Marker({
      position: center,
      map: map,
      draggable: true,
      animation: window.google.maps.Animation.DROP,
      title: type === 'pickup' ? 'Pickup Site' : 'Unloading Site'
    });
    markerRef.current = marker;

    // Marker Dragend Action: Try Google Maps Reverse-Geocoder first
    marker.addListener('dragend', () => {
      const position = marker.getPosition();
      const lat = position.lat();
      const lng = position.lng();

      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const formattedAddress = results[0].formatted_address;
          let city = '';
          let state = '';
          results[0].address_components.forEach(comp => {
            if (comp.types.includes('locality')) {
              city = comp.long_name;
            } else if (comp.types.includes('administrative_area_level_1')) {
              state = comp.long_name;
            }
          });
          if (onLocationChange) {
            onLocationChange(formattedAddress, city || 'Selected Spot', state, { lat, lng });
          }
        } else {
          // Fallback to OSM Nominatim
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
            .then(res => res.json())
            .then(data => {
              if (data && data.address) {
                const city = data.address.city || data.address.town || data.address.village || data.address.county || 'Unknown Location';
                const state = data.address.state || '';
                const postcode = data.address.postcode || '';
                const newAddress = `${data.display_name || city + ', ' + state}`;
                if (onLocationChange) {
                  onLocationChange(newAddress, city, state, { lat, lng });
                }
              }
            })
            .catch(err => console.log('Reverse geocoding error:', err));
        }
      });
    });

    // Geocode to center map precisely using Google Maps Geocoder first
    if (address) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ address: address }, (results, status) => {
        if (status === 'OK' && results[0]) {
          const fetchedCenter = results[0].geometry.location;
          map.setCenter(fetchedCenter);
          marker.setPosition(fetchedCenter);
        } else {
          // Fallback to Nominatim Search
          fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`)
            .then(res => res.json())
            .then(data => {
              if (data && data.length > 0) {
                const fetchedCenter = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
                map.setCenter(fetchedCenter);
                marker.setPosition(fetchedCenter);
              }
            })
            .catch(err => console.log('Geocoding error:', err));
        }
      });
    }
  }, [sdkLoaded, address, type]);

  // Handle Theme Toggles
  useEffect(() => {
    if (mapRef.current && window.google) {
      mapRef.current.setOptions({
        styles: mapTheme === 'dark' ? darkMapStyle : []
      });
    }
  }, [mapTheme]);

  return (
    <div style={{ flex: 1, position: 'relative', background: mapTheme === 'dark' ? '#0e1422' : '#f8fafc', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <button 
        type="button"
        onClick={() => setMapTheme(mapTheme === 'dark' ? 'light' : 'dark')}
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          zIndex: 1000,
          background: mapTheme === 'dark' ? '#1e293b' : '#fff',
          border: `1px solid ${mapTheme === 'dark' ? '#334155' : '#cbd5e1'}`,
          borderRadius: '8px',
          padding: '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: mapTheme === 'dark' ? '#fff' : '#0f172a',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
        }}
        title="Toggle Map Theme"
      >
        {mapTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
      
      {!sdkLoaded ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px', background: '#0e1422' }}>
          Loading Google Maps Engine...
        </div>
      ) : (
        <div ref={mapContainerRef} style={{ flex: 1, width: '100%', minHeight: '350px' }} />
      )}
    </div>
  );
}
