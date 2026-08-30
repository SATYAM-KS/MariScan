import React, { useState } from 'react';
import { SpillIncident } from '../types';
import { Megaphone, MapPin, AlertTriangle, Check, X } from 'lucide-react';

interface ReportSpillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSpill: (newIncident: SpillIncident) => void;
}

export const ReportSpillModal: React.FC<ReportSpillModalProps> = ({
  isOpen,
  onClose,
  onSubmitSpill,
}) => {
  const [lat, setLat] = useState('28.5380');
  const [lon, setLon] = useState('-90.2310');
  const [substance, setSubstance] = useState('Crude Oil (Heavy)');
  const [severity, setSeverity] = useState<'critical' | 'warning' | 'info'>('critical');
  const [description, setDescription] = useState('Visual and radar observation of surface petroleum slick.');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const incNumber = Math.floor(900 + Math.random() * 99);
    const newInc: SpillIncident = {
      id: `INC-${incNumber}-${severity === 'critical' ? 'CRIT' : severity === 'warning' ? 'WARN' : 'INFO'}`,
      code: `INC-${incNumber}-${severity === 'critical' ? 'CRIT' : severity === 'warning' ? 'WARN' : 'INFO'}`,
      title: `Field Sighting in Sector 7`,
      description,
      severity,
      status: 'UNDER INVESTIGATION',
      lat: parseFloat(lat) || 28.538,
      lon: parseFloat(lon) || -90.231,
      coordinatesFormatted: `${lat}° N, ${lon}° W`,
      detectedAgo: 'Just now',
      timestamp: new Date().toTimeString().slice(0, 8) + ' UTC',
      estimatedArea: 8.5,
      substance,
      confidenceScore: 88,
      expansionRate: '+1.6 m²/sec',
      windSpeed: '12 kts E',
      currentSpeed: '1.0 kts NE',
      seaState: '2 (Slight)',
    };
    onSubmitSpill(newInc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-slate-800 pb-4 mb-4">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
            <Megaphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              Report Anomalous Marine Spill
            </h2>
            <p className="font-mono text-xs text-slate-400">
              Immediate escalation protocol for Sector 7 Surveillance
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 text-[10px] block mb-1 font-semibold uppercase">LATITUDE (°N)</label>
              <input
                type="text"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-sky-500 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 text-[10px] block mb-1 font-semibold uppercase">LONGITUDE (°W)</label>
              <input
                type="text"
                value={lon}
                onChange={(e) => setLon(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-sky-500 focus:outline-none"
                required
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 text-[10px] block mb-1 font-semibold uppercase">SUSPECTED SUBSTANCE</label>
            <select
              value={substance}
              onChange={(e) => setSubstance(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-sky-500 focus:outline-none"
            >
              <option value="Crude Oil (Heavy)">Crude Oil (Heavy)</option>
              <option value="Refined Fuel / Bilge Waste">Refined Fuel / Bilge Waste</option>
              <option value="Chemical Residue">Chemical Residue</option>
              <option value="Unknown Synthetic Slick">Unknown Synthetic Slick</option>
            </select>
          </div>

          <div>
            <label className="text-slate-400 text-[10px] block mb-1 font-semibold uppercase">SEVERITY LEVEL</label>
            <div className="grid grid-cols-3 gap-2">
              {(['critical', 'warning', 'info'] as const).map((sev) => (
                <button
                  type="button"
                  key={sev}
                  onClick={() => setSeverity(sev)}
                  className={`py-2 text-xs font-bold rounded-lg border uppercase transition-colors ${
                    severity === sev
                      ? sev === 'critical'
                        ? 'bg-rose-500 text-white border-rose-500 shadow-md'
                        : sev === 'warning'
                        ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-md'
                        : 'bg-emerald-500 text-slate-950 border-emerald-500 shadow-md'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
            {severity === 'critical' && (
              <p className="font-sans text-[11px] text-rose-400 mt-1.5 flex items-center gap-1">
                <span>🔊</span> High priority: Triggers audible tactical alert chime to command center.
              </p>
            )}
          </div>

          <div>
            <label className="text-slate-400 text-[10px] block mb-1 font-semibold uppercase">INCIDENT NOTES / DETAILS</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-200 focus:border-sky-500 focus:outline-none"
              required
            />
          </div>

          <div className="pt-3 border-t border-slate-800 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-300 hover:text-slate-100 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold rounded-lg shadow-md flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4" />
              Broadcast Alert
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
