import React, { useState } from 'react';
import { ScreenId, Vessel, SpillIncident, MapLayerSettings } from './types';
import { INITIAL_VESSELS, INITIAL_INCIDENTS } from './data';
import { TopNavBar } from './components/TopNavBar';
import { SideNavBar } from './components/SideNavBar';
import { MonitoringDashboard } from './components/MonitoringDashboard';
import { SpillAnalysis } from './components/SpillAnalysis';
import { VesselInvestigation } from './components/VesselInvestigation';
import { AlertManagement } from './components/AlertManagement';
import { Documentation } from './components/Documentation';
import { ReportSpillModal } from './components/ReportSpillModal';
import { MapSettingsModal } from './components/MapSettingsModal';
import { ArchiveModal } from './components/ArchiveModal';
import { playHighPriorityAlertSound, playSubtleAdvisorySound } from './utils/soundEffects';
import { AlertOctagon, Volume2, X, ChevronRight, Waves } from 'lucide-react';

export default function App() {
  // Screen state starts on 'monitoring' (Monitoring Dashboard — Initial Screen)
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('monitoring');

  // Shared application state
  const [vessels, setVessels] = useState<Vessel[]>(INITIAL_VESSELS);
  const [incidents, setIncidents] = useState<SpillIncident[]>(INITIAL_INCIDENTS);
  const [selectedVesselId, setSelectedVesselId] = useState<string>('VSL-8831');
  const [selectedIncident, setSelectedIncident] = useState<SpillIncident>(INITIAL_INCIDENTS[0]);
  const [searchQuery, setSearchQuery] = useState('');

  // Active audio toast notification
  const [activeAlertToast, setActiveAlertToast] = useState<{
    incident: SpillIncident;
    visible: boolean;
  } | null>(null);

  // Modals state
  const [isReportSpillOpen, setIsReportSpillOpen] = useState(false);
  const [isMapSettingsOpen, setIsMapSettingsOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  // Map layer settings
  const [mapSettings, setMapSettings] = useState<MapLayerSettings>({
    sarFeed: true,
    thermalOverlay: true,
    vesselVectors: true,
    driftPrediction: true,
    tacticalGrid: true,
    bathymetry: true,
  });

  const handleToggleMapSetting = (key: keyof MapLayerSettings) => {
    setMapSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAddSpill = (newIncident: SpillIncident) => {
    setIncidents((prev) => [newIncident, ...prev]);
    setSelectedIncident(newIncident);

    // Trigger subtle notification sound effect for high-priority incidents
    if (newIncident.severity === 'critical') {
      playHighPriorityAlertSound(0.18);
    } else {
      playSubtleAdvisorySound(0.12);
    }

    // Show toast banner
    setActiveAlertToast({
      incident: newIncident,
      visible: true,
    });

    // Auto-dismiss toast after 6 seconds
    setTimeout(() => {
      setActiveAlertToast((current) => (current?.incident.id === newIncident.id ? null : current));
    }, 6500);
  };


  const unreadAlertsCount = incidents.filter((i) => i.status !== 'RESOLVED').length;

  return (
    <div className="h-screen w-screen bg-slate-950 text-slate-200 overflow-hidden flex flex-col font-['Inter'] antialiased selection:bg-sky-500 selection:text-slate-950">
      {/* Top Navigation Bar */}
      <TopNavBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenAlerts={() => {
          setCurrentScreen('alerts');
          setIsMobileNavOpen(false);
        }}
        onOpenSettings={() => setIsMapSettingsOpen(true)}
        unreadAlertsCount={unreadAlertsCount}
        isMobileMenuOpen={isMobileNavOpen}
        onToggleMobileMenu={() => setIsMobileNavOpen((prev) => !prev)}
      />

      {/* Main App Container */}
      <div className="flex flex-1 pt-16 h-full relative overflow-hidden bg-slate-950">
        {/* Side Navigation Bar (Responsive drawer on mobile, persistent on desktop) */}
        <SideNavBar
          currentScreen={currentScreen}
          onNavigate={(screen) => setCurrentScreen(screen)}
          onOpenReportSpill={() => setIsReportSpillOpen(true)}
          onOpenMapSettings={() => setIsMapSettingsOpen(true)}
          onOpenArchive={() => setIsArchiveOpen(true)}
          unreadAlertsCount={unreadAlertsCount}
          isMobileOpen={isMobileNavOpen}
          onCloseMobile={() => setIsMobileNavOpen(false)}
        />

        {/* Dynamic Screen View (Direct instant transition matching "none transition" spec) */}
        <main className="flex-1 ml-0 md:ml-64 lg:ml-72 w-full h-full relative overflow-hidden bg-slate-950">
          {currentScreen === 'monitoring' && (
            <MonitoringDashboard
              vessels={vessels}
              incidents={incidents}
              onNavigate={(screen) => setCurrentScreen(screen)}
              onSelectVesselForTracking={(vId) => setSelectedVesselId(vId)}
              onSelectIncident={(inc) => {
                setSelectedIncident(inc);
                setCurrentScreen('analysis');
              }}
            />
          )}

          {currentScreen === 'analysis' && (
            <SpillAnalysis
              currentIncident={selectedIncident}
              onNavigate={(screen) => setCurrentScreen(screen)}
              onDeployAsset={(incidentId) => {
                // Update incident state
                setIncidents((prev) =>
                  prev.map((i) =>
                    i.id === incidentId ? { ...i, status: 'UNDER INVESTIGATION' } : i
                  )
                );
              }}
            />
          )}

          {currentScreen === 'vessel-tracker' && (
            <VesselInvestigation
              vessels={vessels}
              selectedVesselId={selectedVesselId}
              onNavigate={(screen) => setCurrentScreen(screen)}
              onSelectVessel={(vId) => setSelectedVesselId(vId)}
            />
          )}

          {currentScreen === 'alerts' && (
            <AlertManagement
              incidents={incidents}
              onNavigate={(screen) => setCurrentScreen(screen)}
              onSelectIncidentForAnalysis={(inc) => {
                setSelectedIncident(inc);
              }}
            />
          )}

          {currentScreen === 'documentation' && (
            <Documentation />
          )}
        </main>
      </div>

      {/* Active Audio & High-Priority Incident Notification Toast */}
      {activeAlertToast && activeAlertToast.visible && (
        <div
          id="toast-high-priority-alert"
          className="fixed bottom-4 sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 max-w-md bg-slate-900/95 border-2 border-rose-500 rounded-2xl p-4 shadow-[0_10px_35px_rgba(244,63,94,0.35)] backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-300 flex items-start gap-3.5 select-none"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400 flex-shrink-0 mt-0.5">
            <AlertOctagon className="w-5 h-5 animate-pulse" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-rose-400">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                <span>NEW HIGH-PRIORITY INCIDENT</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded-md border border-slate-700">
                <Volume2 className="w-3 h-3 text-sky-400 animate-bounce" />
                <span>Audio Alert Chime</span>
              </div>
            </div>

            <div className="text-sm font-bold text-slate-100 truncate">
              {activeAlertToast.incident.title} ({activeAlertToast.incident.code})
            </div>
            <p className="text-xs text-slate-300 line-clamp-2 mt-0.5 leading-relaxed">
              {activeAlertToast.incident.description}
            </p>

            <div className="mt-2.5 flex items-center justify-between pt-2 border-t border-slate-800/80">
              <span className="font-mono text-[10px] text-slate-400">
                {activeAlertToast.incident.coordinatesFormatted}
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setSelectedIncident(activeAlertToast.incident);
                    setCurrentScreen('analysis');
                    setActiveAlertToast(null);
                  }}
                  className="px-3 py-1 bg-rose-500 hover:bg-rose-400 text-white font-mono text-xs font-bold rounded-lg flex items-center gap-1 shadow transition-colors cursor-pointer"
                >
                  <span>Inspect Plume</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveAlertToast(null)}
            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition-colors flex-shrink-0"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Interactive Support Modals */}
      <ReportSpillModal
        isOpen={isReportSpillOpen}
        onClose={() => setIsReportSpillOpen(false)}
        onSubmitSpill={handleAddSpill}
      />

      <MapSettingsModal
        isOpen={isMapSettingsOpen}
        onClose={() => setIsMapSettingsOpen(false)}
        settings={mapSettings}
        onToggleSetting={handleToggleMapSetting}
      />

      <ArchiveModal
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
      />
    </div>
  );
}
