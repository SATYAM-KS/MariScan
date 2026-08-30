import React from 'react';
import { MapLayerSettings } from '../types';
import { Layers, Check, X, Shield, Eye } from 'lucide-react';

interface MapSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: MapLayerSettings;
  onToggleSetting: (key: keyof MapLayerSettings) => void;
}

export const MapSettingsModal: React.FC<MapSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onToggleSetting,
}) => {
  if (!isOpen) return null;

  const layerOptions: { key: keyof MapLayerSettings; label: string; desc: string }[] = [
    { key: 'sarFeed', label: 'Synthetic Aperture Radar (SAR)', desc: 'False-color satellite radar slick detection' },
    { key: 'thermalOverlay', label: 'Thermal Anomaly Sensors', desc: 'Infrared surface temperature plume monitoring' },
    { key: 'vesselVectors', label: 'AIS Vessel Vectors & Heading', desc: 'Real-time transponder trajectory courses' },
    { key: 'driftPrediction', label: 'Hydrodynamic Drift Model', desc: 'Wind & ocean current vector forecasts' },
    { key: 'tacticalGrid', label: 'Sector 7 Tactical Grid', desc: 'Cartographic 40km coordinate matrix' },
    { key: 'bathymetry', label: 'Depth & Bathymetry Layer', desc: 'Subsea topography and coastal contours' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-slate-800 pb-4 mb-4">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              Tactical Map Overlays
            </h2>
            <p className="font-mono text-xs text-slate-400">
              Sensor feed & rendering preferences
            </p>
          </div>
        </div>

        <div className="space-y-2.5 font-mono text-xs">
          {layerOptions.map((opt) => (
            <div
              key={opt.key}
              onClick={() => onToggleSetting(opt.key)}
              className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                settings[opt.key]
                  ? 'bg-slate-950 border-sky-500/60 shadow-sm'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="font-bold text-slate-200 text-xs">{opt.label}</div>
                <div className="font-sans text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
              </div>
              <div
                className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                  settings[opt.key]
                    ? 'bg-sky-500 border-sky-500 text-slate-950 shadow-sm'
                    : 'bg-slate-800 border-slate-700 text-transparent'
                }`}
              >
                <Check className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold rounded-lg shadow-md transition-colors cursor-pointer"
          >
            Apply Overlays
          </button>
        </div>
      </div>
    </div>
  );
};
