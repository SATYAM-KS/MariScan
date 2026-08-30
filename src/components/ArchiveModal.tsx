import React from 'react';
import { History, CheckCircle, FileText, X } from 'lucide-react';

interface ArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ArchiveModal: React.FC<ArchiveModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const pastIncidents = [
    {
      code: 'INC-988-HIST',
      date: '2023-10-18',
      title: 'Bilge Discharge Corroboration',
      vessel: 'M/V PACIFIC STAR (MMSI 412998310)',
      action: 'Citation Issued / Fine Assessed',
      status: 'RESOLVED',
    },
    {
      code: 'INC-982-HIST',
      date: '2023-10-11',
      title: 'Bunker Fuel Sheen at Anchor 4',
      vessel: 'TUG RESOLUTE (MMSI 367001923)',
      action: 'Boom Deployment & Skimmer Clearance',
      status: 'RESOLVED',
    },
    {
      code: 'INC-976-HIST',
      date: '2023-09-29',
      title: 'Subsea Pipeline Valve Leakage',
      vessel: 'PLATFORM EPSILON-4',
      action: 'Emergency Isolation Valve Sealed',
      status: 'RESOLVED',
    },
  ];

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
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100">
              Sector 7 Historical Archive
            </h2>
            <p className="font-mono text-xs text-slate-400">
              Resolved maritime spill records & compliance actions
            </p>
          </div>
        </div>

        <div className="space-y-3 font-mono text-xs max-h-80 overflow-y-auto pr-1">
          {pastIncidents.map((item) => (
            <div
              key={item.code}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5"
            >
              <div className="flex justify-between items-center">
                <span className="font-bold text-sky-400">{item.code}</span>
                <span className="text-[10px] text-slate-500">{item.date}</span>
              </div>
              <div className="text-slate-200 font-semibold">{item.title}</div>
              <div className="text-[11px] text-slate-400">Vessel: {item.vessel}</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" />
                {item.action}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-mono text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Close Archive
          </button>
        </div>
      </div>
    </div>
  );
};
