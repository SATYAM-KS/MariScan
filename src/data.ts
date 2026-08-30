import { Vessel, SpillIncident } from './types';

export interface OffshorePlatform {
  id: string;
  name: string;
  block: string;
  operator: string;
  depthMeters: number;
  lat: number;
  lon: number;
  status: 'active' | 'drilling' | 'standby';
}

export interface BuoyStation {
  id: string;
  name: string;
  lat: number;
  lon: number;
  waveHeightMeters: number;
  wavePeriodSec: number;
  waterTempCelsius: number;
  windSpeedKnots: number;
  windDirDeg: number;
  pressureHpa: number;
}

export const INITIAL_VESSELS: Vessel[] = [
  {
    id: 'VSL-8831',
    name: 'OCEANIC VOYAGER',
    mmsi: '367123456',
    speed: 12.4,
    heading: 48,
    lat: 28.538,
    lon: -90.231,
    status: 'suspect',
    matchProbability: 94.2,
    timeOfIntercept: '04:22:15 UTC',
    proximityAtT0: '0.4 NM',
    flag: 'Panama',
    type: 'Crude Oil Tanker'
  },
  {
    id: 'VSL-7492',
    name: 'BALTIC SEA',
    mmsi: '211345980',
    speed: 0.2,
    heading: 180,
    lat: 28.582,
    lon: -90.312,
    status: 'normal',
    matchProbability: 12.0,
    timeOfIntercept: '03:10:00 UTC',
    proximityAtT0: '8.2 NM',
    flag: 'Liberia',
    type: 'Bulk Carrier'
  },
  {
    id: 'VSL-3109',
    name: 'STELLAR DOMAIN',
    mmsi: '477192834',
    speed: 8.5,
    heading: 210,
    lat: 28.490,
    lon: -90.150,
    status: 'normal',
    matchProbability: 8.4,
    timeOfIntercept: '02:45:10 UTC',
    proximityAtT0: '11.5 NM',
    flag: 'Marshall Islands',
    type: 'Container Ship'
  },
  {
    id: 'VSL-5521',
    name: 'NORDIC PRINCE',
    mmsi: '257891230',
    speed: 14.1,
    heading: 340,
    lat: 28.620,
    lon: -90.410,
    status: 'normal',
    matchProbability: 3.1,
    timeOfIntercept: '01:30:20 UTC',
    proximityAtT0: '14.8 NM',
    flag: 'Norway',
    type: 'Chemical Tanker'
  },
  {
    id: 'VSL-1011',
    name: 'CG CUTTER VALIANT',
    mmsi: '338900111',
    speed: 22.0,
    heading: 135,
    lat: 28.510,
    lon: -90.280,
    status: 'responder',
    matchProbability: 0.0,
    timeOfIntercept: '05:00:00 UTC',
    proximityAtT0: '4.5 NM',
    flag: 'US Coast Guard',
    type: 'Patrol Cutter'
  }
];

export const OFFSHORE_PLATFORMS: OffshorePlatform[] = [
  {
    id: 'PLT-MC252',
    name: 'MISSISSIPPI CANYON DRILLER A',
    block: 'MC-252',
    operator: 'Deepwater Horizons LLC',
    depthMeters: 1520,
    lat: 28.736,
    lon: -88.365,
    status: 'active',
  },
  {
    id: 'PLT-THUNDER',
    name: 'THUNDER HORSE PDQ',
    block: 'MC-778',
    operator: 'BP / ExxonMobil',
    depthMeters: 1840,
    lat: 28.192,
    lon: -88.495,
    status: 'active',
  },
  {
    id: 'PLT-OLYMPUS',
    name: 'OLYMPUS TLP MARS B',
    block: 'MC-807',
    operator: 'Shell Offshore',
    depthMeters: 940,
    lat: 28.156,
    lon: -89.215,
    status: 'active',
  },
  {
    id: 'PLT-ATLANTIS',
    name: 'ATLANTIS PQ PLATFORM',
    block: 'GC-743',
    operator: 'BP Exploration',
    depthMeters: 2150,
    lat: 27.202,
    lon: -90.035,
    status: 'active',
  }
];

