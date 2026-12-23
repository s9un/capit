import { memo, useEffect, useRef } from 'react';
import { Sparkles } from '@react-three/drei';
import { BallCollider, CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { CapsuleEntity } from '../data/collectibles';
import { getArcheanEggSize, getChristmasVariant } from '../utils/capsuleVariant';

interface CapsuleItemProps {
  capsule: CapsuleEntity;
  registerBody: (uid: string, body: RapierRigidBody | null) => void;
}

// Shared singleton low-poly geometries so all 14..27 items reuse single GPU vertex buffers
const SHARED_EGG_GEO = new THREE.SphereGeometry(0.225, 16, 12);
const SHARED_ORNAMENT_GEO = new THREE.SphereGeometry(0.228, 16, 12);
const SHARED_ORNAMENT_CAP_GEO = new THREE.CylinderGeometry(0.055, 0.068, 0.055, 10);
const SHARED_ORNAMENT_RING_GEO = new THREE.TorusGeometry(0.032, 0.008, 6, 12);

const SHARED_GIFT_BOX_GEO = new THREE.BoxGeometry(0.36, 0.34, 0.36);
const SHARED_RIBBON_X_GEO = new THREE.BoxGeometry(0.375, 0.355, 0.065);
const SHARED_RIBBON_Z_GEO = new THREE.BoxGeometry(0.065, 0.355, 0.375);
const SHARED_BOW_LOOP_GEO = new THREE.TorusGeometry(0.052, 0.016, 6, 12);

// Default / Neon Cyber gacha capsule singletons
const SHARED_GACHA_HALF_GEO = new THREE.SphereGeometry(0.235, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const SHARED_GACHA_RING_GEO = new THREE.TorusGeometry(0.234, 0.016, 8, 20);
const SHARED_GACHA_CORE_GEO = new THREE.OctahedronGeometry(0.1, 0);

// Crisp low-poly 5-point star singleton for Christmas 2026
const SHARED_STAR_GEO = (() => {
  const shape = new THREE.Shape();
  const outerR = 0.24;
  const innerR = 0.11;
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
})();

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

export const CapsuleItem = memo(function CapsuleItem({ capsule, registerBody }: CapsuleItemProps) {
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const isGolden = Boolean(capsule.isGolden);
  const isArcheanEgg = capsule.seriesId === 'archean-genesis';
  const isChristmas = capsule.seriesId === 'christmas-2026';
  const xmasVariant = isChristmas ? getChristmasVariant(capsule.uid) : 0;
  const eggSize = isArcheanEgg ? getArcheanEggSize(capsule.uid) : null;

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
      {isChristmas && xmasVariant === 1 ? (
        <CuboidCollider args={[0.185, 0.175, 0.185]} />
      ) : (
        <BallCollider args={[eggSize ? eggSize.colliderRadius : 0.24]} />
      )}

      {isArcheanEgg ? (
        /* Archean Genesis: 3D Prehistoric Dinosaur / Amber Fossil Egg (small / medium / large) */
        <group
          scale={[
            0.92 * (eggSize?.scale ?? 1),
            1.15 * (eggSize?.scale ?? 1),
            0.92 * (eggSize?.scale ?? 1),
          ]}
        >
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
      ) : isChristmas && xmasVariant === 1 ? (
        /* Christmas 2026: Festive Wrapped Gift Box with Gold Ribbon & Bow */
        <group>
          <mesh castShadow receiveShadow geometry={SHARED_GIFT_BOX_GEO}>
            <meshStandardMaterial
              color={isGolden ? '#fbbf24' : capsule.shellColor}
              roughness={isGolden ? 0.16 : 0.32}
              metalness={isGolden ? 0.8 : 0.25}
              emissive={isGolden ? '#f59e0b' : capsule.shellColor}
              emissiveIntensity={isGolden ? 0.35 : 0.08}
            />
          </mesh>
          <mesh geometry={SHARED_RIBBON_X_GEO}>
            <meshStandardMaterial
              color={isGolden ? '#fef08a' : '#fde047'}
              metalness={0.75}
              roughness={0.22}
              emissive="#eab308"
              emissiveIntensity={0.22}
            />
          </mesh>
          <mesh geometry={SHARED_RIBBON_Z_GEO}>
            <meshStandardMaterial
              color={isGolden ? '#fef08a' : '#fde047'}
              metalness={0.75}
              roughness={0.22}
              emissive="#eab308"
              emissiveIntensity={0.22}
            />
          </mesh>
          {/* Cute top bow loops */}
          <mesh
            geometry={SHARED_BOW_LOOP_GEO}
            position={[-0.042, 0.205, 0]}
            rotation={[0, 0, Math.PI / 5]}
          >
            <meshStandardMaterial color="#fef08a" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh
            geometry={SHARED_BOW_LOOP_GEO}
            position={[0.042, 0.205, 0]}
            rotation={[0, 0, -Math.PI / 5]}
          >
            <meshStandardMaterial color="#fef08a" metalness={0.8} roughness={0.2} />
          </mesh>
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
      ) : isChristmas && xmasVariant === 2 ? (
        /* Christmas 2026: Mini Metallic 3D Christmas Star */
        <group>
          <mesh castShadow receiveShadow geometry={SHARED_STAR_GEO}>
            <meshStandardMaterial
              color={isGolden ? '#fde047' : capsule.shellColor}
              roughness={isGolden ? 0.14 : 0.22}
              metalness={isGolden ? 0.88 : 0.68}
              emissive={isGolden ? '#f59e0b' : capsule.shellColor}
              emissiveIntensity={isGolden ? 0.48 : 0.28}
            />
          </mesh>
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
      ) : isChristmas ? (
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
          <mesh position={[0, 0.22, 0]} geometry={SHARED_ORNAMENT_CAP_GEO}>
            <meshStandardMaterial color="#fde047" metalness={0.85} roughness={0.2} />
          </mesh>

          {/* Hanging loop ring */}
          <mesh position={[0, 0.27, 0]} geometry={SHARED_ORNAMENT_RING_GEO}>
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
          <mesh castShadow receiveShadow position={[0, 0.01, 0]} geometry={SHARED_GACHA_HALF_GEO}>
            <meshStandardMaterial
              color={capsule.shellColor}
              roughness={isGolden ? 0.18 : 0.28}
              metalness={isGolden ? 0.55 : 0.15}
              emissive={isGolden ? capsule.shellColor : '#000000'}
              emissiveIntensity={isGolden ? 0.35 : 0}
            />
          </mesh>

          <mesh
            castShadow
            receiveShadow
            position={[0, -0.01, 0]}
            rotation={[Math.PI, 0, 0]}
            geometry={SHARED_GACHA_HALF_GEO}
          >
            <meshStandardMaterial
              color="#f1f5f9"
              roughness={0.3}
              metalness={0.05}
              transparent
              opacity={0.92}
            />
          </mesh>

          <mesh rotation={[Math.PI / 2, 0, 0]} geometry={SHARED_GACHA_RING_GEO}>
            <meshStandardMaterial
              color={capsule.accentColor}
              roughness={0.25}
              metalness={0.5}
              emissive={isGolden ? '#fde047' : '#000000'}
              emissiveIntensity={isGolden ? 0.5 : 0}
            />
          </mesh>

          <mesh geometry={SHARED_GACHA_CORE_GEO}>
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
});
