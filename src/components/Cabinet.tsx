import { memo, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useTexture } from '@react-three/drei';
import { CuboidCollider, RigidBody, type IntersectionEnterPayload } from '@react-three/rapier';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { getAssetUrl, SERIES_LIST } from '../data/collectibles';

interface CabinetTextures {
  backWall: THREE.Texture;
  floor: THREE.Texture;
  stoneBody: THREE.Texture;
  pillar: THREE.Texture;
  frontPanel: THREE.Texture;
  deck: THREE.Texture;
}

function SeriesTextureProvider({
  seriesId,
  children,
}: {
  seriesId: string;
  children: (textures: CabinetTextures) => React.ReactNode;
}) {
  const [backWall, floor, stoneBody, pillar, frontPanel, deck] = useTexture([
    getAssetUrl(`/cabinets/${seriesId}/back-wall.jpg`),
    getAssetUrl(`/cabinets/${seriesId}/floor.jpg`),
    getAssetUrl(`/cabinets/${seriesId}/body.jpg`),
    getAssetUrl(`/cabinets/${seriesId}/pillar.jpg`),
    getAssetUrl(`/cabinets/${seriesId}/front-panel.jpg`),
    getAssetUrl(`/cabinets/${seriesId}/deck.jpg`),
  ]);

  const textures = useMemo<CabinetTextures>(() => {
    const configure = (tex: THREE.Texture, rx: number, ry: number) => {
      const cloned = tex.clone();
      cloned.colorSpace = THREE.SRGBColorSpace;
      if (rx > 1 || ry > 1) {
        cloned.wrapS = THREE.RepeatWrapping;
        cloned.wrapT = THREE.RepeatWrapping;
        cloned.repeat.set(rx, ry);
      }
      cloned.needsUpdate = true;
      return cloned;
    };

    return {
      backWall: configure(backWall, 1, 1),
      floor: configure(floor, 2, 2),
      stoneBody: configure(stoneBody, 2, 1),
      pillar: configure(pillar, 1, 3),
      frontPanel: configure(frontPanel, 1, 1),
      deck: configure(deck, 2, 1),
    };
  }, [backWall, floor, stoneBody, pillar, frontPanel, deck]);

  useEffect(() => {
    return () => {
      textures.backWall.dispose();
      textures.floor.dispose();
      textures.stoneBody.dispose();
      textures.pillar.dispose();
      textures.frontPanel.dispose();
      textures.deck.dispose();
    };
  }, [textures]);

  return <>{children(textures)}</>;
}

function FallingSnow() {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 80;

  const { geometry, speeds, phases, snowTexture } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const phs = new Float32Array(count);
    let seed = 20261225;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 3.6;
      positions[i * 3 + 1] = 0.1 + rand() * 3.25;
      positions[i * 3 + 2] = (rand() - 0.5) * 2.8;
      spd[i] = 0.35 + rand() * 0.45;
      phs[i] = rand() * Math.PI * 2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.55, 'rgba(255,255,255,0.85)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 32, 32);
    }
    const tex = new THREE.CanvasTexture(canvas);
    return { geometry: geom, speeds: spd, phases: phs, snowTexture: tex };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      snowTexture.dispose();
    };
  }, [geometry, snowTexture]);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) - speeds[i] * dt;
      let x = attr.getX(i) + Math.sin(t * 0.9 + phases[i]) * 0.12 * dt;
      if (y < 0.05) {
        y = 3.35;
        x = ((Math.sin(i * 12.9898 + t) * 43758.5453) % 1) * 3.6 - 1.8;
        if (x < -1.8) x += 3.6;
        if (x > 1.8) x -= 3.6;
      }
      attr.setXY(i, x, y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} renderOrder={4}>
      <pointsMaterial
        map={snowTexture}
        size={0.11}
        color="#ffffff"
        transparent
        opacity={0.92}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

interface NeonTubeMeshData {
  coreGeo: THREE.TubeGeometry;
  haloGeo: THREE.TubeGeometry;
  coreColor: string;
  glowColor: string;
}

const GLOW_BY_CORE: Record<string, string> = {
  '#fef08a': '#facc15',
  '#facc15': '#facc15',
  '#fdba74': '#fb7185',
  '#fb7185': '#fb7185',
  '#f9a8d4': '#ec4899',
  '#f472b6': '#ec4899',
  '#ec4899': '#ec4899',
  '#c4b5fd': '#8b5cf6',
  '#67e8f9': '#06b6d4',
};

