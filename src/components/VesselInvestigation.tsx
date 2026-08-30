import React, { useState, useEffect, useRef } from 'react';
import { Vessel, ScreenId } from '../types';
import { INITIAL_INCIDENTS } from '../data';
import { RealOceanSurveillanceMap } from './RealOceanSurveillanceMap';
import { RealisticOcean3D, RealisticOcean3DRef } from './RealisticOcean3D';
import { LiveOceanFeedViewer } from './LiveOceanFeedViewer';
import {
  Crosshair,
  Eye,
  Play,
  Pause,
  AlertCircle,
  TrendingDown,
  Navigation,
  Compass,
  CheckCircle2,
  Ship,
  Radio,
  Sparkles,
  Satellite,
  Waves,
  Video
} from 'lucide-react';

interface VesselInvestigationProps {
  vessels: Vessel[];
  selectedVesselId?: string;
  onNavigate: (screen: ScreenId) => void;
  onSelectVessel?: (vesselId: string) => void;
}

export const VesselInvestigation: React.FC<VesselInvestigationProps> = ({
  vessels,
  selectedVesselId = 'VSL-8831',
  onNavigate,
  onSelectVessel,
}) => {
  const oceanRef = useRef<RealisticOcean3DRef>(null);
  const [currentVesselId, setCurrentVesselId] = useState(selectedVesselId);
  const [viewMode, setViewMode] = useState<'real-satellite' | 'chase-3d'>('real-satellite');
  const [isPlaying, setIsPlaying] = useState(false);
  const [timelineProgress, setTimelineProgress] = useState(65);
  const [showTelemetryModal, setShowTelemetryModal] = useState(false);
  const [isLiveFeedOpen, setIsLiveFeedOpen] = useState(false);

  useEffect(() => {
    if (selectedVesselId) {
      setCurrentVesselId(selectedVesselId);
    }
  }, [selectedVesselId]);

  const activeVessel =
    vessels.find((v) => v.id === currentVesselId) ||
    vessels.find((v) => v.id === 'VSL-8831') ||
    vessels[0];

  const handleSelectVesselRow = (vId: string) => {
    setCurrentVesselId(vId);
    if (onSelectVessel) {
      onSelectVessel(vId);
    }
  };

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setTimelineProgress((prev) => {
        if (prev >= 100) return 0;
        return prev + 1;
      });
    }, 300);
    return () => clearInterval(interval);
  }, [isPlaying]);

  return (
    <div className="relative w-full h-full flex flex-col lg:flex-row bg-slate-950 overflow-y-auto lg:overflow-hidden select-none">
      {/* Main Canvas: Real Satellite Ocean Surveillance & Intercept Simulation */}
      <div className="w-full min-h-[380px] sm:min-h-[460px] lg:min-h-0 lg:flex-1 relative overflow-hidden flex flex-col justify-between flex-shrink-0">
        <div className="absolute inset-0 z-0">
          {viewMode === 'real-satellite' ? (
            <RealOceanSurveillanceMap
              vessels={vessels}
              incidents={INITIAL_INCIDENTS}
              selectedVesselId={currentVesselId}
              onSelectVessel={(vId) => handleSelectVesselRow(vId)}
              onSelectSpill={() => onNavigate('analysis')}
              onOpenLiveFeed={() => setIsLiveFeedOpen(true)}
            />
          ) : (
            <RealisticOcean3D
              ref={oceanRef}
              vessels={vessels}
              incidents={INITIAL_INCIDENTS}
              selectedVesselId={currentVesselId}
              initialCameraPreset="vessel-chase"
              showTacticalOverlays={true}
              highlightSpill={true}
              showControlsBar={true}
              onSelectVessel={(vId) => handleSelectVesselRow(vId)}
            />
          )}
        </div>

        {/* Top Badges & Controls */}
        <div className="relative z-10 p-2.5 sm:p-4 flex flex-wrap items-center justify-between pointer-events-none gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="bg-slate-950/85 border border-slate-800/90 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 sm:gap-2 shadow-xl font-mono text-xs text-slate-200">
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping flex-shrink-0" />
              <span className="font-bold text-[11px] sm:text-xs">AIS TRAJECTORY</span>
              <span className="text-slate-600 hidden sm:inline">|</span>
              <span className="text-slate-300 font-mono text-[10px] sm:text-[11px] hidden sm:inline">{activeVessel.name} ({activeVessel.speed}kn / {activeVessel.heading}°)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <div className="bg-slate-950/90 backdrop-blur-md rounded-xl p-1 flex border border-slate-800/90 shadow-xl">
              <button
                onClick={() => setViewMode('real-satellite')}
                className={`px-2 sm:px-3 py-1 rounded-lg font-mono text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  viewMode === 'real-satellite'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Satellite className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">Satellite</span>
              </button>
              <button
                onClick={() => setViewMode('chase-3d')}
                className={`px-2 sm:px-3 py-1 rounded-lg font-mono text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  viewMode === 'chase-3d'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Waves className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">3D Chase</span>
              </button>
            </div>

            <button
              onClick={() => setIsLiveFeedOpen(true)}
              className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold font-mono text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xl cursor-pointer active:scale-95 transition-all"
            >
              <Video className="w-3.5 h-3.5" />
              <span>Recon</span>
            </button>
          </div>
        </div>

        {/* Bottom Tray: Timeline Scrubber */}
        <div
          id="tray-vessel-timeline"
          className="relative z-20 mx-2.5 sm:mx-4 mb-2.5 sm:mb-4 bg-slate-950/90 backdrop-blur-md border border-slate-800/90 rounded-2xl h-14 flex items-center px-3 sm:px-4 gap-2.5 sm:gap-3 shadow-2xl"
        >
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-200 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
            title={isPlaying ? 'Pause Timeline' : 'Play Timeline'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const newPct = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
              setTimelineProgress(Math.round(newPct));
            }}
            className="flex-1 relative flex items-center cursor-pointer py-2"
          >
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all"
                style={{ width: `${timelineProgress}%` }}
              />
            </div>
            <div
              className="absolute w-3.5 h-3.5 bg-sky-400 rounded-full shadow-[0_0_10px_#38bdf8] cursor-grab transform -translate-x-1/2"
              style={{ left: `${timelineProgress}%` }}
            />

            {/* Timeline markers */}
            <div className="absolute top-4 w-full flex justify-between font-mono text-[8px] sm:text-[9px] text-slate-500 pointer-events-none">
              <span>-12h</span>
              <span className="hidden xs:inline">-6h</span>
              <span className="text-rose-400 font-bold">T-0 (Intercept)</span>
              <span className="text-sky-400 font-semibold">LIVE AIS</span>
            </div>
          </div>

          <div className="font-mono text-[10px] sm:text-[11px] font-bold text-sky-400 border border-slate-800 rounded-xl px-2 sm:px-2.5 py-1 bg-slate-900 shadow whitespace-nowrap">
            04:22Z
          </div>
        </div>
      </div>

      {/* Right Panel: Correlation Analysis */}
      <aside
        id="panel-correlation-analysis"
        className="w-full lg:w-[360px] xl:w-[380px] bg-slate-900/95 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col lg:h-full overflow-y-visible lg:overflow-y-auto z-10 shadow-2xl backdrop-blur-md flex-shrink-0"
      >
        <div className="p-4 border-b border-slate-800 bg-slate-900 sticky top-0 z-20 flex justify-between items-center">
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-sky-400" />
            Correlation Analysis
          </h3>
          <button
            onClick={() => onNavigate('analysis')}
            className="text-xs font-semibold text-sky-400 hover:text-sky-300 hover:underline cursor-pointer"
          >
            Spill View →
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3.5">
          {/* Match Probability Card */}
          <div className="border border-slate-800 rounded-2xl bg-slate-950 flex flex-col shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Primary Suspect
              </span>
              <span className="font-mono text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                {activeVessel.matchProbability || '94.2'}% PROBABILITY
              </span>
            </div>

            <div className="p-4">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <div className="text-lg font-bold text-slate-100 tracking-tight">
                    {activeVessel.name}
                  </div>
                  <div className="font-mono text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    MMSI: {activeVessel.mmsi}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                    Type: {activeVessel.type || 'Crude Oil Tanker'} ({activeVessel.flag || 'Panama'})
                  </div>
                </div>

                <div className="w-12 h-12 rounded-xl border border-slate-800 bg-slate-900 overflow-hidden flex-shrink-0 flex items-center justify-center">
                  <Ship className="w-7 h-7 text-sky-400" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 mb-3.5">
                <div className="border border-slate-800 rounded-xl p-2.5 bg-slate-900/60">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase mb-0.5">
                    Time of Intercept
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-200">
                    {activeVessel.timeOfIntercept || '04:22:15Z'}
                  </div>
                </div>

                <div className="border border-slate-800 rounded-xl p-2.5 bg-slate-900/60">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase mb-0.5">
                    Proximity at T-0
                  </div>
                  <div className="font-mono text-xs font-bold text-rose-400">
                    {activeVessel.proximityAtT0 || '0.4 NM'}
                  </div>
                </div>
              </div>

              <button
                id="btn-view-telemetry"
                onClick={() => setShowTelemetryModal(true)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-sky-400 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition-colors border border-slate-700"
              >
                <Eye className="w-4 h-4" />
                View Full Telemetry
              </button>
            </div>
          </div>

          {/* Speed & Draft Anomaly Chart */}
          <div className="border border-slate-800 rounded-2xl bg-slate-950 flex flex-col shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Speed &amp; Draft Anomaly
              </span>
              <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
            </div>

            <div className="p-4 h-36 relative flex items-end">
              <div className="absolute left-2 bottom-3 top-3 border-r border-slate-800 flex flex-col justify-between text-[9px] font-mono text-slate-500 pr-1.5">
                <span>15kn</span>
                <span>10kn</span>
                <span>5kn</span>
              </div>

              <div className="ml-7 w-full h-full relative">
                <svg
                  height="100%"
                  preserveAspectRatio="none"
                  viewBox="0 0 100 100"
                  width="100%"
                >
                  <defs>
                    <linearGradient id="speedGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 0,45 L 35,45 L 48,45 L 70,45 L 100,45"
                    fill="none"
                    stroke="#64748b"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <path
                    d="M 0,42 L 35,44 L 48,78 L 65,80 L 100,79"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />
                  <polygon
                    fill="url(#speedGrad)"
                    points="0,100 0,42 35,44 48,78 65,80 100,79 100,100"
                  />
                  <line
                    x1="48"
                    y1="0"
                    x2="48"
                    y2="100"
                    stroke="#f43f5e"
                    strokeDasharray="4 2"
                    strokeWidth="1.5"
                  />
                </svg>

                <div className="absolute left-[48%] top-0 -translate-x-1/2 -translate-y-2 bg-rose-500 text-slate-950 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded shadow">
                  T-0
                </div>
              </div>
            </div>
            <div className="px-4 pb-3 text-[10px] font-mono text-slate-500 flex justify-between">
              <span>-12h cruising (12.2kn)</span>
              <span className="text-rose-400 font-bold">Unscheduled Slowdown (5.1kn)</span>
            </div>
          </div>

          {/* Nearby Vessels Table */}
          <div className="border border-slate-800 rounded-2xl bg-slate-950 flex flex-col flex-1 shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-900 flex justify-between items-center">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                Vessels in Sector
              </span>
              <span className="font-mono text-[10px] text-slate-500">
                Radius: 10NM
              </span>
            </div>

            <div className="overflow-y-auto max-h-44 p-0">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead className="text-[10px] text-slate-400 bg-slate-900 sticky top-0 uppercase tracking-wider">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">Vessel</th>
                    <th className="py-2.5 px-2 font-semibold">Hdg/Spd</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Match</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {vessels.map((v) => {
                    const isTarget = v.id === currentVesselId;
                    return (
                      <tr
                        key={v.id}
                        onClick={() => handleSelectVesselRow(v.id)}
                        className={`transition-colors cursor-pointer ${
                          isTarget
                            ? 'bg-sky-500/10 border-l-2 border-l-sky-500'
                            : 'hover:bg-slate-900'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-bold text-slate-200 truncate max-w-[110px]">
                          {v.name}
                        </td>
                        <td className="py-2.5 px-2 text-slate-400">
                          {v.heading.toString().padStart(3, '0')}°/{v.speed}k
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold">
                          <span
                            className={
                              (v.matchProbability || 0) > 80
                                ? 'text-rose-400'
                                : (v.matchProbability || 0) > 10
                                ? 'text-amber-400'
                                : 'text-slate-500'
                            }
                          >
                            {v.matchProbability || 0}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </aside>

      {/* Telemetry Detail Modal */}
      {showTelemetryModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Navigation className="w-5 h-5 text-sky-400" />
                <h3 className="text-lg font-bold text-slate-100">
                  Vessel Telemetry Record: {activeVessel.name}
                </h3>
              </div>
              <button
                onClick={() => setShowTelemetryModal(false)}
                className="text-slate-400 hover:text-slate-200 text-lg font-mono cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <div>
                  <span className="text-slate-500 block text-[10px]">MMSI / CALLSIGN</span>
                  <span className="text-sky-400 font-bold">{activeVessel.mmsi} / HP-9231</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">FLAG / REGISTRY</span>
                  <span className="text-slate-200">{activeVessel.flag || 'Panama'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">CURRENT COORDS</span>
                  <span className="text-slate-200">
                    {activeVessel.lat}° N, {Math.abs(activeVessel.lon)}° W
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">DRAUGHT / DWT</span>
                  <span className="text-slate-200">14.8m / 115,000 DWT</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <div className="text-amber-400 font-bold text-xs mb-1 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 inline" />
                  INCIDENT CORRELATION NOTE
                </div>
                <p className="font-sans text-xs text-slate-300 leading-relaxed">
                  Radar and satellite telemetry correlate a sudden 58% speed drop at 04:22:15Z
                  coincident with the synthetic aperture radar spill plume centroid. Automatic AIS
                  transponder was briefly suppressed for 18 minutes.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowTelemetryModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={() => {
                  setShowTelemetryModal(false);
                  onNavigate('alerts');
                }}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-md"
              >
                Link to Incident Alert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Tactical Video Recon Viewer Modal */}
      <LiveOceanFeedViewer
        isOpen={isLiveFeedOpen}
        onClose={() => setIsLiveFeedOpen(false)}
        targetVessel={activeVessel}
        incident={INITIAL_INCIDENTS[0]}
      />
    </div>
  );
};
