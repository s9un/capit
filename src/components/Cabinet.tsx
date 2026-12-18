import { Suspense, useMemo } from 'react';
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

function ArcheanTextureProvider({
  children,
}: {
  children: (textures: CabinetTextures) => React.ReactNode;
}) {
  const [backWall, floor, stoneBody, pillar, frontPanel, deck] = useTexture([
    getAssetUrl('/cabinets/archean-genesis/back-wall.jpg'),
    getAssetUrl('/cabinets/archean-genesis/floor-moss.jpg'),
    getAssetUrl('/cabinets/archean-genesis/stone-body.jpg'),
    getAssetUrl('/cabinets/archean-genesis/pillar-stone.jpg'),
    getAssetUrl('/cabinets/archean-genesis/front-panel.jpg'),
    getAssetUrl('/cabinets/archean-genesis/bronze-deck.jpg'),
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
      {isArcheanTheme ? (
        <Suspense
          fallback={
            <CabinetVisuals
              theme={theme}
              isArcheanTheme={isArcheanTheme}
              inputVector={inputVector}
              isDropping={isDropping}
            />
          }
        >
          <ArcheanTextureProvider>
            {(textures) => (
              <CabinetVisuals
                theme={theme}
                isArcheanTheme={isArcheanTheme}
                inputVector={inputVector}
                isDropping={isDropping}
                textures={textures}
              />
            )}
          </ArcheanTextureProvider>
        </Suspense>
      ) : (
        <CabinetVisuals
          theme={theme}
          isArcheanTheme={isArcheanTheme}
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
  inputVector,
  isDropping,
  textures,
}: {
  theme: CabinetTheme;
  isArcheanTheme: boolean;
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

      {/* Marquee Sign */}
      <mesh position={[0, 3.86, 1.8]}>
        <boxGeometry args={[3.75, 0.44, 0.06]} />
        <meshStandardMaterial color={theme.marqueeBg} roughness={0.3} />
      </mesh>
      <Text
        position={[0, 3.92, 1.85]}
        fontSize={0.24}
        color={theme.marqueeText}
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.1}
      >
        CAPIT
      </Text>
      <Text
        position={[0, 3.72, 1.85]}
        fontSize={0.095}
        color="#fef08a"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.08}
      >
        {theme.subtitle}
      </Text>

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