function NeonCapitSign3D() {
  const [tubes, setTubes] = useState<NeonTubeMeshData[]>([]);

  useEffect(() => {
    let cancelled = false;
    const created: NeonTubeMeshData[] = [];
    const loader = new SVGLoader();

    loader.load(getAssetUrl('/assets/logo-capit-neon.svg'), (data) => {
      if (cancelled) return;
      // Scaled +20% (~3.08 width) for viewBox 1000x280
      const scale = 0.00308;
      const centerX = 500;
      const centerY = 140;

      for (const path of data.paths) {
        const style = (path.userData?.style ?? {}) as Record<string, unknown>;
        const stroke = (typeof style.stroke === 'string' ? style.stroke : '').toLowerCase();
        const strokeWidth = Number(style.strokeWidth ?? 0);
        // Select only the unique glass-tube strokes (10..14), skipping outer glow & inner core duplicates
        if (!stroke || stroke === 'none' || strokeWidth < 10 || strokeWidth > 14) continue;
        // Skip translucent inner cut on C
        if (Number(style.strokeOpacity ?? 1) < 0.9 || Number(style.opacity ?? 1) < 0.9) {
          continue;
        }

        const glowColor = GLOW_BY_CORE[stroke] ?? stroke;
        const tubeRadius = strokeWidth >= 12 ? 0.025 : 0.017;
        const haloRadius = tubeRadius * 1.9;

        for (const subPath of path.subPaths) {
          const pts2 = subPath.getPoints(36);
          if (pts2.length < 2) continue;

          // Detect closed loop if first & last points coincide
          const first = pts2[0];
          const last = pts2[pts2.length - 1];
          const isClosed = Math.hypot(first.x - last.x, first.y - last.y) < 1.5;
          const cleanPts = isClosed && pts2.length > 3 ? pts2.slice(0, -1) : pts2;

          // Build exact CurvePath of LineCurve3 segments so straight lines & corners never warp
          const curvePath = new THREE.CurvePath<THREE.Vector3>();
          const pts3 = cleanPts.map(
            (p) => new THREE.Vector3((p.x - centerX) * scale, -(p.y - centerY) * scale, 0)
          );
          for (let i = 0; i < pts3.length - 1; i += 1) {
            if (pts3[i].distanceTo(pts3[i + 1]) > 1e-4) {
              curvePath.add(new THREE.LineCurve3(pts3[i], pts3[i + 1]));
            }
          }
          if (isClosed && pts3.length > 2 && pts3[pts3.length - 1].distanceTo(pts3[0]) > 1e-4) {
            curvePath.add(new THREE.LineCurve3(pts3[pts3.length - 1], pts3[0]));
          }
          if (curvePath.curves.length === 0) continue;

          const segments = Math.min(128, Math.max(32, curvePath.curves.length * 2));

          created.push({
            coreGeo: new THREE.TubeGeometry(curvePath, segments, tubeRadius, 10, isClosed),
            haloGeo: new THREE.TubeGeometry(curvePath, Math.max(24, Math.floor(segments * 0.75)), haloRadius, 8, isClosed),
            coreColor: '#ffffff',
            glowColor,
          });
        }
      }

      setTubes(created);
    });

    return () => {
      cancelled = true;
      created.forEach((t) => {
        t.coreGeo.dispose();
        t.haloGeo.dispose();
      });
    };
  }, []);

  return (
    <group position={[0, 4.84, 1.72]}>
      {/* Two sleek vertical mounting standoffs resting on top of the marquee housing (no grid/frame) */}
      {[-0.94, 0.94].map((px) => (
        <mesh key={px} position={[px, -0.24, -0.06]}>
          <cylinderGeometry args={[0.026, 0.032, 0.36, 10]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}
      {/* Subtle thin horizontal mounting bar tucked behind the 3D neon tubes */}
      <mesh position={[0, 0, -0.065]}>
        <boxGeometry args={[2.4, 0.028, 0.024]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.35} />
      </mesh>

      {/* Real 3D round neon glass tubes generated directly from logo-capit-neon.svg */}
      {tubes.map((tube, idx) => (
        <group key={idx}>
          <mesh geometry={tube.coreGeo}>
            <meshStandardMaterial
              color={tube.coreColor}
              emissive={tube.glowColor}
              emissiveIntensity={2.1}
              roughness={0.12}
              metalness={0.05}
              toneMapped={false}
            />
          </mesh>
          <mesh geometry={tube.haloGeo}>
            <meshBasicMaterial
              color={tube.glowColor}
              transparent
              opacity={0.22}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function NeonMarqueeBox({
  seriesId,
  theme,
  isLimited,
}: {
  seriesId: string;
  theme: CabinetTheme;
  isLimited?: boolean;
}) {
  const seriesCode =
    SERIES_LIST.find((s) => s.id === seriesId)?.code?.toLowerCase() ?? 'arc';

  // #1: Single InstancedMesh (1 draw call) for lightweight arcade chaser LED bulbs
  const chaserPositions = useMemo(() => {
    const pts: [number, number][] = [];
    const halfW = 1.88;
    const halfH = 0.48;
    // Top edge (left -> right)
    for (let i = 0; i <= 7; i += 1) pts.push([-halfW + (i * halfW * 2) / 7, halfH]);
    // Right edge (top-1 -> bottom+1)
    pts.push([halfW, 0]);
    // Bottom edge (right -> left)
    for (let i = 0; i <= 7; i += 1) pts.push([halfW - (i * halfW * 2) / 7, -halfH]);
    // Left edge (bottom+1 -> top-1)
    pts.push([-halfW, 0]);
    return pts;
  }, []);

  const chaserRef = useRef<THREE.InstancedMesh>(null);
  const chaserClockRef = useRef(0);
  const colorOn = useMemo(() => new THREE.Color(theme.trimA), [theme.trimA]);
  const colorAlt = useMemo(() => new THREE.Color(theme.trimB), [theme.trimB]);
  const colorDim = useMemo(() => new THREE.Color('#1e293b'), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const mesh = chaserRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    chaserPositions.forEach(([x, y], i) => {
      dummy.position.set(x, y, 0.056);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, i % 2 === 0 ? colorOn : colorDim);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [chaserPositions, colorDim, colorOn]);

  useFrame((_, delta) => {
    const mesh = chaserRef.current;
    if (!mesh) return;
    chaserClockRef.current += delta;
    // Throttle LED step to ~8 Hz for zero overhead on low-end phones
    const step = Math.floor(chaserClockRef.current * 8);
    const prevStep = Math.floor((chaserClockRef.current - delta) * 8);
    if (step === prevStep) return;

    const count = chaserPositions.length;
    for (let i = 0; i < count; i += 1) {
      const phase = (i + step) % 4;
      if (phase === 0) tmpColor.copy(colorOn);
      else if (phase === 2) tmpColor.copy(colorAlt);
      else tmpColor.copy(colorDim);
      mesh.setColorAt(i, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  const texture = useMemo(() => {
    const w = 1024;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const drawRoundRect = (x: number, y: number, rw: number, rh: number, r: number) => {
      if (!ctx) return;
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh - r);
      ctx.quadraticCurveTo(x + rw, y + rh, x + rw - r, y + rh);
      ctx.lineTo(x + r, y + rh);
      ctx.quadraticCurveTo(x, y + rh, x, y + rh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // #3: Zero-cost baked series-specific ornaments drawn directly into CanvasTexture
    const drawOrnaments = () => {
      if (!ctx) return;
      ctx.save();
      if (seriesId === 'christmas-2026') {
        // Crisp snowflakes & gold stars flanking the banner
        const drawSnowflake = (cx: number, cy: number, r: number, color: string) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          for (let a = 0; a < 6; a += 1) {
            const ang = (a * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
            ctx.stroke();
          }
        };
        ctx.shadowColor = '#e0f2fe';
        ctx.shadowBlur = 10;
        drawSnowflake(96, 128, 28, '#e0f2fe');
        drawSnowflake(w - 96, 128, 28, '#e0f2fe');
        drawSnowflake(150, 74, 12, '#fde047');
        drawSnowflake(w - 150, 182, 12, '#fde047');
      } else if (seriesId === 'archean-genesis') {
        // Ancient diamond rune crystals flanking the banner
        const drawCrystal = (cx: number, cy: number, rw: number, rh: number, color: string) => {
          ctx.strokeStyle = color;
          ctx.fillStyle = `${color}33`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy - rh);
          ctx.lineTo(cx + rw, cy);
          ctx.lineTo(cx, cy + rh);
          ctx.lineTo(cx - rw, cy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        };
        ctx.shadowColor = theme.trimA;
        ctx.shadowBlur = 12;
        drawCrystal(96, 128, 20, 32, '#fde047');
        drawCrystal(w - 96, 128, 20, 32, '#fde047');
        drawCrystal(142, 86, 10, 14, '#34d399');
        drawCrystal(w - 142, 170, 10, 14, '#34d399');
      } else {
        // Futuristic circuit chevrons for Neon Cyber / future series
        ctx.strokeStyle = theme.trimB;
        ctx.lineWidth = 4;
        ctx.shadowColor = theme.trimB;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(116, 92);
        ctx.lineTo(80, 128);
        ctx.lineTo(116, 164);
        ctx.moveTo(142, 102);
        ctx.lineTo(114, 128);
        ctx.lineTo(142, 154);
        ctx.moveTo(w - 116, 92);
        ctx.lineTo(w - 80, 128);
        ctx.lineTo(w - 116, 164);
        ctx.moveTo(w - 142, 102);
        ctx.lineTo(w - 114, 128);
        ctx.lineTo(w - 142, 154);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawBanner = (customLogo?: HTMLImageElement) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);

      // Deep glossy acrylic lightbox background dedicated to the active series/theme
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#090714');
      bg.addColorStop(0.5, theme.marqueeBg);
      bg.addColorStop(1, '#090714');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ambient themed glow
      const aura = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, 420);
      aura.addColorStop(0, `${theme.trimA}44`);
      aura.addColorStop(0.6, `${theme.trimB}22`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Double glowing neon border frame
      const borderGrad = ctx.createLinearGradient(0, 0, w, 0);
      borderGrad.addColorStop(0, theme.trimA);
      borderGrad.addColorStop(0.5, '#f9a8d4');
      borderGrad.addColorStop(1, theme.trimB);

      ctx.save();
      drawRoundRect(16, 16, w - 32, h - 32, 34);
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 10;
      ctx.shadowColor = theme.trimA;
      ctx.shadowBlur = 22;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      drawRoundRect(28, 28, w - 56, h - 56, 26);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      if (customLogo) {
        // #4: Custom series logo from public/assets/logo-series-{code}.svg (no duplicate canvas ornaments)
        const maxW = 920;
        const maxH = 216;
        const ratio = Math.min(
          maxW / Math.max(1, customLogo.width),
          maxH / Math.max(1, customLogo.height)
        );
        const dw = customLogo.width * ratio;
        const dh = customLogo.height * ratio;
        ctx.drawImage(customLogo, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        drawOrnaments();
        // Top mini tag badge
        ctx.save();
        ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.letterSpacing = '6px';
        ctx.fillStyle = isLimited ? '#fde047' : '#a5f3fc';
        ctx.shadowColor = isLimited ? '#f59e0b' : '#22d3ee';
        ctx.shadowBlur = 12;
        ctx.fillText(isLimited ? '★ LIMITED EVENT ★' : '• SERI KOLEKSI •', w / 2, 74);
        ctx.restore();

        // Big centered series/theme title
        ctx.save();
        ctx.font = '700 66px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.letterSpacing = '4px';
        const titleGrad = ctx.createLinearGradient(160, 0, 864, 0);
        titleGrad.addColorStop(0, '#ffffff');
        titleGrad.addColorStop(0.5, '#fef9c3');
        titleGrad.addColorStop(1, '#e0f2fe');
        ctx.shadowColor = theme.trimA;
        ctx.shadowBlur = 24;
        ctx.fillStyle = titleGrad;
        ctx.fillText(theme.subtitle, w / 2, 152);
        ctx.restore();
      }

      tex.needsUpdate = true;
    };

    drawBanner();

    // #4: Optional custom series graphic (silently stays on themed text if missing)
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => drawBanner(img);
    img.src = getAssetUrl(`/assets/logo-series-${seriesCode}.svg`);

    return tex;
  }, [isLimited, seriesCode, seriesId, theme.marqueeBg, theme.subtitle, theme.trimA, theme.trimB]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <group position={[0, 3.95, 1.8]}>
      {/* Dark lightbox metal housing */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[3.86, 1.02, 0.14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Glowing acrylic neon face (exact 4:1 match to 1024x256 CanvasTexture — zero distortion!) */}
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={[3.72, 0.93]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.85}
          roughness={0.18}
          metalness={0.05}
        />
      </mesh>
      {/* #1: 18 tiny arcade chaser LED bulbs in ONE single draw call */}
      <instancedMesh ref={chaserRef} args={[undefined, undefined, chaserPositions.length]}>
        <sphereGeometry args={[0.024, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

let cachedGlassTexture: THREE.CanvasTexture | null = null;

function getGlassReflectionTexture(): THREE.CanvasTexture {
  if (cachedGlassTexture) return cachedGlassTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size * 0.5, size * 0.5);
    ctx.rotate(-Math.PI / 5);

    const g1 = ctx.createLinearGradient(-46, 0, -14, 0);
    g1.addColorStop(0, 'rgba(255,255,255,0)');
    g1.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    g1.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(-46, -size, 32, size * 2);

    const g2 = ctx.createLinearGradient(16, 0, 28, 0);
    g2.addColorStop(0, 'rgba(255,255,255,0)');
    g2.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(16, -size, 12, size * 2);

    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGlassTexture = tex;
  return tex;
}

const CANOPY_LED_COUNT = 12;
const LED_DUMMY = new THREE.Object3D();
const LED_COLOR_WORK = new THREE.Color();

function ChasingCanopyLeds({ colorA, colorB }: { colorA: string; colorB: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const cA = useMemo(() => new THREE.Color(colorA), [colorA]);
  const cB = useMemo(() => new THREE.Color(colorB), [colorB]);
  const dim = useMemo(() => new THREE.Color('#1e293b'), []);

  useEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;
    for (let i = 0; i < CANOPY_LED_COUNT; i += 1) {
      const t = i / (CANOPY_LED_COUNT - 1);
      LED_DUMMY.position.set(-1.95 + t * 3.9, 3.59, 1.8);
      LED_DUMMY.scale.set(1, 1, 1);
      LED_DUMMY.updateMatrix();
      inst.setMatrixAt(i, LED_DUMMY.matrix);
      inst.setColorAt(i, cA);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }, [cA]);

  useFrame((state) => {
    const inst = meshRef.current;
    if (!inst) return;
    const phase = state.clock.elapsedTime * 5.2;
    for (let i = 0; i < CANOPY_LED_COUNT; i += 1) {
      const wave = 0.5 + 0.5 * Math.sin(phase - i * 0.72);
      const base = i % 2 === 0 ? cA : cB;
      LED_COLOR_WORK.copy(dim).lerp(base, 0.25 + wave * 0.75);
      inst.setColorAt(i, LED_COLOR_WORK);
    }
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, CANOPY_LED_COUNT]}>
      <sphereGeometry args={[0.042, 8, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

interface CabinetProps {
  seriesId: string;
  inputVectorRef: React.MutableRefObject<{ x: number; z: number }>;
  isDropping: boolean;
  onCapsuleEnteredChute: (uid: string) => void;
}

function FossilSpiral({
  position,
  color = '#d97706',
  scale = 1,
}: {
  position: [number, number, number];
  color?: string;
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh>
        <torusGeometry args={[0.26, 0.045, 12, 32]} />
        <meshStandardMaterial color={color} metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[0.02, 0.01, 0.01]}>
        <torusGeometry args={[0.14, 0.035, 12, 24]} />
        <meshStandardMaterial color="#fde68a" metalness={0.65} roughness={0.3} />
      </mesh>
      <mesh position={[0.01, 0, 0.02]}>
        <sphereGeometry args={[0.06, 14, 14]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={0.6}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

function CrystalSpike({
  position,
  rotation = [0, 0, 0],
  height = 0.7,
  radius = 0.16,
  color = '#f59e0b',
  emissive = '#d97706',
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  height?: number;
  radius?: number;
  color?: string;
  emissive?: string;
}) {
  return (
    <mesh castShadow position={position} rotation={rotation}>
      <coneGeometry args={[radius, height, 6]} />
      <meshStandardMaterial
        color={color}
        emissive={emissive}
        emissiveIntensity={0.35}
        metalness={0.25}
        roughness={0.2}
      />
    </mesh>
  );
}

export const Cabinet = memo(function Cabinet({
  seriesId,
  inputVectorRef,
  isDropping,
  onCapsuleEnteredChute,
}: CabinetProps) {
  const isArcheanTheme = seriesId === 'archean-genesis';
  const isChristmasTheme = seriesId === 'christmas-2026';
  const hasCabinetTextures = isArcheanTheme || isChristmasTheme;

  const theme = isArcheanTheme
    ? {
        body: '#292524', // dark volcanic stone
        deck: '#44403c', // weathered basalt
        pillar: '#57534e', // carved granite pillar
        floor: '#3f6212', // deep mossy prehistoric grass
        backWall: '#1e293b', // misty twilight slate
        chuteWall: '#b45309', // aged bronze
        marqueeBg: '#1c1917', // obsidian stone marquee
        marqueeText: '#fde68a', // warm amber gold
        trimA: '#d97706', // amber gold trim
        trimB: '#38bdf8', // ancient cyan crystal trim
        subtitle: 'ARCHEAN GENESIS',
        lightColor: '#fbbf24',
      }
    : isChristmasTheme
      ? {
          body: '#7f1d1d', // festive deep burgundy wood
          deck: '#92400e', // warm antique gold-wood
          pillar: '#f5f0e6', // cream carved candy-shop pillar
          floor: '#e2e8f0', // sparkling snow floor
          backWall: '#172554', // winter twilight blue
          chuteWall: '#14532d', // deep evergreen pine
          marqueeBg: '#14532d', // festive emerald marquee
          marqueeText: '#fef08a', // warm holiday gold
          trimA: '#fbbf24', // golden ribbon trim
          trimB: '#ef4444', // holly crimson trim
          subtitle: 'CHRISTMAS 2026',
          lightColor: '#fde68a',
        }
      : {
          body: '#110d26',
          deck: '#231c47',
          pillar: '#181238',
          floor: '#1a1442',
          backWall: '#110c28',
          chuteWall: '#ec4899',
          marqueeBg: '#3b0764',
          marqueeText: '#fef08a',
          trimA: '#22d3ee',
          trimB: '#ec4899',
          subtitle: 'NEON CYBER',
          lightColor: '#fde68a',
        };

  const flapImpulseRef = useRef(0);

  const handleChuteEnter = (payload: IntersectionEnterPayload) => {
    const userData = payload.other.rigidBody?.userData as { capsuleUid?: string } | undefined;
    if (userData?.capsuleUid) {
      flapImpulseRef.current = 1.0;
      onCapsuleEnteredChute(userData.capsuleUid);
    }
  };

  return (
    <group>
      {/* ==================== PHYSICS COLLIDERS ==================== */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2.0, 0.1, 1.075]} position={[0, -0.1, -0.525]} />
        <CuboidCollider args={[1.425, 0.1, 0.525]} position={[0.575, -0.1, 1.075]} />

        <CuboidCollider args={[0.04, 0.28, 0.55]} position={[-0.85, 0.28, 1.075]} />
        <CuboidCollider args={[0.58, 0.28, 0.04]} position={[-1.42, 0.28, 0.55]} />

        <CuboidCollider args={[0.1, 2.0, 1.7]} position={[-2.08, 1.8, 0]} />
        <CuboidCollider args={[0.1, 2.0, 1.7]} position={[2.08, 1.8, 0]} />
        <CuboidCollider args={[2.1, 2.0, 0.1]} position={[0, 1.8, -1.68]} />
        <CuboidCollider args={[2.1, 2.0, 0.1]} position={[0, 1.8, 1.68]} />

        <CuboidCollider args={[0.1, 0.6, 0.6]} position={[-2.05, -0.5, 1.08]} />
        <CuboidCollider args={[0.6, 0.6, 0.1]} position={[-1.42, -0.5, 1.65]} />
      </RigidBody>

      {/* Prize Chute Sensor */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          args={[0.52, 0.25, 0.48]}
          position={[-1.42, -0.45, 1.08]}
          sensor
          onIntersectionEnter={handleChuteEnter}
        />
      </RigidBody>

      {/* ==================== VISUAL CABINET ==================== */}
      {hasCabinetTextures ? (
        <Suspense
          fallback={
            <CabinetVisuals
              seriesId={seriesId}
              theme={theme}
              isArcheanTheme={isArcheanTheme}
              isChristmasTheme={isChristmasTheme}
              inputVectorRef={inputVectorRef}
              flapImpulseRef={flapImpulseRef}
              isDropping={isDropping}
            />
          }
        >
          <SeriesTextureProvider seriesId={seriesId}>
            {(textures) => (
              <CabinetVisuals
                seriesId={seriesId}
                theme={theme}
                isArcheanTheme={isArcheanTheme}
                isChristmasTheme={isChristmasTheme}
                inputVectorRef={inputVectorRef}
                flapImpulseRef={flapImpulseRef}
                isDropping={isDropping}
                textures={textures}
              />
            )}
          </SeriesTextureProvider>
        </Suspense>
      ) : (
        <CabinetVisuals
          seriesId={seriesId}
          theme={theme}
          isArcheanTheme={isArcheanTheme}
          isChristmasTheme={isChristmasTheme}
          inputVectorRef={inputVectorRef}
          flapImpulseRef={flapImpulseRef}
          isDropping={isDropping}
        />
      )}
    </group>
  );
});

interface CabinetTheme {
  body: string;
  deck: string;
  pillar: string;
  floor: string;
  backWall: string;
  chuteWall: string;
  marqueeBg: string;
  marqueeText: string;
  trimA: string;
  trimB: string;
  subtitle: string;
  lightColor: string;
}

function CabinetVisuals({
  seriesId,
  theme,
  isArcheanTheme,
  isChristmasTheme,
  inputVectorRef,
  flapImpulseRef,
  isDropping,
  textures,
}: {
  seriesId: string;
  theme: CabinetTheme;
  isArcheanTheme: boolean;
  isChristmasTheme: boolean;
  inputVectorRef: React.MutableRefObject<{ x: number; z: number }>;
  flapImpulseRef: React.MutableRefObject<number>;
  isDropping: boolean;
  textures?: CabinetTextures;
}) {
  const joystickRef = useRef<THREE.Group>(null);
  const dropBtnMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const prizeFlapRef = useRef<THREE.Group>(null);
  const flapAngleRef = useRef(0);
  const flapVelRef = useRef(0);
  const glassTex = useMemo(() => getGlassReflectionTexture(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const stick = joystickRef.current;
    if (stick) {
      const input = inputVectorRef.current;
      const blend = Math.min(1, dt * 18);
      stick.rotation.x = THREE.MathUtils.lerp(stick.rotation.x, input.z * 0.28, blend);
      stick.rotation.z = THREE.MathUtils.lerp(stick.rotation.z, -input.x * 0.28, blend);
    }

    if (dropBtnMatRef.current) {
      dropBtnMatRef.current.emissiveIntensity = isDropping
        ? 1.35
        : 0.45 + Math.sin(state.clock.elapsedTime * 3.4) * 0.25;
    }

    if (prizeFlapRef.current) {
      if (flapImpulseRef.current > 0) {
        flapVelRef.current -= 4.8 * flapImpulseRef.current;
        flapImpulseRef.current = 0;
      }
      flapVelRef.current += (-flapAngleRef.current * 24 - flapVelRef.current * 4.2) * dt;
      flapAngleRef.current = THREE.MathUtils.clamp(flapAngleRef.current + flapVelRef.current * dt, -0.75, 0.22);
      prizeFlapRef.current.rotation.x = flapAngleRef.current;
    }
  });

  return (
    <group>
      {/* Playfield Floor */}
      <mesh receiveShadow position={[0, -0.05, -0.525]}>
        <boxGeometry args={[4.0, 0.1, 2.15]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.floor}
          map={textures?.floor}
          roughness={0.82}
        />
      </mesh>
      <mesh receiveShadow position={[0.575, -0.05, 1.075]}>
        <boxGeometry args={[2.85, 0.1, 1.05]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.floor}
          map={textures?.floor}
          roughness={0.82}
        />
      </mesh>

      {/* Chute Dividers */}
      <mesh castShadow receiveShadow position={[-0.85, 0.28, 1.075]}>
        <boxGeometry args={[0.08, 0.56, 1.08]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.chuteWall}
          map={textures?.deck}
          metalness={textures ? 0.35 : 0}
          roughness={0.35}
        />
      </mesh>
      <mesh castShadow receiveShadow position={[-1.42, 0.28, 0.55]}>
        <boxGeometry args={[1.18, 0.56, 0.08]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.chuteWall}
          map={textures?.deck}
          metalness={textures ? 0.35 : 0}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[-1.42, -0.45, 1.08]}>
        <boxGeometry args={[1.1, 0.85, 1.0]} />
        <meshStandardMaterial color="#1e1b2e" roughness={0.9} />
      </mesh>
      <Text
        position={[-1.42, 0.65, 0.59]}
        fontSize={0.115}
        color="#fef08a"
        outlineWidth={0.012}
        outlineColor="#090714"
        anchorX="center"
        anchorY="bottom"
      >
        DROP ZONE
      </Text>

      {/* Lower Cabinet Base */}
      <mesh castShadow receiveShadow position={[0, -1.15, 0]}>
        <boxGeometry args={[4.3, 2.1, 3.5]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.body}
          map={textures?.stoneBody}
          roughness={0.62}
        />
      </mesh>

      {/* Front Decorative Panel Overlay */}
      {textures?.frontPanel && (
        <mesh receiveShadow position={[0, -1.15, 1.755]}>
          <planeGeometry args={[4.26, 2.02]} />
          <meshStandardMaterial map={textures.frontPanel} roughness={0.55} />
        </mesh>
      )}

      {/* Trim Strips */}
      <mesh position={[0, -0.11, 1.76]}>
        <boxGeometry args={[4.34, 0.1, 0.06]} />
        <meshStandardMaterial color={theme.trimA} roughness={0.3} metalness={0.55} />
      </mesh>
      <mesh position={[0, -2.14, 1.76]}>
        <boxGeometry args={[4.34, 0.1, 0.06]} />
        <meshStandardMaterial color={theme.trimB} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Front Control Console Deck */}
      <mesh castShadow receiveShadow position={[0.35, -0.35, 1.98]} rotation={[0.25, 0, 0]}>
        <boxGeometry args={[3.4, 0.32, 0.68]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.deck}
          map={textures?.deck}
          metalness={textures ? 0.4 : 0}
          roughness={0.38}
        />
      </mesh>

      {/* 3D Animated Joystick */}
      <group ref={joystickRef} position={[-0.45, -0.15, 2.02]}>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.04, 16]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.03, 0.035, 0.24, 12]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <sphereGeometry args={[0.095, 18, 18]} />
          <meshStandardMaterial color="#facc15" roughness={0.2} />
        </mesh>
      </group>

      {/* 3D Arcade Drop Button */}
      <group position={[0.55, -0.16, 2.02]}>
        <mesh>
          <cylinderGeometry args={[0.17, 0.19, 0.06, 24]} />
          <meshStandardMaterial color="#334155" roughness={0.35} />
        </mesh>
        <mesh position={[0, isDropping ? 0.01 : 0.055, 0]}>
          <cylinderGeometry args={[0.13, 0.14, 0.08, 24]} />
          <meshStandardMaterial
            ref={dropBtnMatRef}
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={isDropping ? 1.35 : 0.45}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Coin Slot Plate */}
      <group position={[1.45, -0.95, 1.77]}>
        <mesh>
          <boxGeometry args={[0.42, 0.56, 0.04]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.08, 0.025]}>
          <boxGeometry args={[0.06, 0.18, 0.02]} />
          <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.7} />
        </mesh>
        <Text position={[0, -0.14, 0.03]} fontSize={0.075} color="#fde047" anchorX="center">
          CCOIN
        </Text>
      </group>

      {/* Prize Retrieval Flap (hinged at top edge so it swings on prize drop) */}
      <group position={[-1.42, -0.825, 1.76]}>
        <group ref={prizeFlapRef}>
          <mesh position={[0, -0.425, 0]}>
            <boxGeometry args={[1.0, 0.85, 0.06]} />
            <meshStandardMaterial color="#334155" roughness={0.4} />
          </mesh>
          <Text position={[0, -0.425, 0.04]} fontSize={0.13} color="#fef08a" anchorX="center">
            PRIZE
          </Text>
        </group>
      </group>

      {/* Archean Fossil Spiral Emblem */}
      {isArcheanTheme && (
        <FossilSpiral position={[0.28, -1.22, 1.78]} color="#d97706" scale={1.3} />
      )}

      {/* 4 Corner Pillars */}
      {[
        [-2.05, 1.8, -1.65],
        [2.05, 1.8, -1.65],
        [-2.05, 1.8, 1.65],
        [2.05, 1.8, 1.65],
      ].map(([px, py, pz], idx) => (
        <mesh key={idx} castShadow position={[px, py, pz]}>
          <boxGeometry args={[0.19, 3.7, 0.19]} />
          <meshStandardMaterial
            color={textures ? '#ffffff' : theme.pillar}
            map={textures?.pillar}
            roughness={0.5}
          />
        </mesh>
      ))}

      {/* Back Wall */}
      <mesh receiveShadow position={[0, 1.8, -1.66]}>
        <boxGeometry args={[4.14, 3.62, 0.08]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.backWall}
          map={textures?.backWall}
          roughness={0.75}
        />
      </mesh>

      {/* Interior Light Bars (non-Archean neon themes only) */}
      {!isArcheanTheme && (
        <>
          <mesh position={[-1.92, 1.8, -1.55]}>
            <boxGeometry args={[0.055, 3.35, 0.055]} />
            <meshStandardMaterial color="#fffbeb" emissive={theme.lightColor} emissiveIntensity={1.25} />
          </mesh>
          <mesh position={[1.92, 1.8, -1.55]}>
            <boxGeometry args={[0.055, 3.35, 0.055]} />
            <meshStandardMaterial color="#fffbeb" emissive={theme.lightColor} emissiveIntensity={1.25} />
          </mesh>
        </>
      )}

      {/* Top Canopy & Archean Crystal Crown */}
      <mesh castShadow position={[0, 3.85, 0]}>
        <boxGeometry args={[4.38, 0.58, 3.58]} />
        <meshStandardMaterial
          color={textures ? '#ffffff' : theme.body}
          map={textures?.stoneBody}
          roughness={0.6}
        />
      </mesh>

      {isArcheanTheme && (
        <group>
          {/* Left Amber Relic Crystal Cluster */}
          <CrystalSpike
            position={[-1.45, 4.45, 1.25]}
            rotation={[0, 0, 0.3]}
            height={0.78}
            radius={0.19}
            color="#f59e0b"
            emissive="#b45309"
          />
          <CrystalSpike
            position={[-1.18, 4.3, 1.32]}
            rotation={[0.1, 0, -0.18]}
            height={0.46}
            radius={0.12}
            color="#38bdf8"
            emissive="#0284c7"
          />
          {/* Right Amber Relic Crystal Cluster */}
          <CrystalSpike
            position={[1.45, 4.45, 1.25]}
            rotation={[0, 0, -0.3]}
            height={0.78}
            radius={0.19}
            color="#f59e0b"
            emissive="#b45309"
          />
          <CrystalSpike
            position={[1.18, 4.3, 1.32]}
            rotation={[0.1, 0, 0.18]}
            height={0.46}
            radius={0.12}
            color="#38bdf8"
            emissive="#0284c7"
          />
          {/* Center Ancient Cyan Crystal */}
          <CrystalSpike
            position={[0, 4.42, 1.35]}
            height={0.62}
            radius={0.16}
            color="#67e8f9"
            emissive="#0891b2"
          />
        </group>
      )}

      {/* Glowing 3D Neon Box Marquee (All Series) */}
      <NeonCapitSign3D />
      <NeonMarqueeBox seriesId={seriesId} theme={theme} isLimited={isChristmasTheme} />
      <ChasingCanopyLeds colorA={theme.trimA} colorB={theme.trimB} />

      {/* Gentle Falling Snow inside Cabinet (Christmas 2026) */}
      {isChristmasTheme && <FallingSnow />}

      {/* Transparent Glass Panels (lightweight meshBasicMaterial + diagonal sheen) */}
      <mesh position={[0, 1.8, 1.65]}>
        <planeGeometry args={[3.92, 3.5]} />
        <meshBasicMaterial
          map={glassTex}
          color="#e0f2fe"
          transparent
          opacity={0.42}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-2.04, 1.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.15, 3.5]} />
        <meshBasicMaterial
          map={glassTex}
          color="#e0f2fe"
          transparent
          opacity={0.34}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[2.04, 1.8, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.15, 3.5]} />
        <meshBasicMaterial
          map={glassTex}
          color="#e0f2fe"
          transparent
          opacity={0.34}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
