import { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Float, OrbitControls, Sparkles, Text, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import {
  formatMedallionSerialLabel,
  getAssetUrl,
  getSeriesDisplayName,
  type CollectibleItem,
  type Tier,
} from '../data/collectibles';

interface Medallion3DProps {
  item: CollectibleItem;
  heightClass?: string;
  backImageUrl?: string;
}

const RING_PALETTE: Record<Tier, [string, string, string]> = {
  C: ['#334155', '#1e293b', '#0f172a'],
  B: ['#78350f', '#1c1917', '#451a03'],
  A: ['#475569', '#1e293b', '#334155'],
  SS: ['#713f12', '#0f172a', '#92400e'],
  SSR: ['#155e75', '#1e1b4b', '#581c87'],
};

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  isTop: boolean,
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width + 3);
  const totalArc = widths.reduce((sum, w) => sum + w, 0) / radius;
  let angle = isTop ? -Math.PI / 2 - totalArc / 2 : Math.PI / 2 + totalArc / 2;

  for (let i = 0; i < chars.length; i++) {
    const step = widths[i] / radius;
    const charAngle = isTop ? angle + step / 2 : angle - step / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(charAngle) * radius, cy + Math.sin(charAngle) * radius);
    ctx.rotate(isTop ? charAngle + Math.PI / 2 : charAngle - Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    angle = isTop ? angle + step : angle - step;
  }
  ctx.restore();
}

