/**
 * SPEED RUSH 3D — Showroom Car Catalog (14 Vehicles) & Kathmandu Valley Track Metadata
 * Fictional Speed Rush badge names paired with clear inspiration labels (no copied trademark logos).
 */
const CARS_CATALOG = [
  {
    id: 'apex-gtr',
    name: 'Apex GT-R',
    brand: 'Speed Rush',
    inspiredBy: 'Starter GT Coupe',
    category: 'Sports',
    soundProfile: 'supercar',
    price: 0,
    defaultColor: '#00c8ff',
    baseSpeed: 248,
    baseAccel: 64,
    baseHandling: 72,
    baseBraking: 70,
    baseEngine: 62,
    description: 'Balanced twin-turbo street coupe with clearcoat aero bodywork — free starter machine.',
    sortOrder: 1
  },
  {
    id: 'mg-cyberster',
    name: 'SR Cyberster EV',
    brand: 'MG Tribute',
    inspiredBy: 'Inspired by MG Cyberster',
    category: 'Electric Roadster',
    soundProfile: 'electric',
    price: 1800,
    defaultColor: '#b80f28',
    baseSpeed: 266,
    baseAccel: 84,
    baseHandling: 82,
    baseBraking: 78,
    baseEngine: 76,
    description: 'Low wide open-top electric roadster with boomerang LEDs, sculpted fenders, and instant torque.',
    sortOrder: 2
  },
  {
    id: 'bmw-m4',
    name: 'Bavaria M4 Comp',
    brand: 'BMW Tribute',
    inspiredBy: 'Inspired by BMW M4',
    category: 'Sports',
    soundProfile: 'muscle',
    price: 2800,
    defaultColor: '#1e6bd6',
    baseSpeed: 276,
    baseAccel: 76,
    baseHandling: 84,
    baseBraking: 80,
    baseEngine: 78,
    description: 'Track-honed coupe featuring sculpted twin-kidney intakes, carbon roof, and crisp rear-wheel balance.',
    sortOrder: 3
  },
  {
    id: 'bmw-m5',
    name: 'Bavaria M5 CS',
    brand: 'BMW Tribute',
    inspiredBy: 'Inspired by BMW M5',
    category: 'Sports',
    soundProfile: 'muscle',
    price: 3800,
    defaultColor: '#1f4d3a',
    baseSpeed: 286,
    baseAccel: 80,
    baseHandling: 80,
    baseBraking: 82,
    baseEngine: 84,
    description: 'Executive super-sedan with flared arches, quad exhaust roar, and gold-bronze track accents.',
    sortOrder: 4
  },
  {
    id: 'audi-rs7',
    name: 'Valkyr RS7 Sportback',
    brand: 'Audi Tribute',
    inspiredBy: 'Inspired by Audi RS7',
    category: 'Sports',
    soundProfile: 'muscle',
    price: 4800,
    defaultColor: '#3a4250',
    baseSpeed: 292,
    baseAccel: 82,
    baseHandling: 81,
    baseBraking: 82,
    baseEngine: 85,
    description: 'Widebody V8 sportback with laser headlamps, sloping fastback silhouette, and full-width LED bar.',
    sortOrder: 5
  },
  {
    id: 'denza-z9gt',
    name: 'Zenith Z9 GT',
    brand: 'DENZA Tribute',
    inspiredBy: 'Inspired by DENZA Z9 GT',
    category: 'Electric GT',
    soundProfile: 'electric',
    price: 5500,
    defaultColor: '#0f766e',
    baseSpeed: 298,
    baseAccel: 88,
    baseHandling: 84,
    baseBraking: 84,
    baseEngine: 86,
    description: 'Emerald shooting-brake GT fastback featuring roof LiDAR pod, dual-blade DRLs, and white-leather cabin.',
    sortOrder: 6
  },
  {
    id: 'bmw-m8',
    name: 'Bavaria M8 Gran',
    brand: 'BMW Tribute',
    inspiredBy: 'Inspired by BMW M8',
    category: 'Sports',
    soundProfile: 'muscle',
    price: 6800,
    defaultColor: '#0f172a',
    baseSpeed: 304,
    baseAccel: 83,
    baseHandling: 85,
    baseBraking: 84,
    baseEngine: 87,
    description: 'Long-hood flagship grand tourer sculpted for effortless high-speed Kathmandu highway blasts.',
    sortOrder: 7
  },
  {
    id: 'audi-r8',
    name: 'Valkyr R8 V10',
    brand: 'Audi Tribute',
    inspiredBy: 'Inspired by Audi R8',
    category: 'Supercar',
    soundProfile: 'supercar',
    price: 8500,
    defaultColor: '#e2e8f0',
    baseSpeed: 318,
    baseAccel: 87,
    baseHandling: 89,
    baseBraking: 87,
    baseEngine: 89,
    description: 'Mid-engine V10 icon with carbon sideblades, screaming redline, and surgical turn-in grip.',
    sortOrder: 8
  },
  {
    id: 'ferrari-296',
    name: 'Corso 296 GTB',
    brand: 'Ferrari Tribute',
    inspiredBy: 'Inspired by Ferrari 296 GTB',
    category: 'Supercar',
    soundProfile: 'supercar',
    price: 11500,
    defaultColor: '#d91424',
    baseSpeed: 328,
    baseAccel: 90,
    baseHandling: 91,
    baseBraking: 90,
    baseEngine: 91,
    description: 'Sculpted Italian berlinetta with flying buttresses, wraparound visor glass, and central exhaust.',
    sortOrder: 9
  },
  {
    id: 'lamborghini-temerario',
    name: 'Toro Temerario',
    brand: 'Lamborghini Tribute',
    inspiredBy: 'Inspired by Lamborghini Temerario',
    category: 'Supercar',
    soundProfile: 'supercar',
    price: 14500,
    defaultColor: '#0066e6',
    baseSpeed: 336,
    baseAccel: 92,
    baseHandling: 92,
    baseBraking: 91,
    baseEngine: 93,
    description: 'Razor-sharp wedge supercar sporting iconic hexagonal bumper DRLs, deep intakes, and mesh wheels.',
    sortOrder: 10
  },
  {
    id: 'ferrari-sf90',
    name: 'Corso SF90 Stradale',
    brand: 'Ferrari Tribute',
    inspiredBy: 'Inspired by Ferrari SF90 Stradale',
    category: 'Hypercar',
    soundProfile: 'supercar',
    price: 18000,
    defaultColor: '#ff1f1f',
    baseSpeed: 346,
    baseAccel: 95,
    baseHandling: 93,
    baseBraking: 93,
    baseEngine: 95,
    description: 'Hybrid hyper-berlinetta featuring active twin rear aero, quad LED lamps, and blistering launch.',
    sortOrder: 11
  },
  {
    id: 'lamborghini-revuelto',
    name: 'Toro Revuelto V12',
    brand: 'Lamborghini Tribute',
    inspiredBy: 'Inspired by Lamborghini Revuelto',
    category: 'Hypercar',
    soundProfile: 'supercar',
    price: 22500,
    defaultColor: '#ff6600',
    baseSpeed: 356,
    baseAccel: 96,
    baseHandling: 94,
    baseBraking: 94,
    baseEngine: 97,
    description: 'V12 flagship monster with Y-signature LED lights, high-mount twin hex exhausts, and exposed deck.',
    sortOrder: 12
  },
  {
    id: 'formula-open',
    name: 'Volt Formula Pro',
    brand: 'Formula Racing',
    inspiredBy: 'Formula-Style Open-Wheel',
    category: 'Formula Racing',
    soundProfile: 'formula',
    price: 26000,
    defaultColor: '#00d8ff',
    baseSpeed: 364,
    baseAccel: 97,
    baseHandling: 97,
    baseBraking: 97,
    baseEngine: 97,
    description: 'Exposed wide-slick open-wheel single-seater with front/rear aero wings and titanium halo.',
    sortOrder: 13
  },
  {
    id: 'formula-1',
    name: 'Apex F1-26',
    brand: 'Formula Racing',
    inspiredBy: 'Formula 1 Grand Prix',
    category: 'Formula Racing',
    soundProfile: 'formula',
    price: 32000,
    defaultColor: '#e11d48',
    baseSpeed: 382,
    baseAccel: 99,
    baseHandling: 99,
    baseBraking: 99,
    baseEngine: 99,
    description: 'Pinnacle Grand Prix car with multi-element front wing, venturi sidepods, DRS wing, and F1 rain light.',
    sortOrder: 14
  }
];

