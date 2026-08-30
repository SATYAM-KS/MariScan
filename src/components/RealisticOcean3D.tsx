import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import { Vessel, SpillIncident } from '../types';
import {
  Layers,
  Compass,
  Sun,
  Moon,
  CloudRain,
  Eye,
  Camera,
  Maximize,
  Volume2,
  VolumeX,
  Radio,
  Sliders,
  Sparkles,
  RotateCcw
} from 'lucide-react';

export type CameraPreset = 'tactical-3d' | 'sar-topdown' | 'vessel-chase' | 'drone-patrol';
export type EnvironmentLighting = 'day' | 'sunset' | 'night' | 'storm';
export type SeaState = 1 | 3 | 6; // Beaufort scale: 1=Calm, 3=Moderate, 6=Rough

export interface RealisticOcean3DProps {
  vessels: Vessel[];
  incidents: SpillIncident[];
  selectedVesselId?: string | null;
  onSelectVessel?: (vesselId: string) => void;
  onSelectSpill?: (incident: SpillIncident) => void;
  initialCameraPreset?: CameraPreset;
  showTacticalOverlays?: boolean;
  highlightSpill?: boolean;
  activeTimeView?: 't24' | 'current';
  showControlsBar?: boolean;
  heightClass?: string;
  focusTarget?: 'spill' | 'vessel' | null;
}

export interface RealisticOcean3DRef {
  resetCamera: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setEnvironment: (env: EnvironmentLighting) => void;
  setSeaState: (state: SeaState) => void;
}

