import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text, useTexture } from '@react-three/drei';
import { CuboidCollider, RigidBody, type IntersectionEnterPayload } from '@react-three/rapier';
import * as THREE from 'three';
import { getAssetUrl } from '../data/collectibles';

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

function NeonMarqueeBox({ theme }: { theme: CabinetTheme }) {
  const texture = useMemo(() => {
    const w = 1024;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Deep glossy acrylic neon box background
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#090714');
      bg.addColorStop(0.5, theme.marqueeBg);
      bg.addColorStop(1, '#090714');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle inner ambient glow behind logo
      const aura = ctx.createRadialGradient(w / 2, h * 0.44, 20, w / 2, h * 0.44, 340);
      aura.addColorStop(0, `${theme.trimA}44`);
      aura.addColorStop(0.55, `${theme.trimB}22`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, w, h);

      // Double glowing neon border frame
      const drawRoundRect = (x: number, y: number, rw: number, rh: number, r: number) => {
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

      // Exact Mini CAPIT Claw Icon on left of wordmark
      const drawLogoIcon = (ox: number, oy: number, s: number) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(s, s);
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;

        // Cable & hub
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(30, 4, 4, 10);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(24, 13, 16, 6);

        // Left & right neon cyan prongs
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 4.8;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(25, 18);
        ctx.lineTo(14, 31);
        ctx.lineTo(20, 43);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(39, 18);
        ctx.lineTo(50, 31);
        ctx.lineTo(44, 43);
        ctx.stroke();

        // Pink-white capsule
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(32, 44, 11, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(32, 44, 11, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(20.5, 42.5, 23, 3);
        ctx.restore();
      };

      drawLogoIcon(248, 42, 2.0);

      // Neon gradient "CAPIT" logo wordmark (exact brand pastel gradient)
      ctx.save();
      ctx.font = '700 112px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const textGrad = ctx.createLinearGradient(392, 0, 790, 0);
      textGrad.addColorStop(0, '#fef08a');
      textGrad.addColorStop(0.5, '#f9a8d4');
      textGrad.addColorStop(1, '#67e8f9');
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 24;
      ctx.fillStyle = textGrad;
      ctx.fillText('CAPIT', 392, 108);
      ctx.restore();

      // Subtle dark-outline series pill subtitle underneath
      ctx.save();
      ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.letterSpacing = '7px';
      ctx.shadowColor = theme.trimA;
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fef9c3';
      ctx.fillText(theme.subtitle, 586, 184);
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [theme.marqueeBg, theme.subtitle, theme.trimA, theme.trimB]);

  return (
    <group position={[0, 3.86, 1.8]}>
      {/* Dark lightbox metal housing */}
      <mesh position={[0, 0, -0.02]}>
        <boxGeometry args={[3.86, 0.72, 0.14]} />
        <meshStandardMaterial color="#0f172a" metalness={0.75} roughness={0.3} />
      </mesh>
      {/* Glowing acrylic neon face */}
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={[3.72, 0.62]} />
        <meshStandardMaterial
          map={texture}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.85}
          roughness={0.18}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

interface CabinetProps {
  seriesId: string;
  inputVector: { x: number; z: number };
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

export function Cabinet({
  seriesId,
  inputVector,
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

  const handleChuteEnter = (payload: IntersectionEnterPayload) => {
    const userData = payload.other.rigidBody?.userData as { capsuleUid?: string } | undefined;
    if (userData?.capsuleUid) {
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
              theme={theme}
              isArcheanTheme={isArcheanTheme}
              isChristmasTheme={isChristmasTheme}
              inputVector={inputVector}
              isDropping={isDropping}
            />
          }
        >
          <SeriesTextureProvider seriesId={seriesId}>
            {(textures) => (
              <CabinetVisuals
                theme={theme}
                isArcheanTheme={isArcheanTheme}
                isChristmasTheme={isChristmasTheme}
                inputVector={inputVector}
                isDropping={isDropping}
                textures={textures}
              />
            )}
          </SeriesTextureProvider>
        </Suspense>
      ) : (
        <CabinetVisuals
          theme={theme}
          isArcheanTheme={isArcheanTheme}
          isChristmasTheme={isChristmasTheme}
          inputVector={inputVector}
          isDropping={isDropping}
        />
      )}
    </group>
  );
}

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
  theme,
  isArcheanTheme,
  isChristmasTheme,
  inputVector,
  isDropping,
  textures,
}: {
  theme: CabinetTheme;
  isArcheanTheme: boolean;
  isChristmasTheme: boolean;
  inputVector: { x: number; z: number };
  isDropping: boolean;
  textures?: CabinetTextures;
}) {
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
        position={[-1.42, 0.61, 0.55]}
        fontSize={0.14}
        color="#ffffff"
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
      <group
        position={[-0.45, -0.15, 2.02]}
        rotation={[inputVector.z * 0.28, 0, -inputVector.x * 0.28]}
      >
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
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={isDropping ? 1.2 : 0.4}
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

      {/* Prize Retrieval Flap */}
      <group position={[-1.42, -1.25, 1.76]}>
        <mesh>
          <boxGeometry args={[1.0, 0.85, 0.06]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        <Text position={[0, 0, 0.04]} fontSize={0.13} color="#fef08a" anchorX="center">
          PRIZE
        </Text>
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
      <NeonMarqueeBox theme={theme} />

      {/* Gentle Falling Snow inside Cabinet (Christmas 2026) */}
      {isChristmasTheme && <FallingSnow />}

      {/* Transparent Glass Panels */}
      <mesh position={[0, 1.8, 1.65]}>
        <planeGeometry args={[3.92, 3.5]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.12}
          roughness={0.05}
          metalness={0.05}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-2.04, 1.8, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.15, 3.5]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.1}
          roughness={0.05}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[2.04, 1.8, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.15, 3.5]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transparent
          opacity={0.1}
          roughness={0.05}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
