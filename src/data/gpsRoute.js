// Enhanced GPS Route Data - NH-48 Ahmedabad to Mumbai
// More waypoints for smoother tracking animation and richer telemetry

export const gpsRoute = [
  {
    name: 'Adani Logistics Hub',
    city: 'Ahmedabad',
    state: 'Gujarat',
    lat: 23.0225,
    lng: 72.5714,
    description: 'Cargo loaded, documents verified, and journey initialized at Khodiyar facility.',
    distanceFromStart: 0,
    networkStatus: 'excellent',
    batteryTemp: '34°C',
    type: 'origin'
  },
  {
    name: 'Anand Bypass',
    city: 'Anand',
    state: 'Gujarat',
    lat: 22.5645,
    lng: 72.9289,
    description: 'Passing through Anand-Vidyanagar industrial belt.',
    distanceFromStart: 65,
    networkStatus: 'excellent',
    batteryTemp: '35°C',
    type: 'waypoint'
  },
  {
    name: 'NH-48 Express Corridor',
    city: 'Vadodara',
    state: 'Gujarat',
    lat: 22.3072,
    lng: 73.1812,
    description: 'Cruising at highway speeds. Cruise control active on express lane.',
    distanceFromStart: 110,
    networkStatus: 'good',
    batteryTemp: '36°C',
    type: 'waypoint'
  },
  {
    name: 'Narmada Bridge',
    city: 'Bharuch',
    state: 'Gujarat',
    lat: 21.9500,
    lng: 73.0200,
    description: 'Crossing golden bridge over Narmada river. Slowing for toll check.',
    distanceFromStart: 160,
    networkStatus: 'good',
    batteryTemp: '36°C',
    type: 'waypoint'
  },
  {
    name: 'L&T Toll Plaza',
    city: 'Bharuch',
    state: 'Gujarat',
    lat: 21.6948,
    lng: 72.9900,
    description: 'FASTag automated payment processed successfully. Brief halt.',
    distanceFromStart: 190,
    networkStatus: 'poor',
    batteryTemp: '37°C',
    type: 'toll'
  },
  {
    name: 'Kim-Kosamba Stretch',
    city: 'Surat',
    state: 'Gujarat',
    lat: 21.4500,
    lng: 72.9100,
    description: 'Entering Surat industrial corridor. Traffic density moderate.',
    distanceFromStart: 225,
    networkStatus: 'good',
    batteryTemp: '36°C',
    type: 'waypoint'
  },
  {
    name: 'HP Fuel Oasis',
    city: 'Surat',
    state: 'Gujarat',
    lat: 21.1702,
    lng: 72.8311,
    description: 'Scheduled fuel refilling stop and driver rest break. 25 minutes halt.',
    distanceFromStart: 270,
    networkStatus: 'good',
    batteryTemp: '35°C',
    type: 'fuel'
  },
  {
    name: 'Vapi Industrial Zone',
    city: 'Vapi',
    state: 'Gujarat',
    lat: 20.3800,
    lng: 72.9100,
    description: 'Entering Vapi-Daman industrial stretch. Transition into Maharashtra.',
    distanceFromStart: 350,
    networkStatus: 'good',
    batteryTemp: '35°C',
    type: 'waypoint'
  },
  {
    name: 'Vasai-Virar Bypass',
    city: 'Vasai',
    state: 'Maharashtra',
    lat: 19.4750,
    lng: 72.8300,
    description: 'Entered Maharashtra. Approaching Mumbai Metropolitan Region.',
    distanceFromStart: 445,
    networkStatus: 'excellent',
    batteryTemp: '34°C',
    type: 'waypoint'
  },
  {
    name: 'Bhiwandi Logistics Park',
    city: 'Bhiwandi',
    state: 'Maharashtra',
    lat: 19.2900,
    lng: 73.0600,
    description: 'Major logistics hub. Traffic congestion ahead — rerouting.',
    distanceFromStart: 490,
    networkStatus: 'good',
    batteryTemp: '36°C',
    type: 'waypoint'
  },
  {
    name: 'JNPT Logistics Warehouse',
    city: 'Mumbai',
    state: 'Maharashtra',
    lat: 18.9503,
    lng: 72.9511,
    description: 'Reached drop-off location at Nhava Sheva. Ready for cargo unloading.',
    distanceFromStart: 530,
    networkStatus: 'excellent',
    batteryTemp: '33°C',
    type: 'destination'
  }
];

