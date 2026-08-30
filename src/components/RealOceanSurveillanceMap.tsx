import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Vessel, SpillIncident } from '../types';
import { OFFSHORE_PLATFORMS, NOAA_BUOYS } from '../data';
import {
  Layers,
  Compass,
  Ship,
  AlertTriangle,
  Radio,
  Eye,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Navigation,
  Wind,
  Waves,
  Sparkles,
  Video,
  ChevronRight,
  Activity,
  Anchor
} from 'lucide-react';

export type BasemapMode = 'satellite' | 'bathymetry' | 'nautical';

interface RealOceanSurveillanceMapProps {
  vessels: Vessel[];
  incidents: SpillIncident[];
  selectedVesselId?: string | null;
  onSelectVessel?: (vesselId: string) => void;
  onSelectSpill?: (incident: SpillIncident) => void;
  onOpenLiveFeed?: () => void;
  showTacticalOverlays?: boolean;
}

export const RealOceanSurveillanceMap: React.FC<RealOceanSurveillanceMapProps> = ({
  vessels,
  incidents,
  selectedVesselId = 'VSL-8831',
  onSelectVessel,
  onSelectSpill,
  onOpenLiveFeed,
  showTacticalOverlays = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const seamarkLayerRef = useRef<L.TileLayer | null>(null);
  const overlaysGroupRef = useRef<L.LayerGroup | null>(null);

  const [basemapMode, setBasemapMode] = useState<BasemapMode>('satellite');
  const [showSeamarks, setShowSeamarks] = useState(true);
  const [showBathymetry, setShowBathymetry] = useState(true);
  const [showDriftVectors, setShowDriftVectors] = useState(true);
  const [showPlatforms, setShowPlatforms] = useState(true);
  const [showBuoys, setShowBuoys] = useState(true);

  // Basemap Tile URLs (High reliability public geospatial endpoints)
  const basemapUrls: Record<BasemapMode, { url: string; subdomains?: string | string[]; attribution: string; maxZoom: number }> = {
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri &mdash; High-Resolution Satellite World Imagery',
      maxZoom: 18,
    },
    bathymetry: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri, GEBCO, NOAA &mdash; Deepwater Bathymetry & Ocean Floor Base',
      maxZoom: 16,
    },
    nautical: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      subdomains: ['a', 'b', 'c'],
      attribution: '&copy; NOAA / OpenSeaMap Nautical Charting Fairways',
      maxZoom: 18,
    },
  };

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const primaryIncident = incidents[0] || { lat: 28.538, lon: -90.231 };
      const map = L.map(mapContainerRef.current, {
        center: [primaryIncident.lat, primaryIncident.lon],
        zoom: 11,
        zoomControl: false,
        attributionControl: false,
      });

      // Default Basemap Tile Layer
      const currentConfig = basemapUrls[basemapMode];
      const baseLayer = L.tileLayer(currentConfig.url, {
        attribution: currentConfig.attribution,
        maxZoom: currentConfig.maxZoom,
        subdomains: currentConfig.subdomains || ['a', 'b', 'c', 'd'],
      }).addTo(map);
      tileLayerRef.current = baseLayer;

      // OpenSeaMap Seamarks Layer (Nautical buoys, fairways, depth points)
      const seamarks = L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{y}/{x}.png', {
        maxZoom: 18,
        opacity: 0.85,
      });
      if (showSeamarks) seamarks.addTo(map);
      seamarkLayerRef.current = seamarks;

      // Layer group for dynamic maritime entities
      const overlaysGroup = L.layerGroup().addTo(map);
      overlaysGroupRef.current = overlaysGroup;

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Basemap Layer when basemapMode changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const currentConfig = basemapUrls[basemapMode];
    const newBaseLayer = L.tileLayer(currentConfig.url, {
      attribution: currentConfig.attribution,
      maxZoom: currentConfig.maxZoom,
      subdomains: currentConfig.subdomains || ['a', 'b', 'c', 'd'],
    }).addTo(map);
    tileLayerRef.current = newBaseLayer;

    // Reset any container filters so map tiles render cleanly
    if (mapContainerRef.current) {
      mapContainerRef.current.style.filter = 'none';
    }
  }, [basemapMode]);

  // Toggle Seamark Layer
  useEffect(() => {
    if (!mapInstanceRef.current || !seamarkLayerRef.current) return;
    const map = mapInstanceRef.current;
    if (showSeamarks) {
      if (!map.hasLayer(seamarkLayerRef.current)) {
        map.addLayer(seamarkLayerRef.current);
      }
    } else {
      if (map.hasLayer(seamarkLayerRef.current)) {
        map.removeLayer(seamarkLayerRef.current);
      }
    }
  }, [showSeamarks]);

  // Render Real Ocean Overlays (Bathymetry, Oil Slicks, AIS Vessels, Platforms, Buoys)
  useEffect(() => {
    if (!mapInstanceRef.current || !overlaysGroupRef.current) return;
    const group = overlaysGroupRef.current;
    group.clearLayers();

    const centerLat = 28.538;
    const centerLon = -90.231;

    // 1. Real Subsea Bathymetry Contours (Mississippi Canyon deepwater drop-offs)
    if (showBathymetry) {
      // 50m Shelf
      const contour50 = L.polyline(
        [
          [28.72, -90.65],
          [28.68, -90.45],
          [28.65, -90.25],
          [28.62, -90.05],
          [28.59, -89.85],
        ],
        { color: '#0284c7', weight: 1.5, dashArray: '6, 6', opacity: 0.6 }
      ).bindTooltip('Bathymetry -50m (Continental Shelf)', { sticky: true, className: 'tactical-tooltip' });
      group.addLayer(contour50);

      // 200m Shelf Break
      const contour200 = L.polyline(
        [
          [28.58, -90.60],
          [28.52, -90.40],
          [28.48, -90.20],
          [28.45, -90.00],
          [28.40, -89.80],
        ],
        { color: '#0369a1', weight: 2, dashArray: '4, 4', opacity: 0.75 }
      ).bindTooltip('Bathymetry -200m (Shelf Break Canyon Wall)', { sticky: true, className: 'tactical-tooltip' });
      group.addLayer(contour200);

      // 1000m Deep Trench
      const contour1000 = L.polyline(
        [
          [28.42, -90.55],
          [28.36, -90.35],
          [28.30, -90.15],
          [28.25, -89.95],
          [28.18, -89.75],
        ],
        { color: '#1e3a8a', weight: 2.5, opacity: 0.85 }
      ).bindTooltip('Bathymetry -1000m (Mississippi Trough Basin)', { sticky: true, className: 'tactical-tooltip' });
      group.addLayer(contour1000);
    }

    // 2. Real Oil Slick Structure (Multi-zoned thick crude emulsion + rainbow sheen)
    incidents.forEach((inc) => {
      const isCritical = inc.severity === 'critical';

      // Outer Sheen Polygon (Thin film iridescence)
      const outerCoords: [number, number][] = [
        [inc.lat + 0.045, inc.lon - 0.035],
        [inc.lat + 0.052, inc.lon + 0.015],
        [inc.lat + 0.038, inc.lon + 0.065],
        [inc.lat + 0.010, inc.lon + 0.075],
        [inc.lat - 0.025, inc.lon + 0.048],
        [inc.lat - 0.042, inc.lon - 0.012],
        [inc.lat - 0.020, inc.lon - 0.055],
      ];

      const outerPolygon = L.polygon(outerCoords, {
        color: isCritical ? '#f43f5e' : '#f59e0b',
        weight: 2,
        dashArray: '5, 5',
        fillColor: isCritical ? '#f43f5e' : '#f59e0b',
        fillOpacity: 0.22,
      });

      outerPolygon.on('click', () => {
        if (onSelectSpill) onSelectSpill(inc);
      });
      outerPolygon.bindTooltip(
        `<b>${inc.title}</b><br/>Area: ${inc.estimatedArea} km² | Rate: ${inc.expansionRate}<br/>Click to open 3D SAR Analysis`,
        { sticky: true, className: 'tactical-tooltip' }
      );
      group.addLayer(outerPolygon);

      // Core Heavy Emulsion (Chocolate Mousse thick slick centroid)
      const innerCoords: [number, number][] = [
        [inc.lat + 0.020, inc.lon - 0.015],
        [inc.lat + 0.025, inc.lon + 0.010],
        [inc.lat + 0.015, inc.lon + 0.032],
        [inc.lat - 0.008, inc.lon + 0.022],
        [inc.lat - 0.018, inc.lon - 0.005],
        [inc.lat - 0.005, inc.lon - 0.025],
      ];

      const innerPolygon = L.polygon(innerCoords, {
        color: '#881337',
        weight: 2.5,
        fillColor: '#4c0519',
        fillOpacity: 0.65,
      });
      group.addLayer(innerPolygon);

      // Spill Origin Centroid Hologram Marker
      const spillMarkerIcon = L.divIcon({
        className: 'custom-spill-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <span class="absolute w-8 h-8 rounded-full bg-rose-500/30 animate-ping"></span>
            <span class="relative w-4 h-4 rounded-full bg-rose-500 border-2 border-white shadow-[0_0_12px_#f43f5e]"></span>
          </div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const spillMarker = L.marker([inc.lat, inc.lon], { icon: spillMarkerIcon });
      spillMarker.on('click', () => {
        if (onSelectSpill) onSelectSpill(inc);
      });
      group.addLayer(spillMarker);

      // 3. Hydrodynamic Drift Prediction Vectors
      if (showDriftVectors) {
        // Trajectory forecast line (12h & 24h drift)
        const driftPoints: [number, number][] = [
          [inc.lat, inc.lon],
          [inc.lat + 0.035, inc.lon + 0.045],
          [inc.lat + 0.075, inc.lon + 0.098],
          [inc.lat + 0.120, inc.lon + 0.155],
        ];

        const driftLine = L.polyline(driftPoints, {
          color: '#38bdf8',
          weight: 2.5,
          dashArray: '8, 6',
          opacity: 0.9,
        }).bindTooltip('NOAA Drift Forecast Model (+24h Loop Current 1.2kts NE)', { sticky: true, className: 'tactical-tooltip' });
        group.addLayer(driftLine);

        // +12h forecast circle
        const f12 = L.circle([inc.lat + 0.075, inc.lon + 0.098], {
          radius: 2200,
          color: '#38bdf8',
          dashArray: '4, 4',
          fillColor: '#38bdf8',
          fillOpacity: 0.15,
        }).bindTooltip('+12h Forecasted Slick Expansion Zone', { sticky: true, className: 'tactical-tooltip' });
        group.addLayer(f12);
      }
    });

    // 4. AIS Vessel Real Positions, Trajectory Vectors & Markers
    vessels.forEach((v) => {
      const isSelected = v.id === selectedVesselId;
      const isSuspect = v.status === 'suspect';
      const isResponder = v.status === 'responder';

      const markerColor = isSuspect ? '#f43f5e' : isResponder ? '#10b981' : '#38bdf8';
      const badgeBg = isSuspect ? 'bg-rose-500' : isResponder ? 'bg-emerald-500' : 'bg-sky-500';

      const vesselIcon = L.divIcon({
        className: 'custom-vessel-marker',
        html: `
          <div class="relative flex items-center justify-center cursor-pointer group">
            ${isSelected ? '<span class="absolute w-12 h-12 rounded-full border-2 border-sky-400 animate-ping"></span>' : ''}
            <div style="transform: rotate(${v.heading}deg)" class="w-8 h-8 rounded-lg ${badgeBg} flex items-center justify-center text-slate-950 font-bold shadow-lg border-2 border-white transition-transform group-hover:scale-110">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 19 21 12 17 5 21 12 2"/>
              </svg>
            </div>
            <div class="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900/90 border border-slate-700 text-slate-100 font-mono text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
              ${v.name} (${v.speed}kn)
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const vesselMarker = L.marker([v.lat, v.lon], { icon: vesselIcon });
      vesselMarker.on('click', () => {
        if (onSelectVessel) onSelectVessel(v.id);
      });
      vesselMarker.bindTooltip(
        `<b>${v.name}</b> (${v.type || 'Vessel'})<br/>MMSI: ${v.mmsi}<br/>Speed: ${v.speed} kn | Heading: ${v.heading}°<br/>Flag: ${v.flag || 'Unknown'}`,
        { sticky: true, className: 'tactical-tooltip' }
      );
      group.addLayer(vesselMarker);

      // Trajectory Heading Vector (Nautical Mile projection line)
      const rad = (v.heading * Math.PI) / 180;
      const vectorLen = (v.speed / 60) * 0.08; // 30 min projection
      const endLat = v.lat + Math.cos(rad) * vectorLen;
      const endLon = v.lon + Math.sin(rad) * vectorLen;

      const headingVector = L.polyline(
        [
          [v.lat, v.lon],
          [endLat, endLon],
        ],
        {
          color: markerColor,
          weight: 2.5,
          opacity: 0.8,
        }
      );
      group.addLayer(headingVector);

      // Historical Wake Trail
      if (isSuspect) {
        const suspectWake: [number, number][] = [
          [v.lat - 0.08, v.lon - 0.06],
          [v.lat - 0.05, v.lon - 0.04],
          [v.lat - 0.02, v.lon - 0.015],
          [v.lat, v.lon],
        ];
        const wakeLine = L.polyline(suspectWake, {
          color: '#f43f5e',
          weight: 2,
          dashArray: '3, 6',
          opacity: 0.7,
        }).bindTooltip('Historical AIS Track & Spill Intersection Corridor', { sticky: true, className: 'tactical-tooltip' });
        group.addLayer(wakeLine);
      }
    });

    // 5. Real Offshore Oil Platforms
    if (showPlatforms) {
      OFFSHORE_PLATFORMS.forEach((plt) => {
        const platformIcon = L.divIcon({
          className: 'custom-platform-marker',
          html: `
            <div class="relative flex items-center justify-center">
              <div class="w-6 h-6 rounded bg-slate-900 border border-amber-400 flex items-center justify-center text-amber-400 font-mono text-[9px] font-bold shadow-md">
                PLT
              </div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const platformMarker = L.marker([plt.lat, plt.lon], { icon: platformIcon });
        platformMarker.bindTooltip(
          `<b>${plt.name}</b><br/>Block: ${plt.block}<br/>Operator: ${plt.operator}<br/>Water Depth: -${plt.depthMeters}m`,
          { sticky: true, className: 'tactical-tooltip' }
        );
        group.addLayer(platformMarker);
      });
    }

    // 6. NOAA NDBC Meteorological Buoys
    if (showBuoys) {
      NOAA_BUOYS.forEach((b) => {
        const buoyIcon = L.divIcon({
          className: 'custom-buoy-marker',
          html: `
            <div class="relative flex items-center justify-center">
              <div class="w-6 h-6 rounded-full bg-slate-900 border border-sky-400 flex items-center justify-center text-sky-400 font-mono text-[8px] font-bold shadow-md">
                NDBC
              </div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
        });

        const buoyMarker = L.marker([b.lat, b.lon], { icon: buoyIcon });
        buoyMarker.bindTooltip(
          `<b>${b.name}</b><br/>Wave Ht: ${b.waveHeightMeters}m | Period: ${b.wavePeriodSec}s<br/>Water Temp: ${b.waterTempCelsius}°C<br/>Wind: ${b.windSpeedKnots} kn (${b.windDirDeg}°)`,
          { sticky: true, className: 'tactical-tooltip' }
        );
        group.addLayer(buoyMarker);
      });
    }
  }, [vessels, incidents, selectedVesselId, showBathymetry, showDriftVectors, showPlatforms, showBuoys]);

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden select-none">
      {/* Real Map Canvas */}
      <div ref={mapContainerRef} className="w-full h-full z-0 cursor-crosshair" />

      {/* Top Left: Clean Consolidated Status & Layer Bar */}
      <div className="absolute top-3 sm:top-4 left-3 sm:left-4 z-20 flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-none max-w-[calc(100vw-32px)] sm:max-w-2xl">
        {/* Status Pill */}
        <div className="bg-slate-950/85 border border-slate-800/90 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 sm:gap-2 shadow-xl pointer-events-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping flex-shrink-0" />
          <span className="font-mono text-[11px] sm:text-xs text-slate-200 font-bold tracking-tight">
            SECTOR 7A
          </span>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="font-mono text-[10px] sm:text-[11px] text-slate-400 hidden sm:inline">28.538°N, 90.231°W</span>
        </div>

        {/* Basemap Switcher & Layer Filter Group */}
        <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-1 flex items-center gap-1 shadow-xl backdrop-blur-md pointer-events-auto">
          <button
            onClick={() => setBasemapMode('satellite')}
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-mono text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer ${
              basemapMode === 'satellite'
                ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
            title="Real Optical Satellite (ESRI High-Res)"
          >
            🛰️ Satellite
          </button>

          <button
            onClick={() => setBasemapMode('bathymetry')}
            className={`px-2 sm:px-2.5 py-1 rounded-lg font-mono text-[10px] sm:text-[11px] font-semibold transition-all cursor-pointer ${
              basemapMode === 'bathymetry'
                ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
            title="GEBCO NOAA Ocean Floor & Bathymetry Base"
          >
            🌊 Bathymetry
          </button>

          <div className="hidden sm:block h-4 w-px bg-slate-800 mx-1" />

          {/* Quick Toggle Overlays Popover Button */}
          <div className="hidden sm:flex items-center gap-1.5 px-1 font-mono text-[10px] text-slate-400">
            <button
              onClick={() => setShowBathymetry(!showBathymetry)}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                showBathymetry ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30' : 'text-slate-500 hover:text-slate-300'
              }`}
              title="Toggle Depth Contours"
            >
              Contours
            </button>
            <button
              onClick={() => setShowPlatforms(!showPlatforms)}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                showPlatforms ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-500 hover:text-slate-300'
              }`}
              title="Toggle Deepwater Platforms"
            >
              Rigs
            </button>
            <button
              onClick={() => setShowBuoys(!showBuoys)}
              className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                showBuoys ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-500 hover:text-slate-300'
              }`}
              title="Toggle NOAA Meteorological Buoys"
            >
              Buoys
            </button>
          </div>
        </div>
      </div>

      {/* Floating Tactical Zoom & Center Navigation Controls */}
      <div className="absolute right-4 bottom-20 z-20 flex flex-col gap-1.5">
        <button
          onClick={() => mapInstanceRef.current?.zoomIn()}
          className="w-9 h-9 rounded-xl bg-slate-950/85 border border-slate-800/80 hover:border-sky-500/60 text-slate-300 hover:text-white flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer transition-all active:scale-95"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => mapInstanceRef.current?.zoomOut()}
          className="w-9 h-9 rounded-xl bg-slate-950/85 border border-slate-800/80 hover:border-sky-500/60 text-slate-300 hover:text-white flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer transition-all active:scale-95"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={() => {
            const inc = incidents[0] || { lat: 28.538, lon: -90.231 };
            mapInstanceRef.current?.flyTo([inc.lat, inc.lon], 12, { duration: 1.2 });
          }}
          className="w-9 h-9 rounded-xl bg-slate-950/85 border border-slate-800/80 hover:border-sky-500/60 text-slate-300 hover:text-white flex items-center justify-center shadow-xl backdrop-blur-md cursor-pointer transition-all active:scale-95"
          title="Recenter on Spill Origin"
        >
          <Navigation className="w-4 h-4 text-sky-400" />
        </button>
      </div>
    </div>
  );
};