function useMedallionRingTexture(item: CollectibleItem, bottomLabel: string) {
  const texture = useMemo(() => {
    const size = 1024;
    const cx = size / 2;
    const cy = size / 2;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const [c1, c2, c3] = RING_PALETTE[item.tier];
      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, c1);
      grad.addColorStop(0.5, c2);
      grad.addColorStop(1, c3);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Dashed outer ring matching Opsi 1
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Top curved name centered in ring band (midpoint between 0.37 and 0.48 = 0.425)
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 54px "Plus Jakarta Sans", system-ui, sans-serif';
      drawCurvedText(ctx, item.name.toUpperCase(), cx, cy, size * 0.425, true);

      // Bottom curved [seri] - [tier]-[no]
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 48px "Plus Jakarta Sans", system-ui, sans-serif';
      drawCurvedText(ctx, bottomLabel, cx, cy, size * 0.425, false);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [item.name, item.tier, bottomLabel]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return texture;
}

function useCapitLogoTexture() {
  const texture = useMemo(() => {
    const w = 512;
    const h = 192;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '700 116px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Dark outline/shadow for crisp contrast on metallic medallion back
      ctx.shadowColor = 'rgba(2, 6, 23, 0.9)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;

      const grad = ctx.createLinearGradient(w * 0.14, 0, w * 0.86, 0);
      grad.addColorStop(0, '#fef08a'); // yellow-200
      grad.addColorStop(0.5, '#f9a8d4'); // pink-300
      grad.addColorStop(1, '#67e8f9'); // cyan-300

      ctx.fillStyle = grad;
      ctx.fillText('CAPIT', w / 2, h / 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return texture;
}

function MedallionArtworkFace({ imageUrl }: { imageUrl: string }) {
  const texture = useTexture(imageUrl);
  return (
    <mesh position={[0, 0, 0.082]}>
      <circleGeometry args={[0.96, 64]} />
      <meshStandardMaterial map={texture} roughness={0.3} metalness={0.08} />
    </mesh>
  );
}

function MedallionBackFace({ backImageUrl }: { backImageUrl: string }) {
  const texture = useTexture(backImageUrl);
  return (
    <mesh>
      <circleGeometry args={[1.28, 64]} />
      <meshStandardMaterial map={texture} roughness={0.22} metalness={0.55} />
    </mesh>
  );
}

function MedallionMesh({
  item,
  backImageUrl,
}: {
  item: CollectibleItem;
  backImageUrl: string;
}) {
  const bottomLabel = formatMedallionSerialLabel(item);
  const seriesName = getSeriesDisplayName(item.seriesId);
  const ringTexture = useMedallionRingTexture(item, bottomLabel);
  const capitLogoTexture = useCapitLogoTexture();

  const bodyColor =
    item.tier === 'SSR'
      ? '#172554'
      : item.tier === 'SS'
        ? '#422006'
        : item.tier === 'A'
          ? '#1e293b'
          : item.tier === 'B'
            ? '#451a03'
            : '#1e293b';

  const rimColor =
    item.tier === 'SSR'
      ? '#bae6fd'
      : item.tier === 'SS'
        ? '#fde047'
        : item.tier === 'A'
          ? '#e2e8f0'
          : item.tier === 'B'
            ? '#f59e0b'
            : '#94a3b8';

  return (
    <Float speed={1.8} rotationIntensity={0.2} floatIntensity={0.35}>
      <group>
        {/* Layer 1: Pinggiran Medallion Metalik & Badan Medallion 3D */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.4, 1.4, 0.13, 64]} />
          <meshStandardMaterial color={rimColor} metalness={0.9} roughness={0.18} />
        </mesh>

        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.3, 1.3, 0.148, 64]} />
          <meshStandardMaterial color={bodyColor} metalness={0.55} roughness={0.3} />
        </mesh>

        {/* Layer 2: Ring Depan dengan Teks Melengkung Identik Opsi 1 */}
        <mesh position={[0, 0, 0.076]}>
          <circleGeometry args={[1.29, 64]} />
          <meshStandardMaterial map={ringTexture} roughness={0.32} metalness={0.25} />
        </mesh>

        {/* Cincin Pembatas Gambar Tengah */}
        <mesh position={[0, 0, 0.08]}>
          <ringGeometry args={[0.955, 0.99, 64]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.7} roughness={0.25} />
        </mesh>

        {/* Layer 3 (Tengah): Gambar Karakter 1:1 di Sisi Depan Medallion (74% radius, sama persis Opsi 1) */}
        {item.imageUrl ? (
          <Suspense fallback={null}>
            <MedallionArtworkFace imageUrl={item.imageUrl} />
          </Suspense>
        ) : (
          <group position={[0, 0, 0.082]}>
            <mesh>
              <circleGeometry args={[0.96, 64]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <Text
              position={[0, 0, 0.01]}
              fontSize={item.kind === 'letter' ? 0.88 : 0.78}
              color={item.kind === 'letter' ? '#38bdf8' : '#ffffff'}
              anchorX="center"
              anchorY="middle"
              fontWeight={800}
            >
              {item.kind === 'letter' ? (item.letterValue ?? item.emoji) : item.emoji}
            </Text>
          </group>
        )}

        {/* Sisi Belakang Medallion 3D (Universal Semua Series) */}
        <group position={[0, 0, -0.078]} rotation={[0, Math.PI, 0]}>
          <Suspense
            fallback={
              <mesh>
                <circleGeometry args={[1.28, 64]} />
                <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
              </mesh>
            }
          >
            <MedallionBackFace backImageUrl={backImageUrl} />
          </Suspense>
          <mesh position={[0, 0.14, 0.012]}>
            <planeGeometry args={[1.38, 0.52]} />
            <meshBasicMaterial map={capitLogoTexture} transparent toneMapped={false} />
          </mesh>
          <Text
            position={[0, -0.14, 0.012]}
            fontSize={0.078}
            color="#bae6fd"
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.18}
            outlineWidth={0.008}
            outlineColor="#0f172a"
          >
            COLLECTIBLE MEDALLION
          </Text>
          <Text
            position={[0, -0.38, 0.012]}
            fontSize={0.078}
            color="#e2e8f0"
            anchorX="center"
            anchorY="middle"
            fontWeight={600}
            outlineWidth={0.006}
            outlineColor="#0f172a"
          >
            {seriesName}
          </Text>
        </group>

        {/* Layer 4: 3D Floating Sparkles */}
        {(item.tier === 'SSR' || item.tier === 'SS') && (
          <Sparkles
            count={typeof window !== 'undefined' && window.innerWidth < 640 ? 12 : 26}
            scale={[2.9, 2.9, 0.8]}
            size={2.4}
            speed={0.45}
            color={item.tier === 'SSR' ? '#67e8f9' : '#fde047'}
          />
        )}
      </group>
    </Float>
  );
}

export function Medallion3D({
  item,
  heightClass = 'h-[420px]',
  backImageUrl = getAssetUrl('/prizes/medallion-back.webp'),
}: Medallion3DProps) {
  const [autoRotate, setAutoRotate] = useState(true);
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

  return (
    <div className={`relative ${heightClass} w-full overflow-hidden rounded-2xl border border-cyan-400/25 bg-[radial-gradient(circle_at_center,#0f172a_0%,#020617_100%)]`}>
      <Canvas
        camera={{ position: [0, 0, 4.1], fov: 42 }}
        dpr={isMobile ? [1, 1.75] : [1, 2]}
        gl={{ antialias: true, powerPreference: 'default' }}
      >
        <ambientLight intensity={1.15} />
        <directionalLight position={[4, 5, 5]} intensity={1.9} />
        <pointLight position={[-4, -3, 4]} intensity={1.2} color="#38bdf8" />
        <pointLight position={[3, 2, -4]} intensity={1.1} color="#a855f7" />

        <MedallionMesh item={item} backImageUrl={backImageUrl} />

        <OrbitControls
          enablePan={false}
          minDistance={2.6}
          maxDistance={6.2}
          autoRotate={autoRotate}
          autoRotateSpeed={1.6}
        />
      </Canvas>

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs">
        <span className="rounded-lg bg-black/80 px-2.5 py-1 text-slate-300 sm:bg-black/60 sm:backdrop-blur-sm">
          Drag untuk putar 360° • Scroll untuk zoom
        </span>
        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          className="pointer-events-auto rounded-lg border border-white/15 bg-black/80 px-3 py-1 font-semibold text-white hover:bg-white/10 sm:bg-black/60 sm:backdrop-blur-sm"
        >
          {autoRotate ? 'Pause Putar' : 'Auto Putar'}
        </button>
      </div>
    </div>
  );
}
