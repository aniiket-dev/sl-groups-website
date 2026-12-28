// ---------------------------------------------------------------------------
// SL Groups Marine Pvt. Ltd.: places and labels used by the 3D scenes.
// Edit the names, coordinates (latitude, longitude) or text here.
// ---------------------------------------------------------------------------
(() => {
'use strict';
const SLG = window.SLG;

// Head office (Pune). Arcs to the other offices and to the ports start here.
const HQ = { name: 'HQ · Pune', sub: 'Ops desk', lat: 18.50, lon: 73.71 };

// Offices and presence. The order matches the globe tour on the page:
// 0 = India (overview), 1 = Qatar, 2 = Singapore, 3 = Canada.
const OFFICES = [
  { name: 'India', sub: 'Head office · Pune', lat: 18.50, lon: 73.71 },
  { name: 'Qatar', sub: 'Office · Doha', lat: 25.29, lon: 51.53 },
  { name: 'Singapore', sub: 'Presence', lat: 1.29, lon: 103.85 },
  { name: 'Canada', sub: 'Presence', lat: 55.5, lon: -101.0 }
];

// Indian ports served (markers on the globe).
const PORTS = [
  { n: 'Kandla', lat: 23.03, lon: 70.22 }, { n: 'Mundra', lat: 22.74, lon: 69.70 },
  { n: 'Mumbai', lat: 18.94, lon: 72.84 }, { n: 'JNPT', lat: 18.95, lon: 72.95 },
  { n: 'Mormugao', lat: 15.41, lon: 73.80 }, { n: 'New Mangalore', lat: 12.93, lon: 74.81 },
  { n: 'Kochi', lat: 9.97, lon: 76.26 }, { n: 'Kolkata', lat: 22.55, lon: 88.33 },
  { n: 'Haldia', lat: 22.03, lon: 88.06 }, { n: 'Paradip', lat: 20.26, lon: 86.67 },
  { n: 'Visakhapatnam', lat: 17.69, lon: 83.29 }, { n: 'Chennai', lat: 13.10, lon: 80.30 },
  { n: 'Kamarajar', lat: 13.26, lon: 80.33 }, { n: 'Thoothukudi', lat: 8.76, lon: 78.18 }
];

// Grouped port labels (side: 'l' = label on the left of the dot).
const PORT_LABELS = [
  { t: 'Kandla · Mundra', s: 'Gujarat', lat: 22.9, lon: 69.95, side: 'l' },
  { t: 'Mumbai · JNPT', s: 'Maharashtra', lat: 18.95, lon: 72.9, side: 'l' },
  { t: 'Mormugao', s: 'Goa', lat: 15.41, lon: 73.8, side: 'l' },
  { t: 'New Mangalore', s: 'Karnataka', lat: 12.93, lon: 74.81, side: 'l' },
  { t: 'Kochi', s: 'Kerala', lat: 9.97, lon: 76.26, side: 'l' },
  { t: 'Kolkata · Haldia', s: 'West Bengal', lat: 22.3, lon: 88.2, side: 'r' },
  { t: 'Paradip', s: 'Odisha', lat: 20.26, lon: 86.67, side: 'r' },
  { t: 'Visakhapatnam', s: 'Andhra Pradesh', lat: 17.69, lon: 83.29, side: 'r' },
  { t: 'Chennai · Kamarajar', s: 'Tamil Nadu', lat: 13.18, lon: 80.31, side: 'r' },
  { t: 'Thoothukudi', s: 'Tamil Nadu', lat: 8.76, lon: 78.18, side: 'r' }
];

// Shipping lanes as [lat, lon] waypoints, all ending at an Indian port.
const ROUTES = [
  [[51.95, 4.05], [51.1, 1.9], [50.2, -1.0], [49.3, -5.5], [47.0, -7.0], [43.6, -9.8], [38.7, -9.9], [36.9, -9.2], [35.95, -5.7], [36.6, -1.5], [37.4, 4.0], [37.3, 11.0], [36.0, 15.0], [34.0, 22.0], [32.0, 29.0], [31.4, 32.3], [30.0, 32.57], [29.2, 32.75], [28.4, 33.3], [27.6, 34.0], [22.0, 37.7], [16.0, 41.0], [12.65, 43.4], [12.3, 45.5], [12.9, 50.5], [15.0, 58.0], [18.0, 66.0], [18.95, 72.8]],
  [[26.65, 50.3], [26.2, 52.8], [26.0, 55.1], [26.5, 56.5], [25.0, 57.9], [23.5, 62.0], [22.6, 67.5], [22.75, 69.6]],
  [[1.2, 103.9], [2.6, 101.2], [4.6, 98.7], [6.0, 95.5], [8.0, 90.0], [11.5, 84.0], [13.1, 80.45]],
  [[31.0, 122.6], [27.5, 121.4], [24.5, 119.6], [21.6, 115.5], [15.0, 111.5], [11.0, 110.1], [7.0, 106.6], [2.0, 104.6], [1.25, 104.0]],
  [[1.2, 103.9], [3.3, 100.4], [5.8, 97.0], [10.0, 93.0], [15.0, 90.0], [20.6, 88.0], [21.8, 88.05]],
  [[-29.9, 31.2], [-25.5, 36.0], [-15.0, 42.5], [-11.5, 44.5], [-5.0, 52.0], [2.0, 60.0], [8.0, 70.0], [9.9, 76.1]],
  [[40.4, -73.7], [36.0, -60.0], [20.0, -35.0], [0.0, -20.0], [-20.0, -5.0], [-34.9, 18.0], [-37.0, 28.0], [-30.0, 45.0], [-15.0, 58.0], [0.0, 65.0], [10.0, 72.0], [15.35, 73.65]],
  [[-32.0, 115.5], [-20.0, 105.0], [-5.0, 93.0], [5.5, 85.0], [14.0, 84.8], [17.6, 83.4]],
  [[35.3, 139.75], [34.5, 139.4], [33.6, 137.0], [31.6, 133.4], [30.2, 130.8], [27.5, 126.6], [23.8, 122.9], [21.3, 121.3], [20.8, 118.6], [21.6, 115.5]]
];

// Sea-lane labels shown in the "Every route" chapter.
const STRAITS = [
  { t: 'Suez', s: 'From Europe', lat: 30.2, lon: 32.5 },
  { t: 'The Gulf', s: 'Hormuz', lat: 26.6, lon: 54.2 },
  { t: 'Cape of Good Hope', s: 'From the Atlantic', lat: -34.4, lon: 18.6 },
  { t: 'Malacca Strait', s: 'From East Asia', lat: 4.0, lon: 99.6 }
];

// On-board hotspots for each chapter of the vessel story (ship coordinates:
// x = bow (+) to stern (-), y = up, z = starboard (+) / port (-)).
const SHIP_HOTSPOTS = [
  [{ p: [-4.62, 2.6, 0], t: 'Bridge', s: 'Vessel · IMO · port · ETA' }],
  [{ p: [1.4, -0.64, 0.2], t: 'Ballast tanks', s: 'D-2 sampling' }, { p: [-3.62, 0.08, 0.48], t: 'BWTS', s: 'Testing & sensor calibration' }],
  [{ p: [-3.22, 0.1, 0.72], t: 'Fuel oil tanks', s: 'Fuel testing' }, { p: [2.6, 0.3, 1.0], t: 'Hull & deck', s: 'Survey · photo report' }, { p: [-1.6, 0.06, 1.0], t: 'Overboard discharge', s: 'VGP sampling' }],
  [{ p: [-4.05, -0.36, 0.4], t: 'Sludge & bilge', s: 'MARPOL Annex I' }, { p: [-4.6, -0.24, -0.3], t: 'Sewage tank', s: 'MARPOL Annex IV', left: true }, { p: [-5.8, 0.76, 0.5], t: 'Garbage store', s: 'MARPOL Annex V' }],
  [{ p: [1.6, 0.42, 0.4], t: 'Cargo tanks', s: 'Cleaned · residues measured' }, { p: [-2.46, 0.42, -0.4], t: 'Slop tanks', s: 'Collected & documented' }],
  [{ p: [-4.75, 1.32, 0.74], t: 'Accommodation', s: 'IHM sampling' }, { p: [-5.3, 0.22, 0], t: 'Water tanks', s: 'Water quality testing' }, { p: [-2.82, 0.36, 0], t: 'Pump room', s: 'Gas detector calibration' }, { p: [-4.9, -0.38, 0], t: 'Shaft line', s: 'VPMS sensors' }],
  [{ p: [-4.62, 0.18, 0.42], t: 'Generators', s: 'Auxiliary engine service', left: true }, { p: [-4.15, -0.36, 0.2], t: 'Main engine', s: 'Overhaul · maintenance' }, { p: [-3.98, 0.05, 0.5], t: 'Purifiers & OWS', s: 'Overhaul · 15 ppm calibration' }, { p: [-3.66, 0.4, -0.3], t: 'Boiler', s: 'Inspection · water treatment' }],
  [{ p: [0.5, 0.15, 2.22], world: true, t: 'Containment boom', s: 'Deployed around the hull' }],
  [{ p: [-4.62, 2.3, 0], t: 'Paperwork done', s: 'Receipts · certificates · photo report' }]
];

// Major ports worldwide by region (markers on the globe and the world map).
// SL Groups Marine Pvt. Ltd. covers 320+ ports; this list only shows where vessels most often call.
const WORLD_PORTS = [
  {"n": "Kandla", "c": "India", "lat": 23.03, "lon": 70.22, "r": "india", "hub": false},
  {"n": "Mundra", "c": "India", "lat": 22.74, "lon": 69.7, "r": "india", "hub": false},
  {"n": "Mumbai", "c": "India", "lat": 18.94, "lon": 72.84, "r": "india", "hub": false},
  {"n": "JNPT (Nhava Sheva)", "c": "India", "lat": 18.95, "lon": 72.95, "r": "india", "hub": false},
  {"n": "Mormugao", "c": "India", "lat": 15.41, "lon": 73.8, "r": "india", "hub": false},
  {"n": "New Mangalore", "c": "India", "lat": 12.93, "lon": 74.81, "r": "india", "hub": false},
  {"n": "Kochi", "c": "India", "lat": 9.97, "lon": 76.26, "r": "india", "hub": false},
  {"n": "Thoothukudi", "c": "India", "lat": 8.76, "lon": 78.18, "r": "india", "hub": false},
  {"n": "Chennai", "c": "India", "lat": 13.1, "lon": 80.3, "r": "india", "hub": false},
  {"n": "Kamarajar (Ennore)", "c": "India", "lat": 13.26, "lon": 80.33, "r": "india", "hub": false},
  {"n": "Visakhapatnam", "c": "India", "lat": 17.69, "lon": 83.29, "r": "india", "hub": false},
  {"n": "Paradip", "c": "India", "lat": 20.26, "lon": 86.67, "r": "india", "hub": false},
  {"n": "Haldia", "c": "India", "lat": 22.03, "lon": 88.06, "r": "india", "hub": false},
  {"n": "Kolkata", "c": "India", "lat": 22.55, "lon": 88.33, "r": "india", "hub": false},
  {"n": "Jebel Ali", "c": "UAE", "lat": 25.01, "lon": 55.06, "r": "middle-east", "hub": true},
  {"n": "Fujairah", "c": "UAE", "lat": 25.17, "lon": 56.36, "r": "middle-east", "hub": false},
  {"n": "Hamad Port (Doha)", "c": "Qatar", "lat": 24.98, "lon": 51.62, "r": "middle-east", "hub": false},
  {"n": "Ras Laffan", "c": "Qatar", "lat": 25.92, "lon": 51.58, "r": "middle-east", "hub": false},
  {"n": "Dammam", "c": "Saudi Arabia", "lat": 26.49, "lon": 50.2, "r": "middle-east", "hub": false},
  {"n": "Jeddah", "c": "Saudi Arabia", "lat": 21.48, "lon": 39.17, "r": "middle-east", "hub": false},
  {"n": "Sohar", "c": "Oman", "lat": 24.5, "lon": 56.63, "r": "middle-east", "hub": false},
  {"n": "Salalah", "c": "Oman", "lat": 16.95, "lon": 54.0, "r": "middle-east", "hub": false},
  {"n": "Khalifa Bin Salman", "c": "Bahrain", "lat": 26.2, "lon": 50.71, "r": "middle-east", "hub": false},
  {"n": "Shuwaikh", "c": "Kuwait", "lat": 29.35, "lon": 47.93, "r": "middle-east", "hub": false},
  {"n": "Colombo", "c": "Sri Lanka", "lat": 6.95, "lon": 79.85, "r": "asia", "hub": false},
  {"n": "Chittagong", "c": "Bangladesh", "lat": 22.31, "lon": 91.8, "r": "asia", "hub": false},
  {"n": "Singapore", "c": "Singapore", "lat": 1.26, "lon": 103.84, "r": "asia", "hub": true},
  {"n": "Port Klang", "c": "Malaysia", "lat": 3.0, "lon": 101.39, "r": "asia", "hub": false},
  {"n": "Tanjung Pelepas", "c": "Malaysia", "lat": 1.36, "lon": 103.55, "r": "asia", "hub": false},
  {"n": "Laem Chabang", "c": "Thailand", "lat": 13.08, "lon": 100.88, "r": "asia", "hub": false},
  {"n": "Cai Mep", "c": "Vietnam", "lat": 10.53, "lon": 107.02, "r": "asia", "hub": false},
  {"n": "Tanjung Priok", "c": "Indonesia", "lat": -6.1, "lon": 106.88, "r": "asia", "hub": false},
  {"n": "Manila", "c": "Philippines", "lat": 14.59, "lon": 120.96, "r": "asia", "hub": false},
  {"n": "Shanghai", "c": "China", "lat": 31.23, "lon": 121.49, "r": "east-asia", "hub": true},
  {"n": "Ningbo-Zhoushan", "c": "China", "lat": 29.87, "lon": 121.88, "r": "east-asia", "hub": false},
  {"n": "Shenzhen", "c": "China", "lat": 22.49, "lon": 113.88, "r": "east-asia", "hub": false},
  {"n": "Hong Kong", "c": "China", "lat": 22.32, "lon": 114.13, "r": "east-asia", "hub": false},
  {"n": "Qingdao", "c": "China", "lat": 36.08, "lon": 120.32, "r": "east-asia", "hub": false},
  {"n": "Busan", "c": "South Korea", "lat": 35.1, "lon": 129.04, "r": "east-asia", "hub": false},
  {"n": "Kaohsiung", "c": "Taiwan", "lat": 22.61, "lon": 120.28, "r": "east-asia", "hub": false},
  {"n": "Yokohama", "c": "Japan", "lat": 35.45, "lon": 139.67, "r": "east-asia", "hub": false},
  {"n": "Rotterdam", "c": "Netherlands", "lat": 51.95, "lon": 4.05, "r": "europe", "hub": true},
  {"n": "Antwerp-Bruges", "c": "Belgium", "lat": 51.26, "lon": 4.4, "r": "europe", "hub": false},
  {"n": "Hamburg", "c": "Germany", "lat": 53.54, "lon": 9.97, "r": "europe", "hub": false},
  {"n": "Felixstowe", "c": "United Kingdom", "lat": 51.95, "lon": 1.32, "r": "europe", "hub": false},
  {"n": "Le Havre", "c": "France", "lat": 49.48, "lon": 0.11, "r": "europe", "hub": false},
  {"n": "Algeciras", "c": "Spain", "lat": 36.13, "lon": -5.44, "r": "europe", "hub": false},
  {"n": "Valencia", "c": "Spain", "lat": 39.44, "lon": -0.32, "r": "europe", "hub": false},
  {"n": "Genoa", "c": "Italy", "lat": 44.41, "lon": 8.92, "r": "europe", "hub": false},
  {"n": "Piraeus", "c": "Greece", "lat": 37.94, "lon": 23.64, "r": "europe", "hub": false},
  {"n": "Istanbul (Ambarli)", "c": "Türkiye", "lat": 40.97, "lon": 28.69, "r": "europe", "hub": false},
  {"n": "Oslo", "c": "Norway", "lat": 59.9, "lon": 10.73, "r": "nordic", "hub": false},
  {"n": "Bergen", "c": "Norway", "lat": 60.4, "lon": 5.3, "r": "nordic", "hub": false},
  {"n": "Stavanger", "c": "Norway", "lat": 58.97, "lon": 5.74, "r": "nordic", "hub": false},
  {"n": "Trondheim", "c": "Norway", "lat": 63.44, "lon": 10.4, "r": "nordic", "hub": false},
  {"n": "Narvik", "c": "Norway", "lat": 68.43, "lon": 17.4, "r": "nordic", "hub": false},
  {"n": "Helsinki", "c": "Finland", "lat": 60.16, "lon": 24.96, "r": "nordic", "hub": false},
  {"n": "HaminaKotka", "c": "Finland", "lat": 60.46, "lon": 26.95, "r": "nordic", "hub": false},
  {"n": "Turku", "c": "Finland", "lat": 60.43, "lon": 22.23, "r": "nordic", "hub": false},
  {"n": "Rauma", "c": "Finland", "lat": 61.13, "lon": 21.47, "r": "nordic", "hub": false},
  {"n": "Kokkola", "c": "Finland", "lat": 63.86, "lon": 23.03, "r": "nordic", "hub": false},
  {"n": "Copenhagen", "c": "Denmark", "lat": 55.69, "lon": 12.6, "r": "nordic", "hub": false},
  {"n": "Aarhus", "c": "Denmark", "lat": 56.15, "lon": 10.22, "r": "nordic", "hub": false},
  {"n": "Fredericia", "c": "Denmark", "lat": 55.56, "lon": 9.75, "r": "nordic", "hub": false},
  {"n": "Esbjerg", "c": "Denmark", "lat": 55.47, "lon": 8.43, "r": "nordic", "hub": false},
  {"n": "Aalborg", "c": "Denmark", "lat": 57.05, "lon": 9.92, "r": "nordic", "hub": false},
  {"n": "Port Said", "c": "Egypt", "lat": 31.26, "lon": 32.3, "r": "africa", "hub": true},
  {"n": "Tanger Med", "c": "Morocco", "lat": 35.89, "lon": -5.5, "r": "africa", "hub": false},
  {"n": "Djibouti", "c": "Djibouti", "lat": 11.6, "lon": 43.13, "r": "africa", "hub": false},
  {"n": "Mombasa", "c": "Kenya", "lat": -4.06, "lon": 39.67, "r": "africa", "hub": false},
  {"n": "Dar es Salaam", "c": "Tanzania", "lat": -6.83, "lon": 39.3, "r": "africa", "hub": false},
  {"n": "Durban", "c": "South Africa", "lat": -29.87, "lon": 31.03, "r": "africa", "hub": true},
  {"n": "Cape Town", "c": "South Africa", "lat": -33.91, "lon": 18.43, "r": "africa", "hub": false},
  {"n": "Lagos (Apapa)", "c": "Nigeria", "lat": 6.44, "lon": 3.37, "r": "africa", "hub": false},
  {"n": "Abidjan", "c": "Côte d'Ivoire", "lat": 5.27, "lon": -4.01, "r": "africa", "hub": false},
  {"n": "Vancouver", "c": "Canada", "lat": 49.29, "lon": -123.11, "r": "americas", "hub": false},
  {"n": "Montreal", "c": "Canada", "lat": 45.5, "lon": -73.55, "r": "americas", "hub": false},
  {"n": "Halifax", "c": "Canada", "lat": 44.64, "lon": -63.57, "r": "americas", "hub": false},
  {"n": "New York / New Jersey", "c": "USA", "lat": 40.67, "lon": -74.08, "r": "americas", "hub": true},
  {"n": "Savannah", "c": "USA", "lat": 32.08, "lon": -81.09, "r": "americas", "hub": false},
  {"n": "Houston", "c": "USA", "lat": 29.73, "lon": -95.27, "r": "americas", "hub": true},
  {"n": "Los Angeles / Long Beach", "c": "USA", "lat": 33.75, "lon": -118.22, "r": "americas", "hub": true},
  {"n": "Oakland", "c": "USA", "lat": 37.8, "lon": -122.3, "r": "americas", "hub": false},
  {"n": "Seattle", "c": "USA", "lat": 47.58, "lon": -122.35, "r": "americas", "hub": false},
  {"n": "Tacoma", "c": "USA", "lat": 47.27, "lon": -122.41, "r": "americas", "hub": false},
  {"n": "San Diego", "c": "USA", "lat": 32.69, "lon": -117.15, "r": "americas", "hub": false},
  {"n": "New Orleans", "c": "USA", "lat": 29.93, "lon": -90.06, "r": "americas", "hub": false},
  {"n": "Corpus Christi", "c": "USA", "lat": 27.81, "lon": -97.4, "r": "americas", "hub": false},
  {"n": "Galveston", "c": "USA", "lat": 29.31, "lon": -94.8, "r": "americas", "hub": false},
  {"n": "Port Arthur", "c": "USA", "lat": 29.86, "lon": -93.94, "r": "americas", "hub": false},
  {"n": "Lake Charles", "c": "USA", "lat": 30.21, "lon": -93.25, "r": "americas", "hub": false},
  {"n": "Mobile", "c": "USA", "lat": 30.7, "lon": -88.04, "r": "americas", "hub": false},
  {"n": "Boston", "c": "USA", "lat": 42.34, "lon": -71.02, "r": "americas", "hub": false},
  {"n": "Philadelphia", "c": "USA", "lat": 39.89, "lon": -75.14, "r": "americas", "hub": false},
  {"n": "Baltimore", "c": "USA", "lat": 39.25, "lon": -76.54, "r": "americas", "hub": false},
  {"n": "Norfolk", "c": "USA", "lat": 36.92, "lon": -76.33, "r": "americas", "hub": false},
  {"n": "Charleston", "c": "USA", "lat": 32.79, "lon": -79.93, "r": "americas", "hub": false},
  {"n": "Jacksonville", "c": "USA", "lat": 30.39, "lon": -81.55, "r": "americas", "hub": false},
  {"n": "Miami", "c": "USA", "lat": 25.77, "lon": -80.17, "r": "americas", "hub": false},
  {"n": "Port Everglades", "c": "USA", "lat": 26.09, "lon": -80.12, "r": "americas", "hub": false},
  {"n": "Tampa", "c": "USA", "lat": 27.93, "lon": -82.44, "r": "americas", "hub": false},
  {"n": "Port Canaveral", "c": "USA", "lat": 28.41, "lon": -80.61, "r": "americas", "hub": false},
  {"n": "Panama Canal", "c": "Panama", "lat": 8.95, "lon": -79.57, "r": "americas", "hub": true},
  {"n": "Cartagena", "c": "Colombia", "lat": 10.39, "lon": -75.53, "r": "americas", "hub": false},
  {"n": "Santos", "c": "Brazil", "lat": -23.96, "lon": -46.3, "r": "americas", "hub": true},
  {"n": "Callao", "c": "Peru", "lat": -12.05, "lon": -77.15, "r": "americas", "hub": false},
  {"n": "Buenos Aires", "c": "Argentina", "lat": -34.6, "lon": -58.37, "r": "americas", "hub": false},
  {"n": "Fremantle", "c": "Australia", "lat": -32.05, "lon": 115.74, "r": "oceania", "hub": false},
  {"n": "Melbourne", "c": "Australia", "lat": -37.84, "lon": 144.93, "r": "oceania", "hub": false},
  {"n": "Sydney", "c": "Australia", "lat": -33.97, "lon": 151.22, "r": "oceania", "hub": true},
  {"n": "Brisbane", "c": "Australia", "lat": -27.38, "lon": 153.17, "r": "oceania", "hub": false},
  {"n": "Auckland", "c": "New Zealand", "lat": -36.84, "lon": 174.77, "r": "oceania", "hub": false}
];

// Main ocean lanes between the big hubs, drawn in the "Any port, worldwide" chapter. [lat, lon] waypoints.
const WORLD_LANES = [
  [[51.95, 4.05], [51.3, 2.2], [50.6, 0.5], [49.6, -3.5], [49.0, -7.0], [47.0, -20.0], [44.0, -40.0], [41.5, -58.0], [40.4, -70.0], [40.45, -73.9]],
  [[31.0, 122.6], [30.5, 131.5], [33.0, 140.0], [38.0, 155.0], [43.0, 170.0], [45.0, 185.0], [44.0, 200.0], [40.0, 220.0], [35.0, 235.0], [33.7, 241.7]],
  [[33.7, -118.3], [30.0, -117.0], [22.0, -110.0], [15.0, -98.0], [9.5, -86.5], [7.0, -79.8], [8.9, -79.5], [9.4, -79.9], [12.0, -79.0], [16.5, -77.0], [19.9, -73.9], [23.5, -74.0], [28.0, -76.5], [33.0, -76.0], [37.0, -74.5], [40.45, -73.9]],
  [[12.0, -79.0], [17.0, -82.0], [21.7, -85.9], [25.0, -89.0], [28.0, -93.0], [29.3, -94.7]],
  [[-24.0, -46.3], [-22.0, -40.0], [-13.0, -36.0], [-6.0, -33.0], [3.0, -29.0], [12.0, -27.0], [25.0, -22.0], [36.0, -14.0], [43.5, -10.5], [48.3, -6.0], [49.4, -3.0], [50.6, 0.5], [51.3, 2.2], [51.95, 4.05]],
  [[35.9, -5.6], [35.5, -8.0], [31.2, -11.2], [28.3, -13.3], [26.0, -15.4], [21.0, -18.5], [14.5, -18.5], [8.0, -15.0], [4.0, -8.0], [4.5, -2.0], [5.6, 1.0], [6.4, 3.4]]
];

Object.assign(SLG, { HQ, OFFICES, PORTS, PORT_LABELS, ROUTES, STRAITS, SHIP_HOTSPOTS, WORLD_PORTS, WORLD_LANES });
})();
