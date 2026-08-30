import React, { useEffect, useRef, useState } from 'react';
import { Vessel, SpillIncident } from '../types';
import {
  Video,
  Eye,
  Camera,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Crosshair,
  Compass,
  Radio,
  Sliders,
  Sparkles,
  RefreshCw,
  Sun,
  Moon,
  AlertTriangle,
  Play,
  Pause,
  Layers,
  X
} from 'lucide-react';

export type FeedSensorMode = 'optical-4k' | 'flir-thermal' | 'sar-doppler' | 'rov-subsea';

interface LiveOceanFeedViewerProps {
  isOpen: boolean;
  onClose: () => void;
  targetVessel?: Vessel;
  incident?: SpillIncident;
}

export const LiveOceanFeedViewer: React.FC<LiveOceanFeedViewerProps> = ({
  isOpen,
  onClose,
  targetVessel,
  incident,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sensorMode, setSensorMode] = useState<FeedSensorMode>('optical-4k');
  const [zoomLevel, setZoomLevel] = useState<number>(5);
  const [isTrackingLocked, setIsTrackingLocked] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(true);
  const [thermalPalette, setThermalPalette] = useState<'ironbow' | 'white-hot' | 'black-hot'>('ironbow');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Time HUD
  const [timestamp, setTimestamp] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setTimestamp(d.toISOString().replace('T', ' ').slice(0, 19) + 'Z');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Photorealistic dynamic ocean simulation canvas loop
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const render = () => {
      time += 0.03;
      const width = canvas.width;
      const height = canvas.height;

      // Clear Canvas
      ctx.clearRect(0, 0, width, height);

      if (sensorMode === 'optical-4k') {
        // === OPTICAL 4K REAL OCEAN FEED ===
        // Sky Gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.45);
        skyGrad.addColorStop(0, '#0c4a6e');
        skyGrad.addColorStop(0.5, '#38bdf8');
        skyGrad.addColorStop(1, '#bae6fd');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, width, height * 0.45);

        // Sun & Atmospheric Haze
        ctx.save();
        const sunX = width * 0.7;
        const sunY = height * 0.2;
        const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 160);
        sunGlow.addColorStop(0, 'rgba(255, 255, 240, 0.9)');
        sunGlow.addColorStop(0.3, 'rgba(254, 240, 138, 0.5)');
        sunGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = sunGlow;
        ctx.fillRect(0, 0, width, height * 0.45);
        ctx.restore();

        // Realistic Deep Sea Water
        const seaGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
        seaGrad.addColorStop(0, '#0369a1');
        seaGrad.addColorStop(0.3, '#075985');
        seaGrad.addColorStop(0.7, '#0c4a6e');
        seaGrad.addColorStop(1, '#022c43');
        ctx.fillStyle = seaGrad;
        ctx.fillRect(0, height * 0.45, width, height * 0.55);

        // Dynamic Rolling Ocean Swells & Surface Foam
        for (let wave = 0; wave < 6; wave++) {
          const waveY = height * (0.45 + wave * 0.09);
          const waveAmp = 6 + wave * 4;
          const waveFreq = 0.008 - wave * 0.0008;
          const speed = (wave + 1) * 0.6;

          ctx.beginPath();
          ctx.moveTo(0, height);
          for (let x = 0; x <= width; x += 10) {
            const yOffset = Math.sin(x * waveFreq + time * speed) * waveAmp + Math.cos(x * 0.02 - time * 0.4) * 3;
            ctx.lineTo(x, waveY + yOffset);
          }
          ctx.lineTo(width, height);
          ctx.closePath();

          ctx.fillStyle = `rgba(3, 105, 161, ${0.25 + wave * 0.12})`;
          ctx.fill();

          // White Crest Foam Glints
          ctx.strokeStyle = `rgba(240, 249, 255, ${0.4 + wave * 0.08})`;
          ctx.lineWidth = 1.5 + wave * 0.4;
          ctx.stroke();
        }

        // Real Crude Oil Slick Plume Surface Sheen (Brown/Black & Rainbow Glint)
        const slickCenterX = width * 0.48;
        const slickCenterY = height * 0.68;
        const slickGrad = ctx.createRadialGradient(slickCenterX, slickCenterY, 20, slickCenterX, slickCenterY, 180 * (zoomLevel / 5));
        slickGrad.addColorStop(0, 'rgba(20, 10, 5, 0.85)'); // Heavy Crude Core
        slickGrad.addColorStop(0.4, 'rgba(67, 40, 24, 0.65)'); // Emulsion
        slickGrad.addColorStop(0.75, 'rgba(180, 83, 9, 0.4)'); // Rainbow Sheen
        slickGrad.addColorStop(0.95, 'rgba(56, 189, 248, 0.25)'); // Iridescent boundary
        slickGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = slickGrad;
        ctx.beginPath();
        ctx.ellipse(slickCenterX, slickCenterY, 220 * (zoomLevel / 5), 70 * (zoomLevel / 5), 0.15, 0, Math.PI * 2);
        ctx.fill();

        // Target Vessel (3D Hull Render)
        const shipX = width * 0.52;
        const shipY = height * 0.46;
        const scale = (zoomLevel / 5) * 1.1;

        ctx.save();
        ctx.translate(shipX, shipY);
        // Ship hull bobbing
        const shipBob = Math.sin(time * 1.5) * 4;
        ctx.translate(0, shipBob);

        // Vessel Hull
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-110 * scale, 0);
        ctx.lineTo(90 * scale, -4 * scale);
        ctx.lineTo(120 * scale, 12 * scale);
        ctx.lineTo(-90 * scale, 16 * scale);
        ctx.closePath();
        ctx.fill();

        // Hull Red Bottom
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.moveTo(-90 * scale, 16 * scale);
        ctx.lineTo(120 * scale, 12 * scale);
        ctx.lineTo(110 * scale, 22 * scale);
        ctx.lineTo(-80 * scale, 24 * scale);
        ctx.closePath();
        ctx.fill();

        // Superstructure & Bridge Tower
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-85 * scale, -28 * scale, 35 * scale, 28 * scale);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-80 * scale, -24 * scale, 25 * scale, 6 * scale); // Bridge Windows

        // Radar Mast & Rotating Antenna
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-67 * scale, -28 * scale);
        ctx.lineTo(-67 * scale, -44 * scale);
        ctx.stroke();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        const antennaRot = Math.cos(time * 3) * 12 * scale;
        ctx.moveTo(-67 * scale - antennaRot, -44 * scale);
        ctx.lineTo(-67 * scale + antennaRot, -44 * scale);
        ctx.stroke();

        // Ship Name
        ctx.font = `bold ${Math.max(8, 10 * scale)}px monospace`;
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(targetVessel?.name || 'OCEANIC VOYAGER', -40 * scale, 8 * scale);

        // Wake and stern wash
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-120 * scale, 18 * scale, 35 * scale, 8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      } else if (sensorMode === 'flir-thermal') {
        // === FLIR INFRARED THERMAL SENSOR ===
        // Cold sea vs warm ship & distinct thermal contrast of heavy crude oil
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, width, height);

        // Ocean Thermal Gradient (26.4°C ambient sea)
        const flirSea = ctx.createLinearGradient(0, 0, 0, height);
        if (thermalPalette === 'ironbow') {
          flirSea.addColorStop(0, '#1e1b4b');
          flirSea.addColorStop(0.5, '#4338ca');
          flirSea.addColorStop(1, '#6d28d9');
        } else if (thermalPalette === 'white-hot') {
          flirSea.addColorStop(0, '#334155');
          flirSea.addColorStop(1, '#64748b');
        } else {
          flirSea.addColorStop(0, '#cbd5e1');
          flirSea.addColorStop(1, '#94a3b8');
        }
        ctx.fillStyle = flirSea;
        ctx.fillRect(0, 0, width, height);

        // Thermal Slick Cold Anomaly (Crude oil has high thermal inertia / lower emissivity)
        const slickX = width * 0.5;
        const slickY = height * 0.65;
        const flirSlick = ctx.createRadialGradient(slickX, slickY, 10, slickX, slickY, 190 * (zoomLevel / 5));
        if (thermalPalette === 'ironbow') {
          flirSlick.addColorStop(0, '#000000'); // Coldest core (Crude)
          flirSlick.addColorStop(0.4, '#172554');
          flirSlick.addColorStop(0.7, '#f43f5e'); // High thermal edge transition
          flirSlick.addColorStop(1, 'rgba(67, 56, 202, 0)');
        } else {
          flirSlick.addColorStop(0, thermalPalette === 'white-hot' ? '#020617' : '#ffffff');
          flirSlick.addColorStop(1, 'rgba(100, 116, 139, 0)');
        }
        ctx.fillStyle = flirSlick;
        ctx.beginPath();
        ctx.ellipse(slickX, slickY, 210 * (zoomLevel / 5), 80 * (zoomLevel / 5), 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm Vessel Thermal Engine / Exhaust Heat Signatures (85°C+ hotspot)
        const shipX = width * 0.52;
        const shipY = height * 0.46;
        const scale = (zoomLevel / 5) * 1.1;

        ctx.save();
        ctx.translate(shipX, shipY);
        // Hull in Thermal
        ctx.fillStyle = thermalPalette === 'ironbow' ? '#f59e0b' : '#f8fafc';
        ctx.fillRect(-85 * scale, -24 * scale, 35 * scale, 24 * scale);

        // Exhaust Stack Hotspot (Bright yellow/white)
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(-70 * scale, -32 * scale, 8 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (sensorMode === 'sar-doppler') {
        // === SENTINEL-1 SYNTHETIC APERTURE RADAR (SAR) DOPPLER SCAN ===
        ctx.fillStyle = '#050b14';
        ctx.fillRect(0, 0, width, height);

        // Radar Speckle & Backscatter Noise Simulation
        const imgData = ctx.createImageData(width, height);
        const buffer = new Uint32Array(imgData.data.buffer);
        for (let i = 0; i < buffer.length; i++) {
          const noise = (Math.random() * 40 + 20) | 0;
          buffer[i] = (255 << 24) | (noise << 16) | (noise << 8) | noise;
        }
        ctx.putImageData(imgData, 0, 0);

        // SAR Slick Low-Backscatter Damping Area (Dark spot due to capillary wave attenuation)
        ctx.save();
        ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
        ctx.beginPath();
        ctx.ellipse(width * 0.48, height * 0.55, 230 * (zoomLevel / 5), 100 * (zoomLevel / 5), 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Metallic Vessel High-Backscatter Bright Return (Double-bounce corner reflection)
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 20;
        ctx.fillRect(width * 0.52, height * 0.44, 28 * (zoomLevel / 5), 14 * (zoomLevel / 5));
        ctx.restore();

        // Radar Sweep Line
        const sweepY = (time * 120) % height;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, sweepY);
        ctx.lineTo(width, sweepY);
        ctx.stroke();
      } else if (sensorMode === 'rov-subsea') {
        // === ROV SUBSEA DEEPWATER BATHYMETRY FEED (-1,420M) ===
        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, width, height);

        // Deepwater Spotlight Cone
        const spotX = width * 0.5;
        const spotY = height * 0.4;
        const spotGrad = ctx.createRadialGradient(spotX, spotY, 20, spotX, spotY, 260);
        spotGrad.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
        spotGrad.addColorStop(0.6, 'rgba(14, 116, 144, 0.15)');
        spotGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
        ctx.fillStyle = spotGrad;
        ctx.fillRect(0, 0, width, height);

        // Floating Marine Snow Particles
        ctx.fillStyle = 'rgba(240, 249, 255, 0.6)';
        for (let p = 0; p < 45; p++) {
          const px = ((p * 47 + time * 20) % width);
          const py = ((p * 31 + time * 35) % height);
          ctx.beginPath();
          ctx.arc(px, py, (p % 3) + 1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Seafloor Topography / Continental Slope
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, height * 0.75);
        ctx.bezierCurveTo(width * 0.3, height * 0.78, width * 0.7, height * 0.68, width, height * 0.72);
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
      }

      // === HUD TACTICAL OVERLAY (Reticle, Range, Pitch/Roll, Coordinates) ===
      ctx.save();
      // Center Targeting Crosshair
      const cx = width / 2;
      const cy = height / 2;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;

      // Crosshair lines
      ctx.beginPath();
      ctx.moveTo(cx - 30, cy);
      ctx.lineTo(cx - 8, cy);
      ctx.moveTo(cx + 8, cy);
      ctx.lineTo(cx + 30, cy);
      ctx.moveTo(cx, cy - 30);
      ctx.lineTo(cx, cy - 8);
      ctx.moveTo(cx, cy + 8);
      ctx.lineTo(cx, cy + 30);
      ctx.stroke();

      // Lock Box on Vessel
      if (isTrackingLocked) {
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - 45, cy - 35, 90, 70);

        // Corner brackets
        ctx.fillStyle = '#f43f5e';
        ctx.font = 'bold 10px monospace';
        ctx.fillText('TARGET LOCK: VSL-8831', cx - 45, cy - 42);
        ctx.fillText('RNG: 0.42 NM', cx - 45, cy + 48);
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [isOpen, sensorMode, zoomLevel, isTrackingLocked, thermalPalette]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
      <div className={`bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all ${
        isFullscreen ? 'w-full h-full' : 'max-w-5xl w-full h-[85vh]'
      }`}>
        {/* Modal Top Header Bar */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
                <h3 className="font-bold text-slate-100 text-sm font-mono tracking-wide">
                  LIVE MARITIME RECON STREAM &bull; GULF RECON 01
                </h3>
              </div>
              <p className="font-mono text-[11px] text-slate-400">
                Direct Feed: Sentinel-1 / USCG RQ-4 Global Hawk &bull; Lat 28.538°N, Lon 90.231°W
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500 hover:text-white text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Video Canvas Body with HUD Overlays */}
        <div className="flex-1 relative bg-slate-950 overflow-hidden flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            className="w-full h-full object-contain"
          />

          {/* Top Left Feed HUD Telemetry */}
          <div className="absolute top-4 left-4 font-mono text-xs text-sky-400 bg-slate-950/80 border border-slate-800 backdrop-blur-md px-3.5 py-2.5 rounded-xl space-y-1 shadow-lg pointer-events-none">
            <div className="flex items-center gap-2 text-slate-200 font-bold">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>STREAM: 4K UHD 60FPS [ENCRYPTED]</span>
            </div>
            <div className="text-slate-400 text-[11px]">UTC TIME: {timestamp}</div>
            <div className="text-slate-400 text-[11px]">TARGET: {targetVessel?.name || 'OCEANIC VOYAGER'} ({targetVessel?.mmsi})</div>
            <div className="text-slate-400 text-[11px]">OPTICAL ZOOM: {zoomLevel}X &bull; FOV: {(65 / (zoomLevel / 5)).toFixed(1)}°</div>
          </div>

          {/* Top Right Recording & Status Badge */}
          <div className="absolute top-4 right-4 flex items-center gap-2 pointer-events-none font-mono text-xs">
            <div className="bg-slate-950/80 border border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-xl flex items-center gap-2 text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="font-bold">REC [HD RAW]</span>
            </div>
            <div className="bg-slate-950/80 border border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-xl text-slate-300">
              ALT: 4,500 FT &bull; AZ: 142°
            </div>
          </div>

          {/* Bottom Left Sensor Switcher Pills */}
          <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2 bg-slate-950/90 border border-slate-800 backdrop-blur-md p-1.5 rounded-2xl shadow-xl">
            <button
              onClick={() => setSensorMode('optical-4k')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold transition-all cursor-pointer ${
                sensorMode === 'optical-4k'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              📷 4K Optical
            </button>
            <button
              onClick={() => setSensorMode('flir-thermal')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold transition-all cursor-pointer ${
                sensorMode === 'flir-thermal'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              🔥 FLIR Thermal IR
            </button>
            <button
              onClick={() => setSensorMode('sar-doppler')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold transition-all cursor-pointer ${
                sensorMode === 'sar-doppler'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              📡 SAR Doppler
            </button>
            <button
              onClick={() => setSensorMode('rov-subsea')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold transition-all cursor-pointer ${
                sensorMode === 'rov-subsea'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              🌊 ROV Subsea (-1420m)
            </button>
          </div>

          {/* Bottom Right Gimbal & Zoom Controls */}
          <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-slate-950/90 border border-slate-800 backdrop-blur-md p-1.5 rounded-2xl shadow-xl font-mono text-xs">
            <span className="text-slate-400 px-2">Zoom:</span>
            {[1, 5, 15, 30].map((z) => (
              <button
                key={z}
                onClick={() => setZoomLevel(z)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  zoomLevel === z
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {z}x
              </button>
            ))}

            <div className="h-4 w-px bg-slate-800 mx-1" />

            <button
              onClick={() => setIsTrackingLocked(!isTrackingLocked)}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                isTrackingLocked
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              {isTrackingLocked ? 'TRACK LOCK ON' : 'MANUAL GIMBAL'}
            </button>
          </div>
        </div>

        {/* Footer Intelligence Bar */}
        <div className="px-5 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <div className="flex items-center gap-4">
            <span className="text-slate-200 font-bold">HYDROCARBON INDEX: 94.2%</span>
            <span>SEA SURFACE TEMP: 26.4°C</span>
            <span>BAROMETRIC: 1014.2 hPa</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => alert('Snapshot captured and archived into incident dossier.')}
              className="hover:text-sky-400 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Save Frame
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
