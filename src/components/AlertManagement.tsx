import React, { useState } from 'react';
import { SpillIncident, ScreenId } from '../types';
import { playHighPriorityAlertSound, playSubtleAdvisorySound } from '../utils/soundEffects';
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Clock,
  MapPin,
  X,
  Send,
  FileText,
  Filter,
  ArrowUpDown,
  Ship,
  Wind,
  Compass,
  Check,
  Volume2
} from 'lucide-react';

interface AlertManagementProps {
  incidents: SpillIncident[];
  onNavigate: (screen: ScreenId) => void;
  onSelectIncidentForAnalysis?: (incident: SpillIncident) => void;
}

export const AlertManagement: React.FC<AlertManagementProps> = ({
  incidents,
  onNavigate,
  onSelectIncidentForAnalysis,
}) => {
  const [selectedIncident, setSelectedIncident] = useState<SpillIncident | null>(
    incidents.find((i) => i.code === 'INC-992-CRIT') || incidents[0]
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [sortBy, setSortBy] = useState<'time' | 'severity'>('time');
  const [dispatchedSuccess, setDispatchedSuccess] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logText, setLogText] = useState('Sector 7 Watch Officer logged SAR telemetry verification at 08:44 UTC.');

  const filteredIncidents = incidents
    .filter((i) => {
      if (filterSeverity === 'all') return true;
      return i.severity === filterSeverity;
    })
    .sort((a, b) => {
      if (sortBy === 'severity') {
        const order = { critical: 0, warning: 1, info: 2 };
        return order[a.severity] - order[b.severity];
      }
      return 0; // Default chronological
    });

  const handleSelectIncident = (incident: SpillIncident) => {
    setSelectedIncident(incident);
    setIsDrawerOpen(true);
  };

  const handleDispatch = () => {
    setDispatchedSuccess(true);
    setTimeout(() => setDispatchedSuccess(false), 4000);
  };

  const handleAnalyzeInDeepView = () => {
    if (selectedIncident && onSelectIncidentForAnalysis) {
      onSelectIncidentForAnalysis(selectedIncident);
    }
    onNavigate('analysis');
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-slate-950 overflow-hidden select-none">
      {/* Background Satellite Underlay */}
      <div
        className="absolute inset-0 z-0 opacity-25 grayscale-[30%]"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="absolute inset-0 grid-overlay pointer-events-none z-0 opacity-60" />

      {/* Main Container */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row p-3 sm:p-5 gap-3 sm:gap-5 overflow-y-auto lg:overflow-hidden">
        {/* Alerts List Column */}
        <div className="flex flex-col w-full lg:max-w-3xl bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl overflow-hidden flex-1 shadow-2xl flex-shrink-0">
          {/* List Header */}
          <div className="bg-slate-900 p-3 sm:p-4 border-b border-slate-800 flex justify-between items-center flex-wrap gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <h2 className="text-sm sm:text-base font-bold text-slate-100">
                Active Incident Alerts
              </h2>
              <span className="font-mono text-[11px] sm:text-xs bg-sky-500/10 text-sky-400 border border-sky-500/30 px-2 sm:px-2.5 py-0.5 rounded-full font-bold">
                {filteredIncidents.length} TOTAL
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2 items-center">
              <button
                onClick={() => playHighPriorityAlertSound(0.18)}
                className="font-mono text-[11px] sm:text-xs border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 px-2 sm:px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Test High-Priority Notification Chime"
              >
                <Volume2 className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden sm:inline">Chime</span>
              </button>

              {/* Filter dropdown */}
              <div className="relative">
                <select
                  value={filterSeverity}
                  onChange={(e) => setFilterSeverity(e.target.value as any)}
                  className="font-mono text-[11px] sm:text-xs border border-slate-700 bg-slate-800 text-slate-200 px-2 sm:px-3 py-1.5 rounded-lg cursor-pointer focus:outline-none focus:border-sky-500"
                >
                  <option value="all">ALL</option>
                  <option value="critical">CRITICAL</option>
                  <option value="warning">WARNINGS</option>
                  <option value="info">INFO</option>
                </select>
              </div>

              {/* Sort Toggle */}
              <button
                onClick={() => setSortBy((s) => (s === 'time' ? 'severity' : 'time'))}
                className="font-mono text-[11px] sm:text-xs border border-slate-700 bg-slate-800 px-2 sm:px-3 py-1.5 text-slate-300 hover:text-slate-100 hover:bg-slate-700 transition-colors rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{sortBy.toUpperCase()}</span>
              </button>
            </div>
          </div>

          {/* List Items */}
          <div className="overflow-y-auto flex-1 p-4 space-y-3">
            {filteredIncidents.map((incident) => {
              const isSelected = selectedIncident?.id === incident.id && isDrawerOpen;
              const isCritical = incident.severity === 'critical';
              const isWarning = incident.severity === 'warning';

              return (
                <div
                  key={incident.id}
                  id={`alert-card-${incident.id}`}
                  onClick={() => handleSelectIncident(incident)}
                  className={`border p-4 rounded-xl transition-all cursor-pointer flex items-start gap-4 ${
                    isCritical
                      ? isSelected
                        ? 'border-rose-500 bg-rose-500/15 shadow-lg'
                        : 'border-rose-500/40 bg-slate-950 hover:bg-rose-500/10'
                      : isWarning
                      ? isSelected
                        ? 'border-amber-500 bg-amber-500/15 shadow-lg'
                        : 'border-slate-800 bg-slate-950 hover:bg-slate-800/50'
                      : isSelected
                      ? 'border-emerald-500 bg-emerald-500/15 shadow-lg'
                      : 'border-slate-800 bg-slate-950 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    {isCritical ? (
                      <AlertTriangle className="w-5 h-5 text-rose-400 animate-pulse" />
                    ) : isWarning ? (
                      <AlertCircle className="w-5 h-5 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-1.5 flex-wrap gap-2">
                      <h3
                        className={`font-mono text-xs font-bold tracking-wider ${
                          isCritical
                            ? 'text-rose-400'
                            : isWarning
                            ? 'text-amber-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {incident.code}
                      </h3>
                      <span
                        className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          isCritical
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : isWarning
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        }`}
                      >
                        {incident.status}
                      </span>
                    </div>

                    <p className="text-slate-300 text-xs mb-3 leading-relaxed">
                      {incident.description}
                    </p>

                    <div className="flex flex-wrap gap-x-6 gap-y-1.5 font-mono text-[11px] text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isCritical
                              ? 'bg-rose-500'
                              : isWarning
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        <span>LAT/LON:</span>{' '}
                        <span className="text-slate-200">{incident.coordinatesFormatted}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>DETECTED:</span>{' '}
                        <span className="text-slate-200">{incident.detectedAgo}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Incident Detail Drawer (Docked on Right) */}
        {selectedIncident && isDrawerOpen && (
          <aside
            id="incident-drawer"
            className="w-full lg:w-[380px] xl:w-[420px] bg-slate-900/95 backdrop-blur-md border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl z-20 transition-all duration-300"
          >
            {/* Drawer Header */}
            <div className="bg-slate-900 p-4 border-b border-slate-800 flex justify-between items-center relative overflow-hidden">
              <div className="flex items-center gap-2 relative z-10">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <h2 className="font-mono text-xs text-rose-400 font-bold">
                  {selectedIncident.code} TELEMETRY
                </h2>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="text-slate-400 hover:text-slate-200 relative z-10 cursor-pointer p-1 rounded-lg hover:bg-slate-800 transition-colors"
                title="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Content Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Feedback banner */}
              {dispatchedSuccess && (
                <div className="bg-emerald-500/20 border border-emerald-500 text-emerald-300 p-3 rounded-xl font-mono text-xs flex items-center gap-2 animate-bounce">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>Dispatch order sent to Coast Guard Sector 7 Command.</span>
                </div>
              )}

              {/* SAR Imagery Summary Clip */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    SAR Imagery Summary
                  </span>
                  <span className="font-mono text-xs text-sky-400 font-bold">
                    T+00:12:45
                  </span>
                </div>

                <div
                  onClick={handleAnalyzeInDeepView}
                  className="relative h-44 border border-slate-800 rounded-xl overflow-hidden cursor-pointer group shadow-md"
                  title="Click to open Deep SAR Analysis"
                >
                  <div
                    className="bg-cover bg-center w-full h-full grayscale-[40%] group-hover:scale-105 transition-transform duration-500"
                    style={{
                      backgroundImage: `url('https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=800&q=80')`,
                      filter: 'contrast(140%) hue-rotate(180deg)',
                    }}
                  />
                  <div className="absolute inset-0 border border-rose-500/60 pointer-events-none m-3 flex items-center justify-center">
                    <div className="w-16 h-16 border-2 border-rose-500/60 rounded-full animate-ping" />
                    <div className="w-2.5 h-2.5 bg-rose-500 absolute rounded-full shadow-[0_0_10px_#f43f5e]" />
                  </div>
                  <div className="absolute bottom-2 right-2 bg-slate-950/90 border border-sky-500 text-sky-400 px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold shadow">
                    OPEN ANALYSIS →
                  </div>
                </div>
              </div>

              {/* Identified Proximity Vessels */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Proximity Vessels
                </span>

                <div className="border border-slate-800 bg-slate-950 p-3.5 rounded-xl flex justify-between items-center shadow-sm">
                  <div>
                    <div className="font-mono text-xs text-slate-200 font-bold flex items-center gap-1.5">
                      <Ship className="w-3.5 h-3.5 text-rose-400" />
                      M/V OCEANIC TIDE
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">
                      MMSI: 367123450
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[10px] font-bold text-amber-400 border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 rounded">
                      SUSPECT
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                      1.2nm away
                    </div>
                  </div>
                </div>

                <div className="border border-slate-800 bg-slate-950 p-3.5 rounded-xl flex justify-between items-center opacity-85 shadow-sm">
                  <div>
                    <div className="font-mono text-xs text-slate-200 font-bold flex items-center gap-1.5">
                      <Ship className="w-3.5 h-3.5 text-emerald-400" />
                      CG CUTTER VALIANT
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">
                      MMSI: 338900111
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[10px] font-bold text-emerald-400 border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 rounded">
                      RESPONDER
                    </div>
                    <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                      4.5nm away
                    </div>
                  </div>
                </div>
              </div>

              {/* Environmental Telemetry Data Grid */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Environmental Data
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <div className="font-mono text-[10px] text-slate-500">
                      WIND SPD
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-200 mt-0.5">
                      14 kts NW
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <div className="font-mono text-[10px] text-slate-500">
                      CURRENT
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-200 mt-0.5">
                      2.1 kts S
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <div className="font-mono text-[10px] text-slate-500">
                      SEA STATE
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-200 mt-0.5">
                      3 (Moderate)
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl">
                    <div className="font-mono text-[10px] text-slate-500">
                      EST. SPREAD
                    </div>
                    <div className="font-mono text-xs font-bold text-rose-400 mt-0.5">
                      High Risk
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="p-4 border-t border-slate-800 bg-slate-900 flex gap-2.5">
              <button
                id="btn-dispatch-unit"
                onClick={handleDispatch}
                className="flex-1 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 py-2.5 rounded-lg transition-all text-center uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-md"
              >
                <Send className="w-3.5 h-3.5" />
                Dispatch Unit
              </button>

              <button
                id="btn-log-entry"
                onClick={() => setLogModalOpen(true)}
                className="flex-1 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 py-2.5 rounded-lg transition-colors text-center uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <FileText className="w-3.5 h-3.5" />
                Log Entry
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Log Entry Modal */}
      {logModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-slate-100 mb-1">
              Add Official Incident Log Entry
            </h3>
            <p className="font-mono text-xs text-slate-400 mb-4">
              Appends to official maritime surveillance chain-of-custody log.
            </p>
            <textarea
              rows={4}
              value={logText}
              onChange={(e) => setLogText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 font-mono text-xs focus:outline-none focus:border-sky-500"
            />
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                onClick={() => setLogModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setLogModalOpen(false);
                  setDispatchedSuccess(true);
                  setTimeout(() => setDispatchedSuccess(false), 3000);
                }}
                className="px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-md"
              >
                Commit Entry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
