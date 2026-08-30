import React, { useState } from 'react';
import { Radar, Search, Bell, Settings, HelpCircle, Volume2, VolumeX, Menu, X } from 'lucide-react';
import { isAudioMuted, toggleAudioMute, playHighPriorityAlertSound } from '../utils/soundEffects';

interface TopNavBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenAlerts?: () => void;
  onOpenSettings?: () => void;
  unreadAlertsCount?: number;
  isMobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenAlerts,
  onOpenSettings,
  unreadAlertsCount = 3,
  isMobileMenuOpen = false,
  onToggleMobileMenu,
}) => {
  const [muted, setMuted] = useState(isAudioMuted());

  const handleToggleAudio = () => {
    const newMuted = toggleAudioMute();
    setMuted(newMuted);
    if (!newMuted) {
      playHighPriorityAlertSound(0.12);
    }
  };

  return (
    <header
      id="top-nav-bar"
      className="bg-slate-950/95 backdrop-blur-md border-b border-slate-800 flex justify-between items-center px-3 sm:px-6 w-full fixed top-0 left-0 right-0 z-50 h-16 shadow-sm"
    >
      {/* Brand logo & mobile hamburger */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Mobile Hamburger Toggle (md:hidden) */}
        <button
          id="btn-mobile-nav-toggle"
          onClick={onToggleMobileMenu}
          aria-label="Toggle Navigation Menu"
          className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white bg-slate-900 border border-slate-800 cursor-pointer active:scale-95 transition-colors"
        >
          {isMobileMenuOpen ? <X className="w-5 h-5 text-sky-400" /> : <Menu className="w-5 h-5" />}
        </button>

        <div className="w-8 h-8 bg-sky-500 rounded-lg flex items-center justify-center font-bold text-white shadow-sm flex-shrink-0">
          <Radar className="w-5 h-5 text-white" />
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
            MARISCAN
          </h1>
          <span className="text-xs text-sky-400 font-mono font-medium hidden sm:inline">
            // OPS-CENTER
          </span>
        </div>
      </div>

      {/* Center Tactical Search Bar (Hidden on smaller screens to prioritize viewport) */}
      <div className="hidden md:flex flex-1 max-w-xs lg:max-w-md mx-4 lg:mx-6 relative">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          id="tactical-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search coordinates, vessel ID, or alert..."
          className="w-full bg-slate-900 border border-slate-800 rounded-lg text-slate-200 placeholder:text-slate-500 pl-10 pr-4 py-2 font-mono text-xs focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 text-xs font-mono"
          >
            ✕
          </button>
        )}
      </div>

      {/* Trailing Quick Actions & Officer Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-3">
        <div className="hidden xl:flex items-center gap-4 text-xs font-medium text-slate-400 mr-2">
          <span>Region: <span className="text-slate-200 font-semibold">Sector B-12</span></span>
          <div className="h-4 w-[1px] bg-slate-800" />
          <span>Sync: <span className="text-slate-200 font-mono">14:02 UTC</span></span>
        </div>

        <button
          id="btn-nav-audio"
          aria-label="Toggle Audio Alerts"
          onClick={handleToggleAudio}
          className={`relative p-2 rounded-lg cursor-pointer active:scale-95 border transition-colors ${
            muted
              ? 'text-slate-600 hover:text-slate-400 bg-slate-900/40 border-slate-800'
              : 'text-sky-400 hover:text-sky-300 bg-sky-500/10 border-sky-500/30 shadow-sm'
          }`}
          title={muted ? 'Tactical Audio Alerts: Muted (Click to Unmute)' : 'Tactical Audio Alerts: Active (Click to Mute/Test)'}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          id="btn-nav-notifications"
          aria-label="notifications"
          onClick={onOpenAlerts}
          className="relative text-slate-400 hover:text-sky-400 hover:bg-slate-900 transition-colors p-2 rounded-lg cursor-pointer active:scale-95 border border-transparent hover:border-slate-800"
          title="Active Alerts"
        >
          <Bell className="w-4 h-4" />
          {unreadAlertsCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
          )}
        </button>

        <button
          id="btn-nav-settings"
          aria-label="settings"
          onClick={onOpenSettings}
          className="text-slate-400 hover:text-sky-400 hover:bg-slate-900 transition-colors p-2 rounded-lg cursor-pointer active:scale-95 border border-transparent hover:border-slate-800"
          title="Map & Radar Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          id="btn-nav-help"
          aria-label="help"
          onClick={() => {}}
          className="text-slate-400 hover:text-sky-400 hover:bg-slate-900 transition-colors p-2 rounded-lg cursor-pointer active:scale-95 border border-transparent hover:border-slate-800 hidden sm:flex"
          title="System Help & SOP"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        <div
          id="officer-profile-avatar"
          className="w-8 h-8 rounded-lg border border-slate-700 overflow-hidden ml-1 cursor-pointer relative bg-slate-900 flex items-center justify-center shadow-sm hover:border-sky-400 transition-colors flex-shrink-0"
          title="Officer On Duty - Watch Alpha"
        >
          <img
            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"
            alt="Surveillance Officer Profile"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </header>
  );
};
