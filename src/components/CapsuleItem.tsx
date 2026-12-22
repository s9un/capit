import { useEffect, useRef } from 'react';
import { Sparkles } from '@react-three/drei';
import { BallCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { CapsuleEntity } from '../data/collectibles';

interface CapsuleItemProps {
  capsule: CapsuleEntity;
  registerBody: (uid: string, body: RapierRigidBody | null) => void;
}

// Shared singleton geometries so all 14..27 capsules reuse one GPU vertex buffer
const SHARED_EGG_GEO = new THREE.SphereGeometry(0.225, 16, 12);
const SHARED_ORNAMENT_GEO = new THREE.SphereGeometry(0.228, 16, 12);

// Cached lightweight procedural egg textures: same ivory base, varied speckle pattern color
const IVORY_EGG_BASE = '#f5efe2';
const eggTextureCache = new Map<string, THREE.CanvasTexture>();

function getEggPatternTexture(spotColor: string, isGolden: boolean): THREE.CanvasTexture {
  const key = `${spotColor}:${isGolden ? 'g' : 'n'}`;
  const cached = eggTextureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Golden eggs use rich metallic gold base; normal eggs use uniform ivory base
    ctx.fillStyle = isGolden ? '#fbbf24' : IVORY_EGG_BASE;
    ctx.fillRect(0, 0, size, size);

    // Deterministic organic dino-egg spots/speckles using spotColor
    let seed = 0;
    for (let i = 0; i < spotColor.length; i++) seed = seed * 31 + spotColor.charCodeAt(i);
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const count = isGolden ? 48 : 56;
    for (let i = 0; i < count; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 4 + rand() * 14;
      const alpha = isGolden ? 0.55 + rand() * 0.35 : 0.45 + rand() * 0.4;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = isGolden ? '#fef08a' : spotColor;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * (0.65 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  eggTextureCache.set(key, tex);
  return tex;
}

export function CapsuleItem({ capsule, registerBody }: CapsuleItemProps) {
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const isGolden = Boolean(capsule.isGolden);
  const isArcheanEgg = capsule.seriesId === 'archean-genesis';
  const isChristmasOrnament = capsule.seriesId === 'christmas-2026';

  useEffect(() => {
    registerBody(capsule.uid, bodyRef.current);
    return () => {
      registerBody(capsule.uid, null);
    };
  }, [capsule.uid, registerBody]);

  return (
    <RigidBody
      ref={bodyRef}
      position={capsule.position}
      colliders={false}
      restitution={0.32}
      friction={0.65}
      linearDamping={0.35}
      angularDamping={0.45}
      userData={{ capsuleUid: capsule.uid }}
    >
      <BallCollider args={[0.24]} />

      {isArcheanEgg ? (
        /* Archean Genesis: 3D Prehistoric Dinosaur / Amber Fossil Egg */
        <group scale={[0.92, 1.15, 0.92]}>
          <mesh castShadow receiveShadow geometry={SHARED_EGG_GEO}>
            <meshStandardMaterial
              color="#ffffff"
              map={getEggPatternTexture(capsule.shellColor, isGolden)}
              roughness={isGolden ? 0.18 : 0.62}
              metalness={isGolden ? 0.78 : 0.06}
              emissive={isGolden ? '#f59e0b' : '#000000'}
              emissiveIntensity={isGolden ? 0.42 : 0}
            />
          </mesh>

          {/* Sparkling golden dust orbiting the golden egg (moves with the egg when grabbed!) */}
          {isGolden && (
            <Sparkles
              count={14}
              scale={[0.68, 0.72, 0.68]}
              size={2.6}
              speed={0.55}
              color="#fef08a"
              opacity={0.9}
              noise={0.4}
            />
          )}
        </group>
      ) : isChristmasOrnament ? (
        /* Christmas 2026: Glossy Festive Christmas Ornament Bauble */
        <group>
          <mesh castShadow receiveShadow geometry={SHARED_ORNAMENT_GEO}>
            <meshStandardMaterial
              color={isGolden ? '#fbbf24' : capsule.shellColor}
              roughness={isGolden ? 0.14 : 0.18}
              metalness={isGolden ? 0.85 : 0.62}
              emissive={isGolden ? '#f59e0b' : capsule.shellColor}
              emissiveIntensity={isGolden ? 0.38 : 0.12}
            />
          </mesh>

          {/* Gold crown cap */}
          <mesh position={[0, 0.22, 0]}>
            <cylinderGeometry args={[0.055, 0.068, 0.055, 12]} />
            <meshStandardMaterial color="#fde047" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* Hanging loop ring */}
          <mesh position={[0, 0.27, 0]}>
            <torusGeometry args={[0.032, 0.008, 8, 16]} />
            <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Sparkling golden dust orbiting the golden ornament */}
          {isGolden && (
            <Sparkles
              count={14}
              scale={[0.68, 0.72, 0.68]}
              size={2.6}
              speed={0.55}
              color="#fef08a"
              opacity={0.9}
              noise={0.4}
            />
          )}
        </group>
      ) : (
        /* Default / Neon Cyber: Classic Gacha Sphere */
        <group>
          <mesh castShadow receiveShadow position={[0, 0.01, 0]}>
            <sphereGeometry args={[0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color={capsule.shellColor}
              roughness={isGolden ? 0.18 : 0.28}
              metalness={isGolden ? 0.55 : 0.15}
              emissive={isGolden ? capsule.shellColor : '#000000'}
              emissiveIntensity={isGolden ? 0.35 : 0}
            />
          </mesh>

          <mesh castShadow receiveShadow position={[0, -0.01, 0]} rotation={[Math.PI, 0, 0]}>
            <sphereGeometry args={[0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial
              color="#f1f5f9"
              roughness={0.3}
              metalness={0.05}
              transparent
              opacity={0.92}
            />
          </mesh>

          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.234, 0.016, 8, 20]} />
            <meshStandardMaterial
              color={capsule.accentColor}
              roughness={0.25}
              metalness={0.5}
              emissive={isGolden ? '#fde047' : '#000000'}
              emissiveIntensity={isGolden ? 0.5 : 0}
            />
          </mesh>

          <mesh>
            <octahedronGeometry args={[0.1, 0]} />
            <meshStandardMaterial
              color={capsule.shellColor}
              emissive={capsule.shellColor}
              emissiveIntensity={0.4}
              roughness={0.3}
            />
          </mesh>
        </group>
      )}
    </RigidBody>
  );
}
