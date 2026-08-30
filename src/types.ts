export type ScreenId = 'monitoring' | 'analysis' | 'vessel-tracker' | 'alerts' | 'documentation';

export interface Vessel {
  id: string;
  name: string;
  mmsi: string;
  speed: number;
  heading: number;
  lat: number;
  lon: number;
  status: 'suspect' | 'normal' | 'responder';
  matchProbability?: number;
  timeOfIntercept?: string;
  proximityAtT0?: string;
  flag?: string;
  type?: string;
}

export interface SpillIncident {
  id: string;
  code: string;
  title: string;
  description: string;
  severity: 'critical' | 'warning' | 'info';
  status: 'UNDER INVESTIGATION' | 'REPORTED' | 'RESOLVED';
  lat: number;
  lon: number;
  coordinatesFormatted: string;
  detectedAgo: string;
  timestamp: string;
  estimatedArea: number; // in km2
  substance: string;
  confidenceScore: number;
  expansionRate: string;
  windSpeed: string;
  currentSpeed: string;
  seaState: string;
  suspectVessel?: string;
}

export interface MapLayerSettings {
  sarFeed: boolean;
  thermalOverlay: boolean;
  vesselVectors: boolean;
  driftPrediction: boolean;
  tacticalGrid: boolean;
  bathymetry: boolean;
}
