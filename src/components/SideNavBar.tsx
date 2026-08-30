import React from 'react';
import { ScreenId } from '../types';
import {
  Activity,
  Satellite,
  Ship,
  AlertTriangle,
  Megaphone,
  Layers,
  History,
  Radio,
  X
} from 'lucide-react';

interface SideNavBarProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  onOpenReportSpill: () => void;
  onOpenMapSettings: () => void;
  onOpenArchive: () => void;
  unreadAlertsCount?: number;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const SideNavBar: React.FC<SideNavBarProps> = ({
  currentScreen,
  onNavigate,
  onOpenReportSpill,
  onOpenMapSettings,
  onOpenArchive,
  unreadAlertsCount = 3,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const handleNavClick = (screen: ScreenId) => {
    onNavigate(screen);
    if (onCloseMobile) onCloseMobile();
  };

  const handleActionClick = (action: () => void) => {
    action();
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay (md:hidden) */}
      {isMobileOpen && (
        <div
          id="mobile-nav-backdrop"
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
        />
      )}

      <nav
        id="side-nav-bar"
        className={`bg-slate-950 border-r border-slate-800 fixed left-0 top-0 h-full w-64 lg:w-72 flex flex-col pt-16 md:pt-20 pb-6 z-50 md:z-40 select-none shrink-0 transition-transform duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Header Hub Identity + Close on mobile */}
        <div className="px-5 sm:px-6 mb-4 sm:mb-6 pt-2 md:pt-0 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 tracking-tight">
                SURVEILLANCE HUB
              </h2>
              <p className="text-[11px] text-slate-400 font-mono">
                Sector B-12 Grid
              </p>
            </div>
          </div>

          {/* Close button for mobile drawer */}
          <button
            onClick={onCloseMobile}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-900"
            aria-label="Close Navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Navigation Tabs */}
        <div className="flex-1 flex flex-col gap-1 px-3 sm:px-4 overflow-y-auto">
          {/* Monitoring Tab */}
          <button
            id="nav-tab-monitoring"
            onClick={() => handleNavClick('monitoring')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg w-full text-left transition-all duration-200 cursor-pointer ${
              currentScreen === 'monitoring'
                ? 'active-nav text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 font-medium'
            }`}
          >
            <Activity className={`w-5 h-5 ${currentScreen === 'monitoring' ? 'text-sky-400 opacity-90' : 'opacity-60'}`} />
            <span className="text-sm font-medium">
              Monitoring
            </span>
          </button>

          {/* Spill Analysis Tab */}
          <button
            id="nav-tab-analysis"
            onClick={() => handleNavClick('analysis')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg w-full text-left transition-all duration-200 cursor-pointer ${
              currentScreen === 'analysis'
                ? 'active-nav text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 font-medium'
            }`}
          >
            <Satellite className={`w-5 h-5 ${currentScreen === 'analysis' ? 'text-sky-400 opacity-90' : 'opacity-60'}`} />
            <span className="text-sm font-medium">
              Analysis
            </span>
          </button>

          {/* Vessel Tracker Tab */}
          <button
            id="nav-tab-vessel-tracker"
            onClick={() => handleNavClick('vessel-tracker')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg w-full text-left transition-all duration-200 cursor-pointer ${
              currentScreen === 'vessel-tracker'
                ? 'active-nav text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 font-medium'
            }`}
          >
            <Ship className={`w-5 h-5 ${currentScreen === 'vessel-tracker' ? 'text-sky-400 opacity-90' : 'opacity-60'}`} />
            <span className="text-sm font-medium">
              Vessel Tracker
            </span>
          </button>

          {/* Alerts Tab */}
          <button
            id="nav-tab-alerts"
            onClick={() => handleNavClick('alerts')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg w-full text-left transition-all duration-200 cursor-pointer ${
              currentScreen === 'alerts'
                ? 'active-nav text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 font-medium'
            }`}
          >
            <AlertTriangle className={`w-5 h-5 ${currentScreen === 'alerts' ? 'text-sky-400 opacity-90' : 'opacity-60'}`} />
            <span className="text-sm font-medium">
              Alerts
            </span>
            {unreadAlertsCount > 0 && (
              <span
                id="alerts-count-badge"
                className={`ml-auto text-xs px-2 py-0.5 rounded-full font-bold font-mono ${
                  currentScreen === 'alerts'
                    ? 'bg-sky-400/20 text-sky-300'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                }`}
              >
                {unreadAlertsCount}
              </span>
            )}
          </button>

          {/* Documentation Tab */}
          <button
            id="nav-tab-documentation"
            onClick={() => handleNavClick('documentation')}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg w-full text-left transition-all duration-200 cursor-pointer ${
              currentScreen === 'documentation'
                ? 'active-nav text-sky-400 font-medium'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 font-medium'
            }`}
          >
            <Layers className={`w-5 h-5 ${currentScreen === 'documentation' ? 'text-sky-400 opacity-90' : 'opacity-60'}`} />
            <span className="text-sm font-medium">
              Documentation
            </span>
          </button>
        </div>

        {/* CTA & Footer Controls */}
        <div className="px-5 sm:px-6 mt-auto flex flex-col gap-3 sm:gap-4">
          {/* System Health Status Indicator */}
          <div className="bg-slate-900/60 p-3.5 sm:p-4 rounded-xl border border-slate-800">
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">
              System Health
            </p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
              <span className="text-xs font-medium text-slate-300">Live Data Sync</span>
            </div>
          </div>

          <button
            id="btn-report-spill"
            onClick={() => handleActionClick(onOpenReportSpill)}
            className="w-full py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-2 rounded-lg cursor-pointer active:scale-95 shadow-sm"
          >
            <Megaphone className="w-4 h-4" />
            <span>Report Spill</span>
          </button>

          <div className="flex flex-col gap-1 border-t border-slate-800 pt-2.5">
            <button
              id="btn-map-settings"
              onClick={() => handleActionClick(onOpenMapSettings)}
              className="flex items-center gap-3 px-3 py-2 w-full text-left text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors rounded-lg text-xs font-medium cursor-pointer"
            >
              <Layers className="w-4 h-4 text-slate-500" />
              <span>Map Settings</span>
            </button>

            <button
              id="btn-archive"
              onClick={() => handleActionClick(onOpenArchive)}
              className="flex items-center gap-3 px-3 py-2 w-full text-left text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors rounded-lg text-xs font-medium cursor-pointer"
            >
              <History className="w-4 h-4 text-slate-500" />
              <span>Archive</span>
            </button>
          </div>
        </div>
      </nav>
    </>
  );
};
