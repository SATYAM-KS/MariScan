import React, { useState, useEffect, useRef } from 'react';
import { SpillIncident, ScreenId } from '../types';
import { INITIAL_VESSELS, INITIAL_INCIDENTS } from '../data';
import { RealOceanSurveillanceMap } from './RealOceanSurveillanceMap';
import { RealisticOcean3D, RealisticOcean3DRef } from './RealisticOcean3D';
import { LiveOceanFeedViewer } from './LiveOceanFeedViewer';
import { generateIncidentReportPDF } from '../utils/reportGenerator';
import {
  MapPin,
  TrendingUp,
  CheckCircle,
  Wind,
  Send,
  Download,
  FileText,
  AlertTriangle,
  Play,
  Pause,
  Layers,
  Sparkles,
  Waves,
  Eye,
  Sliders,
  Rotate3d,
  ChevronRight,
  Video,
  Satellite,
  Activity,
  FileDown
} from 'lucide-react';

interface SpillAnalysisProps {
  currentIncident?: SpillIncident;
  onNavigate: (screen: ScreenId) => void;
  onDeployAsset?: (incidentId: string) => void;
}

export const SpillAnalysis: React.FC<SpillAnalysisProps> = ({
  currentIncident = INITIAL_INCIDENTS[0],
  onNavigate,
  onDeployAsset,
}) => {
  const oceanRef = useRef<RealisticOcean3DRef>(null);
  const [activeViewMode, setActiveViewMode] = useState<'real-satellite' | 'sar-3d'>('real-satellite');
  const [isPlaying, setIsPlaying] = useState(true);
  const [timelineProgress, setTimelineProgress] = useState(65);
  const [showDeploymentSuccess, setShowDeploymentSuccess] = useState(false);
  const [reportGenerated, setReportGenerated] = useState(false);
  const [isLiveFeedOpen, setIsLiveFeedOpen] = useState(false);

  // Auto playback animation for timeline
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setTimelineProgress((prev) => {
        if (prev >= 100) return 0;
        return prev + 1;
      });
    }, 250);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handleDeploy = () => {
    setShowDeploymentSuccess(true);
    if (onDeployAsset && currentIncident) {
      onDeployAsset(currentIncident.id);
    }
    setTimeout(() => {
      setShowDeploymentSuccess(false);
    }, 4000);
  };

  const handleGenerateReport = () => {
    try {
      const suspectVessel = INITIAL_VESSELS.find((v) => v.id === 'VSL-8831');
      generateIncidentReportPDF({
        incident: currentIncident,
        suspectVessel,
        dispatchedAsset: 'USCG Cutter Valiant (WMEC-621)',
      });
      setReportGenerated(true);
      setTimeout(() => {
        setReportGenerated(false);
      }, 4500);
    } catch (err) {
      console.error('Failed to generate incident PDF report:', err);
    }
  };

  const handleExportData = () => {
    const dataStr = JSON.stringify(
      {
        profile: 'Spill Profile Alpha - Mississippi Canyon',
        incident: currentIncident?.code || 'INC-992-CRIT',
        location: 'LAT 28.538 N / LON -90.231 W',
        estimatedArea: `${currentIncident.estimatedArea || 14.2} km²`,
        expansionRate: '+2.4%/hr',
        confidence: '94%',
        substance: 'Crude Oil (Heavy Viscous)',
        driftPrediction: {
          current: '1.2kts NE (Loop Current Eddy)',
          wind: '15kts ENE',
          trajectorySpread24h: '28.6 km²',
          bathymetry: 'Mississippi Canyon Trough (-1,420m)',
        },
        timestamp: new Date().toISOString(),
      },
      null,
      2
    );
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Spill_Profile_Alpha_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative w-full h-full flex flex-col lg:flex-row bg-slate-950 overflow-y-auto lg:overflow-hidden select-none">
      {/* Left: Real Satellite / 3D Ocean Simulation Canvas */}
      <div className="w-full min-h-[380px] sm:min-h-[460px] lg:min-h-0 lg:flex-1 relative overflow-hidden flex flex-col justify-between flex-shrink-0">
        <div className="absolute inset-0 z-0">
          {activeViewMode === 'real-satellite' ? (
            <RealOceanSurveillanceMap
              vessels={INITIAL_VESSELS}
              incidents={[currentIncident]}
              selectedVesselId="VSL-8831"
              onSelectVessel={() => onNavigate('vessel-tracker')}
              onOpenLiveFeed={() => setIsLiveFeedOpen(true)}
            />
          ) : (
            <RealisticOcean3D
              ref={oceanRef}
              vessels={INITIAL_VESSELS}
              incidents={[currentIncident]}
              initialCameraPreset="tactical-3d"
              showTacticalOverlays={true}
              highlightSpill={true}
              showControlsBar={true}
              onSelectVessel={() => onNavigate('vessel-tracker')}
            />
          )}
        </div>

        {/* Top Badges & Mode Switcher */}
        <div className="relative z-10 p-2.5 sm:p-4 flex flex-wrap items-center justify-between pointer-events-none gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <div className="bg-slate-950/85 border border-slate-800/90 backdrop-blur-md px-2.5 sm:px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 sm:gap-2 shadow-xl font-mono text-xs text-slate-200">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping flex-shrink-0" />
              <span className="font-bold text-[11px] sm:text-xs">PLUME STRUCTURE</span>
              <span className="text-slate-600 hidden sm:inline">|</span>
              <span className="text-slate-400 font-mono text-[10px] sm:text-[11px] hidden sm:inline">28°32'16"N, 90°13'51"W</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <div className="bg-slate-950/90 backdrop-blur-md rounded-xl p-1 flex border border-slate-800/90 shadow-xl">
              <button
                onClick={() => setActiveViewMode('real-satellite')}
                className={`px-2 sm:px-3 py-1 rounded-lg font-mono text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  activeViewMode === 'real-satellite'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Satellite className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">Satellite</span>
              </button>
              <button
                onClick={() => setActiveViewMode('sar-3d')}
                className={`px-2 sm:px-3 py-1 rounded-lg font-mono text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 cursor-pointer ${
                  activeViewMode === 'sar-3d'
                    ? 'bg-sky-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Waves className="w-3.5 h-3.5" />
                <span className="hidden xs:inline sm:inline">3D Swells</span>
              </button>
            </div>

            <button
              id="btn-generate-report-top"
              onClick={handleGenerateReport}
              className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 font-bold font-mono text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xl cursor-pointer active:scale-95 transition-all"
              title="Generate & Download Incident Report PDF"
            >
              <FileDown className="w-3.5 h-3.5 text-sky-400" />
              <span>Report PDF</span>
            </button>

            <button
              onClick={() => setIsLiveFeedOpen(true)}
              className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold font-mono text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xl cursor-pointer active:scale-95 transition-all"
            >
              <Video className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Recon</span>
            </button>
          </div>
        </div>

        {/* Central Evolution Timeline Scrubber */}
        <div className="relative z-10 mx-2.5 sm:mx-4 mb-2.5 sm:mb-4 bg-slate-950/90 backdrop-blur-md rounded-2xl border border-slate-800/90 p-2.5 sm:p-3.5 shadow-2xl">
          <div className="flex justify-between items-center mb-1.5 sm:mb-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-sky-500 hover:text-slate-950 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <span className="font-semibold text-xs text-slate-300">
                Drift Simulation
              </span>
            </div>
            <span className="font-mono text-[10px] sm:text-[11px] font-bold text-sky-400 flex items-center gap-1">
              {isPlaying ? '10x DRIFT' : 'PAUSED'}
            </span>
          </div>

          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const newPct = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
              setTimelineProgress(Math.round(newPct));
            }}
            className="relative w-full h-2 bg-slate-800 rounded-full cursor-pointer group overflow-hidden"
          >
            <div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-sky-500 to-rose-500 rounded-full transition-all"
              style={{ width: `${timelineProgress}%` }}
            />
          </div>

          <div className="flex justify-between mt-1.5 font-mono text-[9px] sm:text-[10px] text-slate-500">
            <span>T-00:00 (Origin)</span>
            <span className="hidden xs:inline">T+06:00</span>
            <span>T+12:00</span>
            <span className="text-sky-400 font-bold">LIVE RADAR</span>
          </div>
        </div>
      </div>

      {/* Right: Analysis Panel (HUD) */}
      <aside
        id="panel-spill-profile"
        className="w-full lg:w-[380px] xl:w-[420px] bg-slate-900/95 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col lg:h-full overflow-y-visible lg:overflow-y-auto z-10 shadow-2xl backdrop-blur-md flex-shrink-0"
      >
        {/* Panel Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-900 flex justify-between items-center sticky top-0 z-20">
          <div className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-rose-400 tracking-widest uppercase mb-1 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
              Real Hydrocarbon Analysis
            </span>
            <h3 className="text-lg font-bold text-slate-100">
              Spill Profile Alpha
            </h3>
          </div>
          <button
            onClick={() => onNavigate('vessel-tracker')}
            className="text-xs font-semibold text-sky-400 hover:text-sky-300 hover:underline flex items-center gap-0.5 cursor-pointer"
            title="Correlate Suspect Vessel"
          >
            Trace Origin →
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Success Banner if deployed */}
          {showDeploymentSuccess && (
            <div className="border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 p-3.5 rounded-xl flex items-center gap-2.5 font-mono text-xs animate-pulse shadow-sm">
              <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span>Response asset dispatched: CG CUTTER VALIANT en route (ETA 18m).</span>
            </div>
          )}

          {/* Success Banner if PDF Report generated */}
          {reportGenerated && (
            <div className="border border-sky-500/40 bg-sky-500/10 text-sky-300 p-3.5 rounded-xl flex items-center gap-2.5 font-mono text-xs animate-pulse shadow-sm">
              <FileDown className="w-4 h-4 text-sky-400 flex-shrink-0" />
              <span>Incident Report PDF downloaded for command center records.</span>
            </div>
          )}

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 gap-3">
            {/* Metric 1: Estimated Area */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 relative overflow-hidden shadow-sm">
              <div className="absolute top-0 left-0 w-1 h-full bg-rose-500" />
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Estimated Area
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-slate-100">
                  {currentIncident.estimatedArea || 14.2}
                </span>
                <span className="font-mono text-xs text-slate-400">km²</span>
              </div>
              <span className="font-mono text-[11px] text-rose-400 flex items-center mt-1 font-semibold">
                <TrendingUp className="w-3 h-3 mr-1 inline" />
                +2.4 m²/sec
              </span>
            </div>

            {/* Metric 2: Confidence Score */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 relative overflow-hidden shadow-sm">
              <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                Confidence Score
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-slate-100">
                  {currentIncident.confidenceScore || 94}
                </span>
                <span className="font-mono text-xs text-slate-400">%</span>
              </div>
              <span className="font-mono text-[11px] text-emerald-400 flex items-center mt-1 font-semibold">
                <CheckCircle className="w-3 h-3 mr-1 inline text-emerald-500" />
                Sentinel-1 SAR Radar
              </span>
            </div>
          </div>

          {/* Substance Classification */}
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950 shadow-sm">
            <div className="bg-slate-900 px-4 py-3 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-200">
                Multi-Layer Slick Thickness Profile
              </span>
            </div>
            <div className="p-4">
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-xs text-slate-400">
                  Primary Classification
                </span>
                <span className="font-mono text-xs font-bold text-sky-400">
                  {currentIncident.substance || 'Crude Oil (Heavy Viscous)'}
                </span>
              </div>

              {/* Progress bar breakdown */}
              <div className="w-full h-2.5 bg-slate-800 rounded-full flex overflow-hidden">
                <div className="h-full bg-rose-500 w-[75%]" title="Crude Core: 75%" />
                <div className="h-full bg-amber-500 w-[15%]" title="Rainbow Sheen: 15%" />
                <div className="h-full bg-slate-600 w-[10%]" title="Metallic Film: 10%" />
              </div>

              <div className="flex justify-between mt-2.5 font-mono text-[10px]">
                <span className="text-rose-400 font-semibold">Emulsion Core (75%)</span>
                <span className="text-amber-400 font-semibold">Rainbow Sheen (15%)</span>
                <span className="text-slate-500">Metallic Film (10%)</span>
              </div>
            </div>
          </div>

          {/* Ocean Hydrodynamics & Bathymetry Model */}
          <div className="border border-slate-800 rounded-2xl overflow-hidden bg-slate-950 flex flex-col shadow-sm">
            <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 flex justify-between items-center">
              <span className="text-xs font-bold text-slate-200">
                NOAA Current &amp; Loop Eddy Drift
              </span>
              <Wind className="w-4 h-4 text-sky-400" />
            </div>

            <div className="p-4 flex flex-col">
              <div className="flex justify-between font-mono text-xs text-slate-400 mb-3">
                <span>Current: {currentIncident.currentSpeed || '1.2kts NE'}</span>
                <span>Wind: {currentIncident.windSpeed || '15kts ENE'}</span>
              </div>

              {/* Simulated Prediction SVG Chart */}
              <div className="relative w-full h-[90px] border-b border-l border-slate-800">
                <div className="absolute inset-0 flex flex-col justify-between opacity-15 pointer-events-none">
                  <div className="w-full h-[1px] bg-slate-600" />
                  <div className="w-full h-[1px] bg-slate-600" />
                  <div className="w-full h-[1px] bg-slate-600" />
                </div>

                <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                  <defs>
                    <linearGradient id="driftGrad" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M 0,80 Q 25,75 50,50 T 100,20 L 100,100 L 0,100 Z"
                    fill="url(#driftGrad)"
                  />
                  <path
                    d="M 0,80 Q 25,75 50,50 T 100,20"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                  />
                  <circle cx="50" cy="50" r="3" fill="#38bdf8" className="animate-ping" />
                  <circle cx="50" cy="50" r="2.5" fill="#ffffff" />
                </svg>
              </div>

              <div className="flex justify-between font-mono text-[10px] text-slate-500 mt-2 px-1">
                <span>+0h (Now)</span>
                <span className="text-sky-400 font-semibold">+12h (Target Intercept)</span>
                <span>+24h</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-2.5 mt-auto pt-2 border-t border-slate-800">
            <button
              id="btn-generate-incident-report"
              onClick={handleGenerateReport}
              className="w-full bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-slate-950 font-bold text-xs py-3 rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-98 shadow-lg shadow-sky-500/20"
            >
              <FileDown className="w-4 h-4 text-slate-950" />
              <span>Generate Incident Report (PDF)</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                id="btn-export-spill-data"
                onClick={handleExportData}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs py-2.5 rounded-xl transition-colors uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-95 border border-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                Raw JSON
              </button>

              <button
                id="btn-deploy-asset"
                onClick={handleDeploy}
                className="bg-slate-800 hover:bg-slate-700 text-sky-400 border border-sky-500/30 font-bold text-xs py-2.5 rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                Deploy Asset
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Live Tactical Video Recon Viewer Modal */}
      <LiveOceanFeedViewer
        isOpen={isLiveFeedOpen}
        onClose={() => setIsLiveFeedOpen(false)}
        incident={currentIncident}
        targetVessel={INITIAL_VESSELS.find((v) => v.id === 'VSL-8831')}
      />
    </div>
  );
};