export const RealisticOcean3D = forwardRef<RealisticOcean3DRef, RealisticOcean3DProps>(({
  vessels,
  incidents,
  selectedVesselId = 'VSL-8831',
  onSelectVessel,
  onSelectSpill,
  initialCameraPreset = 'tactical-3d',
  showTacticalOverlays = true,
  highlightSpill = true,
  activeTimeView = 'current',
  showControlsBar = true,
  heightClass = 'h-full',
  focusTarget = null
}, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  
  // Interactive UI State
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(initialCameraPreset);
  const [envLighting, setEnvLighting] = useState<EnvironmentLighting>('sunset');
  const [seaState, setSeaState] = useState<SeaState>(3);
  const [isThermalSAR, setIsThermalSAR] = useState(false);
  const [showDriftVectors, setShowDriftVectors] = useState(true);
  const [sonarAudioEnabled, setSonarAudioEnabled] = useState(false);
  const [hoveredVessel, setHoveredVessel] = useState<Vessel | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Audio Context for realistic tactical sonar pings
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Three.js internal references
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const oceanMeshRef = useRef<THREE.Mesh | null>(null);
  const oceanMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const vesselMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const radarSweepRef = useRef<THREE.Mesh | null>(null);
  const spillMeshRef = useRef<THREE.Group | null>(null);
  const driftParticlesRef = useRef<THREE.Points | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  // Camera Orbit Control State
  const cameraOrbitRef = useRef({
    radius: 420,
    theta: 0.8, // Azimuth angle
    phi: 0.95,   // Polar angle
    target: new THREE.Vector3(0, 0, 0),
    targetSmooth: new THREE.Vector3(0, 0, 0),
    isPointerDown: false,
    prevPointerX: 0,
    prevPointerY: 0,
    isRightClick: false,
  });

  // Sound generator function
  const playSonarPing = () => {
    if (!sonarAudioEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // High ping
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.6); // Decay
      
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.85);
    } catch {
      // Audio not permitted without interaction
    }
  };

  useImperativeHandle(ref, () => ({
    resetCamera: () => {
      setCameraPreset('tactical-3d');
      cameraOrbitRef.current.radius = 420;
      cameraOrbitRef.current.theta = 0.8;
      cameraOrbitRef.current.phi = 0.95;
      cameraOrbitRef.current.target.set(0, 0, 0);
    },
    setCameraPreset,
    setEnvironment: setEnvLighting,
    setSeaState,
  }));

  // Coordinate mapping: Convert Lat/Lon to 3D world (x, z)
  const centerLat = 28.54;
  const centerLon = -90.23;
  const latLonToWorld = (lat: number, lon: number): [number, number] => {
    const scale = 1200; // units per degree
    const x = (lon - centerLon) * scale;
    const z = -(lat - centerLat) * scale;
    return [x, z];
  };

  // Gerstner Wave height function in JS (matching vertex shader for vessel buoyancy)
  const getWaveHeightAt = (x: number, z: number, time: number, state: SeaState): { height: number; normal: THREE.Vector3 } => {
    const ampMult = state === 1 ? 0.35 : state === 6 ? 2.4 : 1.0;
    
    // Wave components (Direction, Amplitude, Frequency, Speed)
    const w1 = { dir: new THREE.Vector2(0.7, 0.7).normalize(), a: 3.5 * ampMult, k: 0.025, c: 1.4 };
    const w2 = { dir: new THREE.Vector2(-0.5, 0.8).normalize(), a: 2.2 * ampMult, k: 0.045, c: 1.8 };
    const w3 = { dir: new THREE.Vector2(0.9, -0.3).normalize(), a: 1.4 * ampMult, k: 0.08, c: 2.3 };
    const w4 = { dir: new THREE.Vector2(-0.2, -0.9).normalize(), a: 0.8 * ampMult, k: 0.14, c: 3.1 };

    let height = 0;
    let dx = 0;
    let dz = 0;

    [w1, w2, w3, w4].forEach((w) => {
      const dot = w.dir.x * x + w.dir.y * z;
      const phase = dot * w.k + time * w.c;
      height += w.a * Math.sin(phase);
      const d = w.a * w.k * Math.cos(phase);
      dx -= w.dir.x * d;
      dz -= w.dir.y * d;
    });

    const normal = new THREE.Vector3(-dx, 1, -dz).normalize();
    return { height, normal };
  };

  // Build Procedural 3D Vessel Models
  const createVesselModel = (vessel: Vessel, isSelected: boolean): THREE.Group => {
    const group = new THREE.Group();
    group.name = `vessel_${vessel.id}`;

    const isResponder = vessel.status === 'responder';
    const isSuspect = vessel.status === 'suspect';

    // Primary Hull Material
    const hullColor = isResponder ? 0xf8fafc : isSuspect ? 0x1e293b : 0x334155;
    const stripeColor = isResponder ? 0xf43f5e : isSuspect ? 0xf59e0b : 0x0284c7;

    const hullMat = new THREE.MeshStandardMaterial({
      color: hullColor,
      roughness: 0.4,
      metalness: 0.6,
    });

    const deckMat = new THREE.MeshStandardMaterial({
      color: isResponder ? 0x94a3b8 : 0x0f172a,
      roughness: 0.7,
      metalness: 0.3,
    });

    const stripeMat = new THREE.MeshStandardMaterial({
      color: stripeColor,
      roughness: 0.3,
      metalness: 0.2,
      emissive: isResponder ? 0xf43f5e : 0x000000,
      emissiveIntensity: isResponder ? 0.3 : 0,
    });

    // Main Ship Hull Shape
    const hullLength = isResponder ? 36 : 58;
    const hullWidth = isResponder ? 10 : 16;
    const hullHeight = isResponder ? 8 : 12;

    const hullGeo = new THREE.BoxGeometry(hullWidth, hullHeight, hullLength);
    const hullMesh = new THREE.Mesh(hullGeo, hullMat);
    hullMesh.position.y = hullHeight * 0.3;
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    group.add(hullMesh);

    // Bow Wedge (pointed front)
    const bowGeo = new THREE.ConeGeometry(hullWidth * 0.65, hullLength * 0.35, 4);
    const bowMesh = new THREE.Mesh(bowGeo, hullMat);
    bowMesh.rotation.x = Math.PI / 2;
    bowMesh.rotation.y = Math.PI / 4;
    bowMesh.position.set(0, hullHeight * 0.3, -hullLength * 0.6);
    group.add(bowMesh);

    // Deck Stripe / Decal
    const stripeGeo = new THREE.BoxGeometry(hullWidth + 0.2, 2, hullLength * 0.8);
    const stripeMesh = new THREE.Mesh(stripeGeo, stripeMat);
    stripeMesh.position.y = hullHeight * 0.55;
    group.add(stripeMesh);

    // Bridge / Superstructure
    const bridgeHeight = isResponder ? 7 : 14;
    const bridgeGeo = new THREE.BoxGeometry(hullWidth * 0.75, bridgeHeight, hullLength * 0.28);
    const bridgeMesh = new THREE.Mesh(bridgeGeo, hullMat);
    bridgeMesh.position.set(0, hullHeight * 0.5 + bridgeHeight * 0.5, hullLength * 0.2);
    group.add(bridgeMesh);

    // Bridge Windows (glowing cyan / warm gold)
    const windowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
    });
    const windowGeo = new THREE.BoxGeometry(hullWidth * 0.78, 2, hullLength * 0.12);
    const windowMesh = new THREE.Mesh(windowGeo, windowMat);
    windowMesh.position.set(0, hullHeight * 0.5 + bridgeHeight * 0.75, hullLength * 0.12);
    group.add(windowMesh);

    // Radar Mast & Rotating Radar
    const mastGeo = new THREE.CylinderGeometry(0.4, 0.6, 10, 8);
    const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b });
    const mastMesh = new THREE.Mesh(mastGeo, mastMat);
    mastMesh.position.set(0, hullHeight * 0.5 + bridgeHeight + 5, hullLength * 0.2);
    group.add(mastMesh);

    // Rotating Radar Bar
    const radarBarGeo = new THREE.BoxGeometry(6, 0.8, 1.2);
    const radarBarMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const radarBar = new THREE.Mesh(radarBarGeo, radarBarMat);
    radarBar.name = 'radar_antenna';
    radarBar.position.set(0, hullHeight * 0.5 + bridgeHeight + 10, hullLength * 0.2);
    group.add(radarBar);

    // Tanks / Containers for cargo tankers
    if (!isResponder) {
      for (let i = -1; i <= 1; i++) {
        const tankGeo = new THREE.CylinderGeometry(4.5, 4.5, hullLength * 0.18, 16);
        const tankMat = new THREE.MeshStandardMaterial({
          color: isSuspect ? 0x0f172a : 0x475569,
          roughness: 0.5,
          metalness: 0.5,
        });
        const tankMesh = new THREE.Mesh(tankGeo, tankMat);
        tankMesh.rotation.x = Math.PI / 2;
        tankMesh.position.set(0, hullHeight * 0.65, -hullLength * 0.15 + i * (hullLength * 0.22));
        group.add(tankMesh);
      }
    }

    // Wake Foam Emitter Plane Behind Vessel
    const wakeGeo = new THREE.PlaneGeometry(hullWidth * 1.6, hullLength * 2.2);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
    wakeMesh.rotation.x = -Math.PI / 2;
    wakeMesh.position.set(0, 0.5, hullLength * 1.1);
    group.add(wakeMesh);

    // 3D Vector Heading Line & Marker
    const headingLength = 40;
    const dirPoints = [
      new THREE.Vector3(0, 4, 0),
      new THREE.Vector3(0, 4, -headingLength),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(dirPoints);
    const lineMat = new THREE.LineDashedMaterial({
      color: isSuspect ? 0xf43f5e : isResponder ? 0x10b981 : 0x38bdf8,
      dashSize: 3,
      gapSize: 2,
      linewidth: 2,
    });
    const headingLine = new THREE.Line(lineGeo, lineMat);
    headingLine.computeLineDistances();
    group.add(headingLine);

    // 3D Floating Target Ring / Halo
    const ringGeo = new THREE.RingGeometry(hullWidth * 1.5, hullWidth * 1.7, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: isSuspect ? 0xf43f5e : isResponder ? 0x10b981 : 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: isSelected ? 0.9 : 0.4,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.name = 'target_halo';
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 1.5;
    group.add(ringMesh);

    // Initial orientation by vessel heading
    group.rotation.y = -THREE.MathUtils.degToRad(vessel.heading);

    return group;
  };

  // Initialize Three.js Scene, Camera, Ocean Shaders, and Lights
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Sky background color & fog
    scene.background = new THREE.Color(0x020617);
    scene.fog = new THREE.FogExp2(0x040c1e, 0.0012);

    // Camera
    const camera = new THREE.PerspectiveCamera(50, width / height, 1, 3000);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    // Environment Lighting
    const ambientLight = new THREE.AmbientLight(0x0a192f, 1.2);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff1dc, 2.8);
    sunLight.position.set(300, 450, -250);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 50;
    sunLight.shadow.camera.far = 1500;
    const d = 500;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    scene.add(sunLight);

    const moonLight = new THREE.DirectionalLight(0x38bdf8, 0.6);
    moonLight.position.set(-300, 300, 300);
    scene.add(moonLight);

    // Bathymetry Wireframe Grid at Ocean Bottom (y = -80)
    const bathyGeo = new THREE.PlaneGeometry(1600, 1600, 32, 32);
    const bathyMat = new THREE.MeshBasicMaterial({
      color: 0x0369a1,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const bathyMesh = new THREE.Mesh(bathyGeo, bathyMat);
    bathyMesh.rotation.x = -Math.PI / 2;
    bathyMesh.position.y = -90;
    scene.add(bathyMesh);

    // Custom Realistic Ocean Gerstner Wave Shader
    const oceanGeo = new THREE.PlaneGeometry(1600, 1600, 160, 160);
    oceanGeo.rotateX(-Math.PI / 2);

    const oceanUniforms = {
      uTime: { value: 0.0 },
      uSeaState: { value: seaState },
      uSunPosition: { value: sunLight.position },
      uDeepColor: { value: new THREE.Color(0x02172d) },
      uShallowColor: { value: new THREE.Color(0x0e5a8a) },
      uFoamColor: { value: new THREE.Color(0xffffff) },
      uIsThermalSAR: { value: isThermalSAR ? 1.0 : 0.0 },
      uSpillCenter: { value: new THREE.Vector2(-40, 30) },
      uSpillRadius: { value: 160.0 },
      uSpillViscosity: { value: 0.85 },
    };

    const vertexShader = `
      uniform float uTime;
      uniform float uSeaState;
      uniform vec2 uSpillCenter;
      uniform float uSpillRadius;
      
      varying vec3 vWorldPosition;
      varying vec3 vNormal;
      varying float vFoam;
      varying float vWaveHeight;
      varying float vSpillDist;

      // Gerstner Wave generator
      vec3 gerstnerWave(vec4 wave, vec3 p, inout vec3 tangent, inout vec3 binormal, float damping) {
        float steepness = wave.z * damping;
        float wavelength = wave.w;
        float k = 2.0 * 3.14159265 / wavelength;
        float c = sqrt(9.8 / k);
        vec2 d = normalize(wave.xy);
        float f = k * (dot(d, p.xz) - c * uTime * 0.8);
        float a = (steepness / k);

        tangent += vec3(
          -d.x * d.x * (steepness * sin(f)),
          d.x * (steepness * cos(f)),
          -d.x * d.y * (steepness * sin(f))
        );
        binormal += vec3(
          -d.x * d.y * (steepness * sin(f)),
          d.y * (steepness * cos(f)),
          -d.y * d.y * (steepness * sin(f))
        );

        return vec3(
          d.x * (a * cos(f)),
          a * sin(f),
          d.y * (a * cos(f))
        );
      }

      void main() {
        vec3 p = position;
        
        // Spill area dampens fine wave chop (viscous boundary physics)
        float distToSpill = length(p.xz - uSpillCenter);
        vSpillDist = distToSpill;
        float spillDamping = smoothstep(0.0, uSpillRadius * 1.2, distToSpill);
        float damping = mix(0.4, 1.0, spillDamping);

        float ampFactor = (uSeaState == 1.0) ? 0.35 : (uSeaState == 6.0) ? 2.3 : 1.0;

        vec3 gridPoint = p;
        vec3 tangent = vec3(1.0, 0.0, 0.0);
        vec3 binormal = vec3(0.0, 0.0, 1.0);

        // 4 Multi-directional Gerstner Waves
        p += gerstnerWave(vec4(0.7, 0.7, 0.32 * ampFactor, 90.0), gridPoint, tangent, binormal, damping);
        p += gerstnerWave(vec4(-0.6, 0.8, 0.22 * ampFactor, 45.0), gridPoint, tangent, binormal, damping);
        p += gerstnerWave(vec4(0.8, -0.4, 0.15 * ampFactor, 22.0), gridPoint, tangent, binormal, damping);
        p += gerstnerWave(vec4(-0.3, -0.9, 0.09 * ampFactor, 11.0), gridPoint, tangent, binormal, damping);

        vec3 normal = normalize(cross(binormal, tangent));
        vNormal = normal;
        vWaveHeight = p.y;
        vFoam = clamp((p.y - 2.8 * ampFactor) / 3.0, 0.0, 1.0);

        vec4 worldPos = modelMatrix * vec4(p, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `;

    const fragmentShader = `
      uniform vec3 uSunPosition;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFoamColor;
      uniform float uIsThermalSAR;
      uniform vec2 uSpillCenter;
      uniform float uSpillRadius;
      uniform float uTime;

      varying vec3 vWorldPosition;
      varying vec3 vNormal;
      varying float vFoam;
      varying float vWaveHeight;
      varying float vSpillDist;

      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPosition);
        vec3 normal = normalize(vNormal);

        // Fresnel reflection calculation
        float fresnel = 0.02 + 0.98 * pow(1.0 - max(dot(viewDir, normal), 0.0), 4.5);

        // Sun Specular reflection
        vec3 lightDir = normalize(uSunPosition - vWorldPosition);
        vec3 halfVector = normalize(lightDir + viewDir);
        float spec = pow(max(dot(normal, halfVector), 0.0), 128.0);
        vec3 specular = vec3(spec * 1.8);

        // Water depth gradient
        vec3 waterColor = mix(uDeepColor, uShallowColor, clamp(vWaveHeight * 0.15 + 0.5, 0.0, 1.0));
        vec3 skyReflection = mix(vec3(0.08, 0.18, 0.32), vec3(0.35, 0.65, 0.95), fresnel);
        vec3 baseColor = mix(waterColor, skyReflection, fresnel) + specular;

        // Foam on wave crests
        baseColor = mix(baseColor, uFoamColor, vFoam * 0.85);

        // Realistic Oil Slick Thin-Film Iridescence Shader
        if (vSpillDist < uSpillRadius) {
          float normDist = vSpillDist / uSpillRadius;
          float slickThickness = (1.0 - normDist) * (0.6 + 0.4 * sin(vWorldPosition.x * 0.05 + vWorldPosition.z * 0.05 + uTime * 0.5));
          
          // Thin film optical interference chromatic palette
          vec3 rainbow;
          rainbow.r = sin(slickThickness * 8.0) * 0.5 + 0.5;
          rainbow.g = sin(slickThickness * 8.0 + 2.09) * 0.5 + 0.5;
          rainbow.b = sin(slickThickness * 8.0 + 4.18) * 0.5 + 0.5;

          vec3 petroleumDark = vec3(0.015, 0.03, 0.05);
          vec3 slickColor = mix(petroleumDark, rainbow * 0.7, 0.55);

          // Dampen specular glare within viscous crude oil
          float slickFactor = smoothstep(1.0, 0.3, normDist);
          baseColor = mix(baseColor, slickColor, slickFactor * 0.85);
          baseColor += rainbow * spec * 0.4 * slickFactor;
        }

        // Thermal SAR Mode Shader
        if (uIsThermalSAR > 0.5) {
          float thermalVal = clamp(vWaveHeight * 0.3 + (vSpillDist < uSpillRadius ? 0.9 : 0.1), 0.0, 1.0);
          vec3 sarColor = mix(vec3(0.0, 0.05, 0.2), vec3(0.95, 0.25, 0.4), thermalVal);
          gl_FragColor = vec4(sarColor, 0.96);
          return;
        }

        gl_FragColor = vec4(baseColor, 0.94);
      }
    `;

    const oceanMat = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: oceanUniforms,
      transparent: true,
      side: THREE.DoubleSide,
    });
    oceanMaterialRef.current = oceanMat;

    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);
    oceanMeshRef.current = oceanMesh;

    // 3D Realistic Oil Spill Boundary Ring & Center Plume Emitter
    const spillGroup = new THREE.Group();
    const [spillX, spillZ] = latLonToWorld(incidents[0]?.lat || 28.538, incidents[0]?.lon || -90.231);
    spillGroup.position.set(spillX, 0.5, spillZ);

    // Glowing boundary ring
    const spillRingGeo = new THREE.RingGeometry(140, 144, 64);
    const spillRingMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const spillRing = new THREE.Mesh(spillRingGeo, spillRingMat);
    spillRing.rotation.x = -Math.PI / 2;
    spillGroup.add(spillRing);

    // Holographic Reticle at Spill Origin
    const reticleGeo = new THREE.RingGeometry(18, 22, 32);
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const reticleMesh = new THREE.Mesh(reticleGeo, reticleMat);
    reticleMesh.rotation.x = -Math.PI / 2;
    reticleMesh.position.y = 2;
    spillGroup.add(reticleMesh);

    scene.add(spillGroup);
    spillMeshRef.current = spillGroup;

    // 3D Radar Sweep Cone Projector
    const radarConeGeo = new THREE.CircleGeometry(380, 48, 0, Math.PI / 5);
    const radarConeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
    });
    const radarCone = new THREE.Mesh(radarConeGeo, radarConeMat);
    radarCone.rotation.x = -Math.PI / 2;
    radarCone.position.y = 1.2;
    scene.add(radarCone);
    radarSweepRef.current = radarCone;

    // 3D Drift Current Particles
    const particleCount = 120;
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = spillX + (Math.random() - 0.5) * 350;
      particlePos[i * 3 + 1] = 2 + Math.random() * 4;
      particlePos[i * 3 + 2] = spillZ + (Math.random() - 0.5) * 350;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 4.5,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
    });
    const driftParticles = new THREE.Points(particleGeo, particleMat);
    scene.add(driftParticles);
    driftParticlesRef.current = driftParticles;

    // Render Vessels in 3D
    vessels.forEach((v) => {
      const [vx, vz] = latLonToWorld(v.lat, v.lon);
      const isSelected = v.id === selectedVesselId;
      const vGroup = createVesselModel(v, isSelected);
      vGroup.position.set(vx, 0, vz);
      scene.add(vGroup);
      vesselMeshesRef.current.set(v.id, vGroup);
    });

    // Resize Handler
    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    // Initial Camera Placement
    cameraOrbitRef.current.radius = 450;
    cameraOrbitRef.current.theta = 0.85;
    cameraOrbitRef.current.phi = 0.95;

    // Animation Loop
    let clock = new THREE.Clock();

    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      const time = clock.getElapsedTime();

      // Update ocean shader time uniform
      if (oceanMaterialRef.current) {
        oceanMaterialRef.current.uniforms.uTime.value = time;
      }

      // Rotate radar sweep
      if (radarSweepRef.current) {
        radarSweepRef.current.rotation.z = -time * 0.7;
      }

      // Pulse spill boundary
      if (spillMeshRef.current) {
        const pulse = 1.0 + Math.sin(time * 2.0) * 0.03;
        spillMeshRef.current.scale.set(pulse, 1, pulse);
      }

      // Animate Drift Particles along ocean current (vector NE)
      if (driftParticlesRef.current) {
        const posAttr = driftParticlesRef.current.geometry.attributes.position;
        for (let i = 0; i < particleCount; i++) {
          let px = posAttr.getX(i) + 0.35; // moving East
          let pz = posAttr.getZ(i) - 0.25; // moving North
          if (px > spillX + 250 || pz < spillZ - 250) {
            px = spillX - 100 + (Math.random() - 0.5) * 80;
            pz = spillZ + 100 + (Math.random() - 0.5) * 80;
          }
          posAttr.setX(i, px);
          posAttr.setZ(i, pz);
        }
        posAttr.needsUpdate = true;
      }

      // Update 3D Vessel Buoyancy & Bobbing Physics
      vessels.forEach((v) => {
        const vMesh = vesselMeshesRef.current.get(v.id);
        if (vMesh) {
          const [vx, vz] = latLonToWorld(v.lat, v.lon);
          const { height: waveH, normal } = getWaveHeightAt(vx, vz, time, seaState);
          
          // Bob vessel smoothly with wave elevation
          vMesh.position.y = THREE.MathUtils.lerp(vMesh.position.y, waveH * 0.8 + 1.2, 0.1);
          
          // Pitch & roll vessel aligned with wave normal
          const pitch = normal.z * 0.15;
          const roll = normal.x * 0.2;
          vMesh.rotation.x = THREE.MathUtils.lerp(vMesh.rotation.x, pitch, 0.08);
          vMesh.rotation.z = THREE.MathUtils.lerp(vMesh.rotation.z, roll, 0.08);

          // Rotate radar antenna on bridge
          const antenna = vMesh.getObjectByName('radar_antenna');
          if (antenna) {
            antenna.rotation.y = time * 3.5;
          }

          // Pulse target halo
          const halo = vMesh.getObjectByName('target_halo');
          if (halo) {
            const hMat = halo as THREE.Mesh;
            (hMat.material as THREE.MeshBasicMaterial).opacity = 0.4 + Math.sin(time * 3) * 0.25;
          }
        }
      });

      // Update Camera based on Presets & Orbit Controls
      const orbit = cameraOrbitRef.current;
      
      if (cameraPreset === 'sar-topdown') {
        // High altitude orthogonal SAR view
        orbit.phi = THREE.MathUtils.lerp(orbit.phi, 0.05, 0.05);
        orbit.radius = THREE.MathUtils.lerp(orbit.radius, 680, 0.05);
      } else if (cameraPreset === 'drone-patrol') {
        // Cinematic slow circular orbit
        orbit.theta += 0.0025;
        orbit.phi = THREE.MathUtils.lerp(orbit.phi, 1.15, 0.05);
        orbit.radius = THREE.MathUtils.lerp(orbit.radius, 380, 0.05);
      } else if (cameraPreset === 'vessel-chase') {
        // Track suspect vessel VSL-8831
        const targetMesh = vesselMeshesRef.current.get(selectedVesselId || 'VSL-8831');
        if (targetMesh) {
          orbit.target.lerp(targetMesh.position, 0.06);
          orbit.radius = THREE.MathUtils.lerp(orbit.radius, 140, 0.05);
          orbit.phi = THREE.MathUtils.lerp(orbit.phi, 1.25, 0.05);
        }
      }

      // Smooth camera position from spherical coordinates
      const cx = orbit.target.x + orbit.radius * Math.sin(orbit.phi) * Math.sin(orbit.theta);
      const cy = orbit.target.y + orbit.radius * Math.cos(orbit.phi);
      const cz = orbit.target.z + orbit.radius * Math.sin(orbit.phi) * Math.cos(orbit.theta);

      camera.position.set(cx, cy, cz);
      camera.lookAt(orbit.target);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, [vessels, incidents, seaState, isThermalSAR, selectedVesselId]);

  // Environment Lighting Changes (Day / Sunset / Night / Storm)
  useEffect(() => {
    if (!sceneRef.current || !oceanMaterialRef.current) return;
    const scene = sceneRef.current;
    const mat = oceanMaterialRef.current;

    if (envLighting === 'day') {
      scene.background = new THREE.Color(0x0284c7);
      scene.fog = new THREE.FogExp2(0x0284c7, 0.0008);
      mat.uniforms.uDeepColor.value.set(0x034b75);
      mat.uniforms.uShallowColor.value.set(0x38bdf8);
    } else if (envLighting === 'sunset') {
      scene.background = new THREE.Color(0x0f172a);
      scene.fog = new THREE.FogExp2(0x1e1b4b, 0.001);
      mat.uniforms.uDeepColor.value.set(0x021528);
      mat.uniforms.uShallowColor.value.set(0x0284c7);
    } else if (envLighting === 'night') {
      scene.background = new THREE.Color(0x020617);
      scene.fog = new THREE.FogExp2(0x020617, 0.0014);
      mat.uniforms.uDeepColor.value.set(0x010914);
      mat.uniforms.uShallowColor.value.set(0x072744);
    } else if (envLighting === 'storm') {
      scene.background = new THREE.Color(0x090d16);
      scene.fog = new THREE.FogExp2(0x0f172a, 0.002);
      mat.uniforms.uDeepColor.value.set(0x030a14);
      mat.uniforms.uShallowColor.value.set(0x1e293b);
      setSeaState(6);
    }
  }, [envLighting]);

  // Mouse & Touch Orbit Controls Handlers
  const handlePointerDown = (e: React.PointerEvent) => {
    cameraOrbitRef.current.isPointerDown = true;
    cameraOrbitRef.current.prevPointerX = e.clientX;
    cameraOrbitRef.current.prevPointerY = e.clientY;
    cameraOrbitRef.current.isRightClick = e.button === 2;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!cameraOrbitRef.current.isPointerDown) {
      // Raycasting hover detection for 3D vessels
      if (cameraRef.current && sceneRef.current && mountRef.current) {
        const rect = mountRef.current.getBoundingClientRect();
        const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), cameraRef.current);
        
        const vesselMeshesList: THREE.Object3D[] = [];
        vesselMeshesRef.current.forEach((mesh) => vesselMeshesList.push(mesh));
        const intersects = raycaster.intersectObjects(vesselMeshesList, true);

        if (intersects.length > 0) {
          let topGroup = intersects[0].object;
          while (topGroup.parent && !topGroup.name.startsWith('vessel_') && topGroup.parent !== sceneRef.current) {
            topGroup = topGroup.parent;
          }
          const vId = topGroup.name.replace('vessel_', '');
          const matchV = vessels.find((v) => v.id === vId);
          if (matchV) {
            setHoveredVessel(matchV);
            return;
          }
        }
        setHoveredVessel(null);
      }
      return;
    }

    const orbit = cameraOrbitRef.current;
    const deltaX = e.clientX - orbit.prevPointerX;
    const deltaY = e.clientY - orbit.prevPointerY;
    orbit.prevPointerX = e.clientX;
    orbit.prevPointerY = e.clientY;

    if (orbit.isRightClick) {
      // Pan camera target
      orbit.target.x -= deltaX * 0.4;
      orbit.target.z -= deltaY * 0.4;
    } else {
      // Rotate azimuth and polar angles
      orbit.theta -= deltaX * 0.005;
      orbit.phi = Math.max(0.08, Math.min(Math.PI / 2 - 0.02, orbit.phi - deltaY * 0.005));
    }
  };

  const handlePointerUp = () => {
    cameraOrbitRef.current.isPointerDown = false;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const orbit = cameraOrbitRef.current;
    orbit.radius = Math.max(70, Math.min(900, orbit.radius + e.deltaY * 0.4));
  };

  const handleClick = (e: React.MouseEvent) => {
    if (cameraRef.current && sceneRef.current && mountRef.current) {
      const rect = mountRef.current.getBoundingClientRect();
      const mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const mouseY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(mouseX, mouseY), cameraRef.current);
      
      // Check vessel click
      const vesselMeshesList: THREE.Object3D[] = [];
      vesselMeshesRef.current.forEach((mesh) => vesselMeshesList.push(mesh));
      const intersects = raycaster.intersectObjects(vesselMeshesList, true);

      if (intersects.length > 0) {
        let topGroup = intersects[0].object;
        while (topGroup.parent && !topGroup.name.startsWith('vessel_') && topGroup.parent !== sceneRef.current) {
          topGroup = topGroup.parent;
        }
        const vId = topGroup.name.replace('vessel_', '');
        playSonarPing();
        if (onSelectVessel) {
          onSelectVessel(vId);
        }
        return;
      }

      // Check spill plume click
      if (spillMeshRef.current) {
        const spillIntersects = raycaster.intersectObjects(spillMeshRef.current.children, true);
        if (spillIntersects.length > 0 && onSelectSpill && incidents[0]) {
          playSonarPing();
          onSelectSpill(incidents[0]);
        }
      }
    }
  };

  return (
    <div className={`relative w-full ${heightClass} bg-slate-950 overflow-hidden select-none`}>
      {/* 3D WebGL Canvas Container */}
      <div
        ref={mountRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        onClick={handleClick}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full cursor-${isDragging ? 'grabbing' : 'grab'}`}
      />

      {/* Floating 3D HUD Badge */}
      <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2 pointer-events-none">
        <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-md px-3.5 py-1.5 rounded-xl flex items-center gap-2 shadow-xl pointer-events-auto">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="font-mono text-xs font-bold text-slate-200">
            3D REAL-TIME OCEAN ENGINE
          </span>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-xl flex items-center gap-2 font-mono text-xs text-slate-400 shadow-xl pointer-events-auto">
          <Compass className="w-3.5 h-3.5 text-sky-400" />
          <span>SEA STATE: BF-{seaState} (H_s: {seaState === 1 ? '0.6m' : seaState === 6 ? '3.4m' : '1.8m'})</span>
        </div>
      </div>

      {/* 3D Vessel Hover Card Tooltip */}
      {hoveredVessel && (
        <div className="absolute bottom-20 left-6 z-30 bg-slate-900/95 border border-sky-500/80 rounded-xl p-3 shadow-2xl backdrop-blur-md font-mono text-xs pointer-events-none">
          <div className="flex items-center gap-2 text-sky-400 font-bold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>{hoveredVessel.name}</span>
          </div>
          <div className="text-slate-400 mt-1">MMSI: {hoveredVessel.mmsi}</div>
          <div className="text-slate-300">SPD: {hoveredVessel.speed}kn | HDG: {hoveredVessel.heading}°</div>
          {hoveredVessel.status === 'suspect' && (
            <div className="text-rose-400 font-bold mt-1">⚠️ Suspect Spill Intercept (94% Conf.)</div>
          )}
        </div>
      )}

      {/* Interactive 3D Camera & Environmental Control Dock */}
      {showControlsBar && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-slate-800 rounded-2xl p-1.5 flex items-center gap-1.5 shadow-2xl backdrop-blur-md">
          {/* Camera Preset Buttons */}
          <div className="flex items-center gap-1 pr-2 border-r border-slate-800">
            <button
              onClick={() => setCameraPreset('tactical-3d')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                cameraPreset === 'tactical-3d'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              title="3D Tactical Orbit View"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>3D Orbit</span>
            </button>

            <button
              onClick={() => setCameraPreset('sar-topdown')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                cameraPreset === 'sar-topdown'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              title="Satellite Top-Down SAR View"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>SAR Top</span>
            </button>

            <button
              onClick={() => setCameraPreset('vessel-chase')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                cameraPreset === 'vessel-chase'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              title="Follow Active Vessel"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Follow Ship</span>
            </button>

            <button
              onClick={() => setCameraPreset('drone-patrol')}
              className={`px-3 py-1.5 rounded-xl font-mono text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                cameraPreset === 'drone-patrol'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
              title="Aerial Drone 360° Patrol"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Drone</span>
            </button>
          </div>

          {/* Sea State Toggle */}
          <div className="flex items-center gap-1 px-2 border-r border-slate-800">
            {( [1, 3, 6] as const).map((st) => (
              <button
                key={st}
                onClick={() => setSeaState(st)}
                className={`w-7 h-7 rounded-lg font-mono text-xs font-bold flex items-center justify-center transition-all cursor-pointer ${
                  seaState === st
                    ? 'bg-slate-800 text-sky-400 border border-sky-500/50 shadow-sm'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
                title={`Sea State Beaufort ${st}`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Lighting Mode Selector */}
          <div className="flex items-center gap-1 px-2 border-r border-slate-800">
            <button
              onClick={() => setEnvLighting('day')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                envLighting === 'day' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Daylight"
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              onClick={() => setEnvLighting('sunset')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                envLighting === 'sunset' ? 'bg-orange-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Sunset Glow"
            >
              <Sliders className="w-4 h-4" />
            </button>
            <button
              onClick={() => setEnvLighting('night')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                envLighting === 'night' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Tactical Night SAR"
            >
              <Moon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setEnvLighting('storm')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                envLighting === 'storm' ? 'bg-rose-500 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Stormy Sea"
            >
              <CloudRain className="w-4 h-4" />
            </button>
          </div>

          {/* Sonar Audio Pulse Toggle & Reset */}
          <div className="flex items-center gap-1 pl-1">
            <button
              onClick={() => {
                setSonarAudioEnabled(!sonarAudioEnabled);
                if (!sonarAudioEnabled) playSonarPing();
              }}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                sonarAudioEnabled ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50' : 'text-slate-400 hover:text-slate-200'
              }`}
              title={sonarAudioEnabled ? 'Mute Sonar Ping' : 'Enable Sonar Ping Audio'}
            >
              {sonarAudioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                cameraOrbitRef.current.radius = 420;
                cameraOrbitRef.current.theta = 0.8;
                cameraOrbitRef.current.phi = 0.95;
                cameraOrbitRef.current.target.set(0, 0, 0);
                setCameraPreset('tactical-3d');
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              title="Reset 3D Camera"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Onscreen Navigation hint */}
      <div className="absolute top-4 right-4 z-20 hidden lg:flex items-center gap-2 bg-slate-900/80 border border-slate-800 backdrop-blur-md px-3 py-1.5 rounded-xl font-mono text-[11px] text-slate-400 pointer-events-none shadow-lg">
        <span>Left-click: Orbit</span>
        <span>•</span>
        <span>Right-click: Pan</span>
        <span>•</span>
        <span>Scroll: Zoom</span>
      </div>
    </div>
  );
});