export const NOAA_BUOYS: BuoyStation[] = [
  {
    id: 'NDBC-42001',
    name: 'NOAA Station 42001 (Mid Gulf)',
    lat: 25.888,
    lon: -89.658,
    waveHeightMeters: 1.8,
    wavePeriodSec: 7.2,
    waterTempCelsius: 26.4,
    windSpeedKnots: 14.8,
    windDirDeg: 68,
    pressureHpa: 1014.2,
  },
  {
    id: 'NDBC-42040',
    name: 'NOAA Station 42040 (Luke Offshore)',
    lat: 29.214,
    lon: -88.226,
    waveHeightMeters: 1.4,
    wavePeriodSec: 6.5,
    waterTempCelsius: 27.1,
    windSpeedKnots: 12.2,
    windDirDeg: 75,
    pressureHpa: 1015.0,
  }
];

export const INITIAL_INCIDENTS: SpillIncident[] = [
  {
    id: 'INC-992-CRIT',
    code: 'INC-992-CRIT',
    title: 'Anomalous Spread in Sector 7a (Mississippi Canyon)',
    description: 'Large-scale synthetic aperture radar (SAR) confirmed heavy crude oil plume detected intersecting primary South Pass navigation fairway. Expansion rate +2.4 m²/sec. Coast Guard Cutter Valiant dispatched.',
    severity: 'critical',
    status: 'UNDER INVESTIGATION',
    lat: 28.538,
    lon: -90.231,
    coordinatesFormatted: '28°32\'16.8"N, 90°13\'51.6"W',
    detectedAgo: '-12m 45s',
    timestamp: '08:42:11 UTC',
    estimatedArea: 14.2,
    substance: 'Crude Oil (Heavy Viscous)',
    confidenceScore: 94,
    expansionRate: '+2.4 m²/sec',
    windSpeed: '15 kts ENE',
    currentSpeed: '1.2 kts NE (Loop Current Eddy)',
    seaState: '3 (Moderate Swell)',
    suspectVessel: 'OCEANIC VOYAGER'
  },
  {
    id: 'INC-991-WARN',
    code: 'INC-991-WARN',
    title: 'Vessel Corridor Deviation & Bilge Venting',
    description: 'Bulk carrier Baltic Sea exhibited suspicious course deviation outside deepwater lane with trailing iridescent surface sheen.',
    severity: 'warning',
    status: 'REPORTED',
    lat: 28.582,
    lon: -90.312,
    coordinatesFormatted: '28°34\'55.2"N, 90°18\'43.2"W',
    detectedAgo: '-1h 22m',
    timestamp: '07:35:00 UTC',
    estimatedArea: 3.8,
    substance: 'Refined Fuel / Bilge Waste',
    confidenceScore: 78,
    expansionRate: '+0.8 m²/sec',
    windSpeed: '12 kts NW',
    currentSpeed: '0.9 kts S',
    seaState: '2 (Slight)',
    suspectVessel: 'BALTIC SEA'
  },
  {
    id: 'INC-990-INFO',
    code: 'INC-990-INFO',
    title: 'Thermal Dissipation Plume Cleared',
    description: 'Thermal anomaly confirmed as authorized platform cooling discharge. Dissipated with no hydrocarbons detected.',
    severity: 'info',
    status: 'RESOLVED',
    lat: 28.490,
    lon: -90.150,
    coordinatesFormatted: '28°29\'24.0"N, 90°09\'00.0"W',
    detectedAgo: '-4h 10m',
    timestamp: '04:45:00 UTC',
    estimatedArea: 0.5,
    substance: 'Thermal Effluent (Water)',
    confidenceScore: 98,
    expansionRate: '0.0 m²/sec',
    windSpeed: '8 kts W',
    currentSpeed: '0.5 kts SW',
    seaState: '1 (Calm)'
  }
];
