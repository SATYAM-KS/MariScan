import React, { useState, useRef } from 'react';
import { Vessel, SpillIncident, ScreenId } from '../types';
import { RealOceanSurveillanceMap } from './RealOceanSurveillanceMap';
import { RealisticOcean3D, RealisticOcean3DRef, CameraPreset } from './RealisticOcean3D';
import { LiveOceanFeedViewer } from './LiveOceanFeedViewer';
import {
  Ship,
  AlertOctagon,
  Radio,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Compass,
  Layers,
  ChevronRight,
  Sparkles,
  Waves,
  Eye,
  Sliders,
  Camera,
  Video,
  Satellite
} from 'lucide-react';

interface MonitoringDashboardProps {
  vessels: Vessel[];
  incidents: SpillIncident[];
  onNavigate: (screen: ScreenId) => void;
  onSelectVesselForTracking?: (vesselId: string) => void;
  onSelectIncident?: (incident: SpillIncident) => void;
}

export const MonitoringDashboard: React.FC<MonitoringDashboardProps> = ({
  vessels,
  incidents,
  onNavigate,
  onSelectVesselForTracking,
  onSelectIncident,
}) => {
  const oceanRef = useRef<RealisticOcean3DRef>(null);
  const [selectedVesselId, setSelectedVesselId] = useState<string>('VSL-8831');
  const [displayMode, setDisplayMode] = useState<'real-satellite' | '3d-wave-sim'>('real-satellite');
  const [isLiveFeedOpen, setIsLiveFeedOpen] = useState<boolean>(false);
  const [isAlertsMinimized, setIsAlertsMinimized] = useState(false);
  const [isAnalyticsMinimized, setIsAnalyticsMinimized] = useState(false);

  const targetVessel = vessels.find((v) => v.id === 'VSL-8831') || vessels[0];
  const secondaryVessel = vessels.find((v) => v.id === 'VSL-7492') || vessels[1];

  const handleTrackVessel = (vesselId: string) => {
    setSelectedVesselId(vesselId);
    if (onSelectVesselForTracking) {
      onSelectVesselForTracking(vesselId);
    }
    onNavigate('vessel-tracker');
  };

  const handleOpenSpillAnalysis = () => {
    if (onSelectIncident && incidents[0]) {
      onSelectIncident(incidents[0]);
    }
    onNavigate('analysis');
  };

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden flex flex-col select-none">
      {/* Primary Ocean Surveillance Canvas */}
      <div className="absolute inset-0 z-0">
        {displayMode === 'real-satellite' ? (
          <RealOceanSurveillanceMap
            vessels={vessels}
            incidents={incidents}
            selectedVesselId={selectedVesselId}
            onSelectVessel={(vId) => {
              setSelectedVesselId(vId);
              handleTrackVessel(vId);
            }}
            onSelectSpill={(inc) => {
              if (onSelectIncident) onSelectIncident(inc);
              onNavigate('analysis');
            }}
            onOpenLiveFeed={() => setIsLiveFeedOpen(true)}
          />
        ) : (
          <RealisticOcean3D
            ref={oceanRef}
            vessels={vessels}
            incidents={incidents}
            selectedVesselId={selectedVesselId}
            initialCameraPreset="tactical-3d"
            onSelectVessel={(vId) => {
              setSelectedVesselId(vId);
              handleTrackVessel(vId);
            }}
            onSelectSpill={(inc) => {
              if (onSelectIncident) onSelectIncident(inc);
              onNavigate('analysis');
            }}
            showControlsBar={true}
          />
        )}
      </div>

      {/* Top Floating Command & Mode Bar */}
      <div className="absolute top-3 sm:top-4 right-3 sm:right-4 z-30 flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-w-[calc(100vw-24px)] sm:max-w-none">
        {/* Mode Switcher */}
        <div className="bg-slate-950/90 border border-slate-800/90 rounded-xl p-1 flex items-center gap-1 shadow-xl backdrop-blur-md">
          <button
            onClick={() => setDisplayMode('real-satellite')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg font-mono text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
              displayMode === 'real-satellite'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Satellite className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Satellite</span>
          </button>

          <button
            onClick={() => setDisplayMode('3d-wave-sim')}
            className={`px-2 sm:px-3 py-1.5 rounded-lg font-mono text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
              displayMode === '3d-wave-sim'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Waves className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">3D Swells</span>
          </button>

          <button
            onClick={() => setIsLiveFeedOpen(true)}
            className="px-2 sm:px-3 py-1.5 rounded-lg font-mono text-[11px] sm:text-xs font-bold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer border border-rose-500/30"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
            <Video className="w-3.5 h-3.5" />
            <span>Recon</span>
          </button>
        </div>

        {/* Active Events Drawer Toggle Button */}
        <button
          onClick={() => setIsAlertsMinimized(!isAlertsMinimized)}
          className={`px-2.5 sm:px-3 py-2 rounded-xl font-mono text-[11px] sm:text-xs font-bold flex items-center gap-1.5 sm:gap-2 shadow-xl backdrop-blur-md border transition-all cursor-pointer ${
            !isAlertsMinimized
              ? 'bg-rose-500 text-white border-rose-400 shadow-rose-950/50'
              : 'bg-slate-950/90 border-slate-800/90 text-rose-400 hover:border-rose-500/50'
          }`}
          title="Toggle Active Events Panel"
        >
          <AlertOctagon className="w-4 h-4 text-rose-400" />
          <span>Events ({incidents.length})</span>
        </button>
      </div>

      {/* Floating Active Events Drawer (When open) */}
      {!isAlertsMinimized && (
        <div
          id="panel-live-alerts"
          className="absolute top-14 sm:top-16 right-3 sm:right-4 w-[calc(100vw-24px)] sm:w-[320px] max-w-sm bg-slate-950/95 border border-slate-800/90 rounded-2xl shadow-2xl z-30 flex flex-col overflow-hidden backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="px-4 py-2.5 border-b border-slate-800/80 bg-slate-900/80 flex justify-between items-center">
            <span className="text-xs font-bold uppercase text-slate-200 tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              Active Tactical Alerts
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('alerts')}
                className="text-[11px] font-mono text-sky-400 hover:text-sky-300 font-bold hover:underline cursor-pointer"
              >
                ALL ({incidents.length}) &rarr;
              </button>
              <button
                onClick={() => setIsAlertsMinimized(true)}
                className="text-slate-500 hover:text-slate-300 text-xs px-1"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="p-2.5 flex flex-col gap-2 max-h-[260px] overflow-y-auto">
            {/* Alert Item 1 (Critical) */}
            <div
              onClick={() => onNavigate('alerts')}
              className="p-2.5 bg-rose-500/10 border border-rose-500/30 rounded-xl hover:bg-rose-500/15 transition-colors cursor-pointer"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-rose-400 font-bold text-[11px] uppercase tracking-wider flex items-center gap-1">
                  Critical Slick Leak
                </span>
                <span className="text-rose-300/70 font-mono text-[10px]">08:42 UTC</span>
              </div>
              <div className="text-slate-200 font-semibold text-xs truncate">
                Sector 7A Mississippi Canyon
              </div>
              <div className="text-slate-400 text-[10px] mt-0.5 leading-tight">
                Spill zone expanded by 14% &bull; +2.4 m²/s
              </div>
            </div>

            {/* Alert Item 2 (Warning) */}
            <div
              onClick={() => onNavigate('alerts')}
              className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl hover:bg-amber-500/15 transition-colors cursor-pointer"
            >
              <div className="flex justify-between items-center mb-1">
                <span className="text-amber-400 font-bold text-[11px] uppercase tracking-wider">
                  AIS Deviation
                </span>
                <span className="text-amber-300/70 font-mono text-[10px]">08:31 UTC</span>
              </div>
              <div className="text-slate-200 font-semibold text-xs truncate">
                VSL-8831 Course Deviation
              </div>
              <div className="text-slate-400 text-[10px] mt-0.5 leading-tight">
                Course alteration outside shipping fairway
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sleek Floating Bottom Telemetry Dock */}
      <div
        id="panel-bottom-analytics"
        className={`absolute bottom-0 left-0 right-0 bg-slate-950/95 border-t border-slate-800/90 z-30 flex flex-col shadow-2xl backdrop-blur-xl transition-all duration-300 ${
          isAnalyticsMinimized ? 'h-[48px]' : 'h-[300px] md:h-[210px]'
        }`}
      >
        {/* Compact Summary Bar (Always Visible) */}
        <div className="h-[48px] px-3 sm:px-5 flex items-center justify-between border-b border-slate-800/60 font-mono text-xs text-slate-300">
          <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto py-1 no-scrollbar mr-2">
            <div className="flex items-center gap-1.5 font-bold text-rose-400 flex-shrink-0 text-[11px] sm:text-xs">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>SPILL EXPANSION: +2.4 m²/s</span>
              <span className="text-slate-500 text-[10px] font-normal hidden sm:inline">(94% Conf)</span>
            </div>
            <div className="h-4 w-px bg-slate-800 hidden sm:block" />
            <div className="hidden sm:flex items-center gap-1 text-slate-400 flex-shrink-0 text-xs">
              <span className="text-slate-500">DEPTH:</span>
              <span className="text-slate-200 font-bold">-1,420m</span>
            </div>
            <div className="h-4 w-px bg-slate-800 hidden md:block" />
            <div className="hidden md:flex items-center gap-1 text-slate-400 flex-shrink-0 text-xs">
              <span className="text-slate-500">SWELL:</span>
              <span className="text-slate-200 font-bold">1.8m @ 7.2s</span>
            </div>
            <div className="h-4 w-px bg-slate-800 hidden lg:block" />
            <div className="hidden lg:flex items-center gap-1 text-slate-400 flex-shrink-0 text-xs">
              <span className="text-slate-500">VESSELS:</span>
              <span className="text-sky-400 font-bold">{vessels.length} in sector</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              onClick={handleOpenSpillAnalysis}
              className="px-2 sm:px-3 py-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-[11px] sm:text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Analyze</span>
              <ChevronRight className="w-3 h-3" />
            </button>
            <button
              onClick={() => setIsAnalyticsMinimized(!isAnalyticsMinimized)}
              className="px-2 sm:px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 text-[10px] sm:text-[11px] cursor-pointer transition-colors"
              title={isAnalyticsMinimized ? 'Expand Telemetry' : 'Collapse Telemetry'}
            >
              {isAnalyticsMinimized ? '▲ Expand' : '▼ Minimize'}
            </button>
          </div>
        </div>

        {/* Expanded View (When expanded) */}
        {!isAnalyticsMinimized && (
          <div className="flex-1 flex flex-col md:flex-row overflow-y-auto md:overflow-hidden">
            {/* Spill Growth Trend (Visualizer) */}
            <div className="flex-1 border-b md:border-b-0 md:border-r border-slate-800/80 p-3 sm:p-3.5 lg:p-4 flex flex-col min-h-[110px] md:min-h-0">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[11px] font-bold uppercase text-slate-400 tracking-wider">
                  Radar Area Trend (T-12h to Live)
                </span>
                <span className="font-mono text-[10px] text-rose-400 font-bold">
                  Peak: 1.2 kts NE
                </span>
              </div>

              {/* Interactive SVG Real-Time Expansion Curve */}
              <div className="flex-1 relative w-full border-l border-b border-slate-800/80 mt-1 flex flex-col justify-end">
                <svg className="w-full h-[65px] sm:h-[75px]" preserveAspectRatio="none" viewBox="0 0 100 100">
                  <defs>
                    <linearGradient id="trendGradient" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.30" />
                      <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 0,88 L 20,82 L 40,68 L 60,72 L 80,38 L 100,18 L 100,100 L 0,100 Z"
                    fill="url(#trendGradient)"
                  />
                  <path
                    d="M 0,88 L 20,82 L 40,68 L 60,72 L 80,38 L 100,18"
                    fill="none"
                    stroke="#f43f5e"
                    strokeLinejoin="round"
                    strokeWidth="2.5"
                  />
                  <circle cx="100" cy="18" r="3" fill="#f43f5e" className="animate-ping" />
                  <circle cx="100" cy="18" r="2.5" fill="#ffffff" />
                </svg>

                <div className="flex justify-between font-mono text-[9px] text-slate-500 pt-0.5 px-1">
                  <span>T-12H</span>
                  <span>T-6H</span>
                  <span className="text-rose-400 font-bold">LIVE RADAR STREAM</span>
                </div>
              </div>
            </div>

            {/* Detected Vessels List */}
            <div className="w-full md:w-[380px] lg:w-[420px] flex flex-col bg-slate-950/60 p-3 overflow-y-auto">
              <div className="text-[11px] font-bold uppercase text-slate-400 tracking-wider mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Ship className="w-3.5 h-3.5 text-sky-400" />
                  Vessels in Sector 7A
                </span>
                <span className="font-mono text-[10px] text-sky-400 font-bold bg-sky-500/10 px-2 py-0.2 rounded border border-sky-500/30">
                  {vessels.length} TRACKED
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                {/* Target Vessel */}
                <div
                  id="vessel-row-8831"
                  onClick={() => handleTrackVessel('VSL-8831')}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-900/80 border border-sky-500/40 hover:border-sky-400 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 flex items-center justify-center border border-rose-500/40 bg-rose-500/10 rounded-lg flex-shrink-0">
                      <Ship className="w-3.5 h-3.5 text-rose-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-sky-400 flex items-center gap-1.5">
                        <span className="truncate">{targetVessel.name}</span>
                        <span className="text-rose-400 text-[9px] font-bold font-mono px-1 py-0.2 bg-rose-500/10 rounded border border-rose-500/30">
                          94% MATCH
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        SPD: {targetVessel.speed}kn &bull; HDG: {targetVessel.heading}° &bull; MMSI: {targetVessel.mmsi}
                      </div>
                    </div>
                  </div>
                  <button
                    id="btn-track-8831"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTrackVessel('VSL-8831');
                    }}
                    className="px-2.5 py-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold font-mono text-[10px] rounded-lg transition-all cursor-pointer ml-2 flex-shrink-0"
                  >
                    Track
                  </button>
                </div>

                {/* Secondary Vessel */}
                <div
                  id="vessel-row-7492"
                  onClick={() => handleTrackVessel('VSL-7492')}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-900/40 border border-slate-800/80 hover:border-slate-700 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 flex items-center justify-center border border-slate-800 bg-slate-900 rounded-lg flex-shrink-0">
                      <Ship className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold text-slate-300 truncate">
                        {secondaryVessel.name} <span className="text-slate-500 text-[10px]">({secondaryVessel.id})</span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        SPD: {secondaryVessel.speed}kn &bull; HDG: {secondaryVessel.heading}°
                      </div>
                    </div>
                  </div>
                  <button
                    id="btn-track-7492"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTrackVessel('VSL-7492');
                    }}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 font-mono text-[10px] text-slate-300 rounded-lg transition-colors cursor-pointer ml-2 flex-shrink-0"
                  >
                    Track
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Tactical Video Recon Viewer Modal */}
      <LiveOceanFeedViewer
        isOpen={isLiveFeedOpen}
        onClose={() => setIsLiveFeedOpen(false)}
        targetVessel={targetVessel}
        incident={incidents[0]}
      />
    </div>
  );
};