// Helper to get coordinates at a given fraction of progress (0 to 1)
export const getRouteCoordinate = (progress) => {
  const numSegments = gpsRoute.length - 1;
  const rawProgress = progress * numSegments;
  const segmentIdx = Math.min(Math.floor(rawProgress), numSegments - 1);
  const segmentProgress = rawProgress - segmentIdx;

  const startNode = gpsRoute[segmentIdx];
  const endNode = gpsRoute[segmentIdx + 1];

  // Smooth cubic interpolation for natural movement
  const eased = segmentProgress * segmentProgress * (3 - 2 * segmentProgress);
  
  const lat = startNode.lat + (endNode.lat - startNode.lat) * eased;
  const lng = startNode.lng + (endNode.lng - startNode.lng) * eased;

  // Realistic speed simulation based on location type
  let baseSpeed = 65;
  if (startNode.type === 'toll' || endNode.type === 'toll') {
    baseSpeed = 15 + segmentProgress * 25; // slow at toll, accelerate after
  } else if (startNode.type === 'fuel') {
    baseSpeed = 0; // parked at fuel stop if at start of segment
  } else if (segmentProgress < 0.1 || segmentProgress > 0.9) {
    baseSpeed = 35; // slower near checkpoints
  } else {
    baseSpeed = 60 + Math.sin(segmentProgress * Math.PI) * 15;
  }

  const battery = Math.max(18, Math.round(98 - progress * 45)); // Battery drains gradually

  // Network status interpolation
  let networkStatus = 'good';
  if (startNode.networkStatus === 'poor' || endNode.networkStatus === 'poor') {
    networkStatus = segmentProgress > 0.3 && segmentProgress < 0.8 ? 'poor' : 'good';
  } else if (segmentProgress > 0.7) {
    networkStatus = endNode.networkStatus;
  } else {
    networkStatus = startNode.networkStatus;
  }

  const heading = calculateHeading(startNode.lat, startNode.lng, endNode.lat, endNode.lng);
  const totalDistance = gpsRoute[gpsRoute.length - 1].distanceFromStart;
  const distanceCovered = startNode.distanceFromStart + 
    (endNode.distanceFromStart - startNode.distanceFromStart) * eased;
  const distanceRemaining = Math.max(0, Math.round(totalDistance - distanceCovered));

  return {
    lat,
    lng,
    speed: Math.round(baseSpeed),
    battery,
    networkStatus,
    currentWaypoint: startNode.name,
    nextWaypoint: endNode.name,
    nextWaypointCity: endNode.city,
    nextWaypointType: endNode.type,
    description: `En-route to ${endNode.name}, ${endNode.city}.`,
    heading,
    distanceCovered: Math.round(distanceCovered),
    distanceRemaining,
    segmentProgress: Math.round(segmentProgress * 100),
    currentSegmentIdx: segmentIdx
  };
};

function calculateHeading(lat1, lon1, lat2, lon2) {
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const lat1Rad = lat1 * Math.PI / 180;
  const lat2Rad = lat2 * Math.PI / 180;
  
  const y = Math.sin(dLon) * Math.cos(lat2Rad);
  const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) -
            Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLon);
  
  let brng = Math.atan2(y, x) * 180 / Math.PI;
  return Math.round((brng + 360) % 360);
}

// Get all route coordinates as lat/lng array for polyline
export const getRoutePolyline = () => {
  return gpsRoute.map(p => [p.lat, p.lng]);
};

// Get traveled portion of polyline based on progress
export const getTraveledPolyline = (progress) => {
  const numSegments = gpsRoute.length - 1;
  const rawProgress = progress * numSegments;
  const segmentIdx = Math.min(Math.floor(rawProgress), numSegments - 1);
  const segmentProgress = rawProgress - segmentIdx;

  const traveledPoints = gpsRoute.slice(0, segmentIdx + 1).map(p => [p.lat, p.lng]);
  
  // Add interpolated current position
  if (segmentIdx < numSegments) {
    const start = gpsRoute[segmentIdx];
    const end = gpsRoute[segmentIdx + 1];
    const lat = start.lat + (end.lat - start.lat) * segmentProgress;
    const lng = start.lng + (end.lng - start.lng) * segmentProgress;
    traveledPoints.push([lat, lng]);
  }
  
  return traveledPoints;
};