const UPGRADE_COSTS = {
  1: 450,  // Level 1 -> 2
  2: 900,  // Level 2 -> 3
  3: 1600, // Level 3 -> 4
  4: 2800  // Level 4 -> 5
};

const VALID_WHEEL_STYLES = new Set([
  'multi-spoke',
  'mesh-y',
  'aero-carbon',
  'star-forged',
  'centerlock'
]);

// All 6 Kathmandu Valley tracks + legacy Stage 2 aliases for older DB history rows
const VALID_MAPS = new Set([
  'ktm-city',
  'pashupatinath',
  'boudhanath',
  'swayambhunath',
  'nagarkot',
  'bhaktapur',
  'modern-city',
  'desert-highway',
  'mountain-road',
  'night-city',
  'forest-highway',
  'racing-circuit'
]);

const MAP_CHALLENGES = {
  'ktm-city': {
    id: 'chal-ktm-city',
    title: 'Kathmandu Sprinter',
    description: 'Score 2,800+ points in Kathmandu City Circuit',
    rewardCoins: 600
  },
  'pashupatinath': {
    id: 'chal-pashupatinath',
    title: 'Bagmati Breeze',
    description: 'Hit 240+ KM/H along Pashupatinath Road',
    rewardCoins: 700
  },
  'boudhanath': {
    id: 'chal-boudhanath',
    title: 'Stupa Champion',
    description: 'Reach 1,800m on Boudhanath Circuit',
    rewardCoins: 800
  },
  'swayambhunath': {
    id: 'chal-swayambhunath',
    title: 'Hilltop Climber',
    description: 'Finish a 2,000m climb at Swayambhunath',
    rewardCoins: 900
  },
  'nagarkot': {
    id: 'chal-nagarkot',
    title: 'Himalayan King',
    description: 'Win a race on Nagarkot Mountain Highway',
    rewardCoins: 1100
  },
  'bhaktapur': {
    id: 'chal-bhaktapur',
    title: 'Heritage Master',
    description: 'Win on Bhaktapur Heritage Circuit',
    rewardCoins: 1200
  }
};

function computeEffectiveMaxSpeed(car, upgrades) {
  const speedLvl = upgrades?.speed_level || upgrades?.speed || 1;
  const engineLvl = upgrades?.engine_level || upgrades?.engine || 1;
  return car.baseSpeed + (speedLvl - 1) * 10 + (engineLvl - 1) * 5;
}

module.exports = {
  CARS_CATALOG,
  UPGRADE_COSTS,
  VALID_WHEEL_STYLES,
  VALID_MAPS,
  MAP_CHALLENGES,
  computeEffectiveMaxSpeed
};
