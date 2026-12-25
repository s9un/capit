import { Component, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, Sparkles } from '@react-three/drei';
import { Physics, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { CapsuleEntity } from '../data/collectibles';
import { Cabinet } from './Cabinet';
import { CapsuleItem } from './CapsuleItem';
import { ClawRig, type ClawPhase } from './ClawRig';

let cachedFloorGridTex: THREE.CanvasTexture | null = null;
let cachedFloorGlowTex: THREE.CanvasTexture | null = null;

function getArcadeFloorGridTexture(): THREE.CanvasTexture {
  if (cachedFloorGridTex) return cachedFloorGridTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0b081b';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(139, 92, 246, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const p = (size / 4) * i;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  cachedFloorGridTex = tex;
  return tex;
}

function getFloorGlowTexture(): THREE.CanvasTexture {
  if (cachedFloorGlowTex) return cachedFloorGlowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
    grad.addColorStop(0.5, 'rgba(236, 72, 153, 0.18)');
    grad.addColorStop(1, 'rgba(9, 7, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedFloorGlowTex = tex;
  return tex;
}

function ArcadeBackdrop({ isLow }: { isLow: boolean }) {
  const gridTex = useMemo(() => getArcadeFloorGridTexture(), []);
  const glowTex = useMemo(() => getFloorGlowTexture(), []);

  return (
    <group>
      {/* Arcade tiled grid floor fading smoothly into scene fog */}
      <mesh position={[0, -2.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 28]} />
        <meshBasicMaterial map={gridTex} />
      </mesh>

      {/* Soft radial ambient glow beneath cabinet */}
      <mesh position={[0, -2.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10.5, 9.5]} />
        <meshBasicMaterial map={glowTex} transparent depthWrite={false} />
      </mesh>

      {/* Crisp neon floor ring */}
      <mesh position={[0, -2.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 3.55, 48]} />
        <meshBasicMaterial color="#ec4899" transparent opacity={0.38} />
      </mesh>

      {/* Distant low-poly arcade room silhouettes & neon strips (skipped in low quality) */}
      {!isLow && (
        <group>
          {/* Left distant cabinet silhouette */}
          <group position={[-6.8, -0.35, -6.2]} rotation={[0, 0.28, 0]}>
            <mesh>
              <boxGeometry args={[2.3, 3.7, 1.8]} />
              <meshBasicMaterial color="#120d26" />
            </mesh>
            <mesh position={[0, 1.45, 0.91]}>
              <planeGeometry args={[1.95, 0.34]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.28} />
            </mesh>
            <mesh position={[0, 0.35, 0.91]}>
              <planeGeometry args={[1.7, 1.2]} />
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.09} />
            </mesh>
          </group>

          {/* Right distant cabinet silhouette */}
          <group position={[6.8, -0.35, -6.2]} rotation={[0, -0.28, 0]}>
            <mesh>
              <boxGeometry args={[2.3, 3.7, 1.8]} />
              <meshBasicMaterial color="#120d26" />
            </mesh>
            <mesh position={[0, 1.45, 0.91]}>
              <planeGeometry args={[1.95, 0.34]} />
              <meshBasicMaterial color="#ec4899" transparent opacity={0.28} />
            </mesh>
            <mesh position={[0, 0.35, 0.91]}>
              <planeGeometry args={[1.7, 1.2]} />
              <meshBasicMaterial color="#a855f7" transparent opacity={0.09} />
            </mesh>
          </group>

          {/* Subtle back wall horizontal neon accent strips */}
          <mesh position={[0, 5.1, -9.5]}>
            <planeGeometry args={[22, 0.08]} />
            <meshBasicMaterial color="#a855f7" transparent opacity={0.32} />
          </mesh>
          <mesh position={[0, -0.9, -9.5]}>
            <planeGeometry args={[22, 0.06]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.22} />
          </mesh>
        </group>
      )}
    </group>
  );
}

interface CanvasErrorBoundaryProps {
  onError: () => void;
  fallback: ReactNode;
  children: ReactNode;
}

class CanvasErrorBoundary extends Component<CanvasErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

interface ClawMachineSceneProps {
  seriesId: string;
  capsules: CapsuleEntity[];
  inputVectorRef: React.MutableRefObject<{ x: number; z: number }>;
  dropSignal: number;
  canPlay: boolean;
  isDropping: boolean;
  catchChance: number;
  graphicsQuality?: GraphicsQuality;
  onAutoFallbackLow?: () => void;
  serverWillCatch?: boolean | null;
  paused?: boolean;
  getAimBonusRef?: React.MutableRefObject<() => number>;
  onReadyChange?: (ready: boolean) => void;
  onPhaseChange: (phase: ClawPhase) => void;
  onCapsuleWon: (uid: string) => void;
  onAttemptFinished: (grabbedSomething: boolean) => void;
}

export const ClawMachineScene = memo(function ClawMachineScene({
  seriesId,
  capsules,
  inputVectorRef,
  dropSignal,
  canPlay,
  isDropping,
  catchChance,
  graphicsQuality = 'medium',
  onAutoFallbackLow,
  serverWillCatch = null,
  paused = false,
  getAimBonusRef,
  onReadyChange,
  onPhaseChange,
  onCapsuleWon,
  onAttemptFinished,
}: ClawMachineSceneProps) {
  const capsuleBodies = useRef<Map<string, RapierRigidBody>>(new Map());
  const clawPosRef = useRef<{ x: number; z: number }>({ x: -1.42, z: 1.08 });

  useEffect(() => {
    if (!getAimBonusRef) return;
    getAimBonusRef.current = () => {
      let bestHoriz = Infinity;
      const cx = clawPosRef.current.x;
      const cz = clawPosRef.current.z;
      capsuleBodies.current.forEach((body) => {
        const t = body.translation();
        if (t.y <= -0.1) return;
        const d = Math.hypot(t.x - cx, t.z - cz);
        if (d < bestHoriz) bestHoriz = d;
      });
      if (bestHoriz <= 0.14) return 10;
      if (bestHoriz <= 0.24) return 5;
      return 0;
    };
  }, [getAimBonusRef]);

  const registerBody = useCallback((uid: string, body: RapierRigidBody | null) => {
    if (body) {
      capsuleBodies.current.set(uid, body);
    } else {
      capsuleBodies.current.delete(uid);
    }
  }, []);

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const isLow = graphicsQuality === 'low';
  const isHigh = graphicsQuality === 'high';
  const enableAntialias = !isLow;
  const enableShadows = isHigh;
  const enableNeonLights = !isLow;
  // Keep PMREM <Environment> strictly in High mode to avoid blank WebGL canvas on low-end mobile GPUs
  const enableEnv = isHigh;
  const dprRange: [number, number] = isLow
    ? [1, 1.25]
    : isHigh
      ? isMobile
        ? [1, 2]
        : [1, 1.75]
      : [1, 1.5];

  const handleWebGLFallback = useCallback(() => {
    if (!isLow && onAutoFallbackLow) {
      onAutoFallbackLow();
    }
  }, [isLow, onAutoFallbackLow]);

  const contextLostCleanupRef = useRef<(() => void) | null>(null);
  const activeQualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const [readyQuality, setReadyQuality] = useState<GraphicsQuality | null>(null);
  const sceneReady = readyQuality === graphicsQuality;
  useEffect(() => {
    activeQualityRef.current = graphicsQuality;
    onReadyChange?.(sceneReady);
  }, [graphicsQuality, onReadyChange, sceneReady]);

  useEffect(() => {
    return () => {
      contextLostCleanupRef.current?.();
      contextLostCleanupRef.current = null;
    };
  }, [graphicsQuality]);

  return (
    <div className="relative h-full w-full">
      {!sceneReady && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#090714]">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-cyan-400/25 border-t-cyan-400" />
          <p className="text-xs font-medium text-slate-300">Memuat mesin capit...</p>
        </div>
      )}
      <CanvasErrorBoundary
        key={graphicsQuality}
        onError={handleWebGLFallback}
        fallback={
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#090714] px-6 text-center text-slate-200">
            <p className="font-display text-lg font-bold text-white">Gagal memuat grafis 3D</p>
            <p className="text-xs text-slate-400">
              Coba turunkan Kualitas Grafis ke Rendah di menu atau muat ulang aplikasi.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-cyan-500/20 px-4 py-2 text-xs font-bold text-cyan-200 ring-1 ring-cyan-400/40"
            >
              Muat Ulang
            </button>
          </div>
        }
      >
      <Canvas
        frameloop={paused ? 'demand' : 'always'}
        shadows={enableShadows}
        dpr={dprRange}
        gl={{ powerPreference: 'default', antialias: enableAntialias }}
        onCreated={({ gl }) => {
          setReadyQuality(graphicsQuality);
          contextLostCleanupRef.current?.();
          const canvasEl = gl.domElement;
          const qualityAtCreate = graphicsQuality;
          let disposed = false;

          const onContextLost = (e: Event) => {
            e.preventDefault();
            if (disposed || activeQualityRef.current !== qualityAtCreate) return;
            handleWebGLFallback();
          };

          canvasEl.addEventListener('webglcontextlost', onContextLost, { once: true });
          contextLostCleanupRef.current = () => {
            disposed = true;
            canvasEl.removeEventListener('webglcontextlost', onContextLost);
          };
        }}
        camera={{
          position: isMobile ? [0, 3.4, 10.2] : [0, 3.3, 8.4],
          fov: isMobile ? 48 : 44,
          near: 0.1,
          far: 50,
        }}
        className="h-full w-full touch-none"
      >
      <color attach="background" args={['#090714']} />
      <fog attach="fog" args={['#090714', 12, 28]} />

      <ambientLight intensity={isLow ? 0.88 : isHigh ? 0.6 : 0.72} />
      <hemisphereLight args={['#e0f2fe', '#1e1b4b', isLow ? 0.55 : isHigh ? 0.3 : 0.42]} />
      <directionalLight
        position={[4, 8, 5]}
        intensity={1.25}
        castShadow={enableShadows}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={5}
        shadow-camera-bottom={-3}
      />
      <pointLight position={[0, 3.1, 0]} intensity={2.0} distance={7} color="#e0e7ff" />
      {enableNeonLights && (
        <>
          <pointLight
            position={[-1.5, 1.5, 0.5]}
            intensity={isHigh ? 1.2 : 0.9}
            distance={5}
            color="#22d3ee"
          />
          <pointLight
            position={[1.5, 1.5, 0.5]}
            intensity={isHigh ? 1.2 : 0.9}
            distance={5}
            color="#ec4899"
          />
        </>
      )}

      <Suspense fallback={null}>
        {enableEnv && (
          <Environment
            resolution={isHigh ? 256 : 128}
            frames={1}
            environmentIntensity={isHigh ? 0.55 : 0.4}
          >
            <Lightformer
              form="rect"
              intensity={2.2}
              position={[0, 6, 2]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[10, 6, 1]}
              color="#f8fafc"
            />
            <Lightformer
              form="rect"
              intensity={1.8}
              position={[-5, 2, 2]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[6, 4, 1]}
              color="#22d3ee"
            />
            <Lightformer
              form="rect"
              intensity={1.8}
              position={[5, 2, 2]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[6, 4, 1]}
              color="#ec4899"
            />
            <Lightformer
              form="ring"
              intensity={1.0}
              position={[0, 2, 6]}
              scale={4}
              color="#fef3c7"
            />
          </Environment>
        )}

        <Physics gravity={[0, -9.81, 0]} paused={paused}>
          <Cabinet
            seriesId={seriesId}
            inputVectorRef={inputVectorRef}
            isDropping={isDropping}
            onCapsuleEnteredChute={onCapsuleWon}
          />

          <ClawRig
            inputVectorRef={inputVectorRef}
            dropSignal={dropSignal}
            canPlay={canPlay}
            catchChance={catchChance}
            serverWillCatch={serverWillCatch}
            capsuleBodies={capsuleBodies}
            clawPosRef={clawPosRef}
            onPhaseChange={onPhaseChange}
            onAttemptFinished={onAttemptFinished}
          />

          {capsules.map((cap) => (
            <CapsuleItem key={cap.uid} capsule={cap} registerBody={registerBody} />
          ))}
        </Physics>

        {isHigh && (
          <>
            <ContactShadows
              position={[0, -2.2, 0]}
              opacity={0.55}
              scale={12}
              blur={2.2}
              far={4}
              frames={1}
              resolution={256}
            />
            <Sparkles
              count={32}
              scale={[7, 5.5, 6]}
              size={2.2}
              speed={0.35}
              color="#a855f7"
              opacity={0.45}
            />
          </>
        )}

        <ArcadeBackdrop isLow={isLow} />
      </Suspense>

      <OrbitControls
        target={[0, 1.48, 0]}
        enablePan={false}
        minDistance={4.2}
        maxDistance={12.5}
        minPolarAngle={Math.PI * 0.16}
        maxPolarAngle={Math.PI * 0.54}
        minAzimuthAngle={-Math.PI * 0.42}
        maxAzimuthAngle={Math.PI * 0.42}
      />
      </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
});
