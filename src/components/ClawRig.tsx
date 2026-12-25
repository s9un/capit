import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, useRapier, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { soundEngine } from '../utils/sound';

export type ClawPhase =
  | 'idle'
  | 'dropping'
  | 'closing'
  | 'lifting'
  | 'returning'
  | 'releasing'
  | 'cooldown';

interface ClawRigProps {
  inputVectorRef: React.MutableRefObject<{ x: number; z: number }>;
  dropSignal: number;
  canPlay: boolean;
  catchChance: number; // e.g., 30 for guest/normal, 90 for pity
  serverWillCatch?: boolean | null;
  capsuleBodies: React.MutableRefObject<Map<string, RapierRigidBody>>;
  clawPosRef?: React.MutableRefObject<{ x: number; z: number }>;
  onPhaseChange: (phase: ClawPhase) => void;
  onAttemptFinished: (grabbedSomething: boolean) => void;
}

const BOUNDS = {
  minX: -1.55,
  maxX: 1.55,
  minZ: -1.2,
  maxZ: 1.2,
  topY: 2.55,
  bottomY: 0.56,
  slipY: 1.85,
  chuteX: -1.42,
  chuteZ: 1.08,
};

const PHASE_LED_COLORS = {
  idle: new THREE.Color('#22d3ee'),
  dropping: new THREE.Color('#facc15'),
  closing: new THREE.Color('#ec4899'),
  holding: new THREE.Color('#10b981'),
  slip: new THREE.Color('#f43f5e'),
  returning: new THREE.Color('#38bdf8'),
  releasing: new THREE.Color('#fbbf24'),
};

export const ClawRig = memo(function ClawRig({
  inputVectorRef,
  dropSignal,
  canPlay,
  catchChance,
  serverWillCatch = null,
  capsuleBodies,
  clawPosRef,
  onPhaseChange,
  onAttemptFinished,
}: ClawRigProps) {
  const { rapier } = useRapier();

  const phaseRef = useRef<ClawPhase>('idle');
  const posRef = useRef(new THREE.Vector3(BOUNDS.chuteX, BOUNDS.topY, BOUNDS.chuteZ));
  const prongAngleRef = useRef(0.55);
  const timerRef = useRef(0);
  const lastDropSignalRef = useRef(dropSignal);
  const moveSoundCooldownRef = useRef(0);

  const grabbedUidRef = useRef<string | null>(null);
  const grabOffsetRef = useRef(new THREE.Vector3(0, -0.34, 0));
  const willSlipRef = useRef(false);
  const slipModeRef = useRef<'lifting' | 'returning'>('lifting');
  const slipYRef = useRef(BOUNDS.slipY);
  const slipProgressRef = useRef(0.5);
  const returnDistRef = useRef(0);
  const attemptedGrabRef = useRef(false);
  const returnTargetRef = useRef({ x: BOUNDS.chuteX, z: BOUNDS.chuteZ });

  const bridgeRef = useRef<THREE.Group>(null);
  const trolleyRef = useRef<THREE.Group>(null);
  const cableRef = useRef<THREE.Mesh>(null);
  const clawHeadRef = useRef<THREE.Group>(null);
  const prongRefs = useRef<(THREE.Group | null)[]>([null, null, null]);
  const clawBodyRef = useRef<RapierRigidBody | null>(null);

  // Spring-damper pendulum sway, inertia & juice state (zero extra draw calls)
  const velRef = useRef({ x: 0, z: 0 });
  const slippedOnTurnRef = useRef(false);
  const bulbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const prevPosRef = useRef(new THREE.Vector3(BOUNDS.chuteX, BOUNDS.topY, BOUNDS.chuteZ));
  const swayAngleRef = useRef({ x: 0, z: 0 });
  const swayVelRef = useRef({ x: 0, z: 0 });
  const swayClockRef = useRef(0);


  const setPhase = (next: ClawPhase) => {
    phaseRef.current = next;
    onPhaseChange(next);
  };

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const pos = posRef.current;
    const phase = phaseRef.current;

    const releaseGrabbedWithSlip = () => {
      if (!grabbedUidRef.current) return;
      const body = capsuleBodies.current.get(grabbedUidRef.current);
      if (body) {
        body.setBodyType(rapier.RigidBodyType.Dynamic, true);
        // Bias slip velocity slightly away from the chute so a failed drop never bounces in
        const biasX = pos.x < -0.2 ? 0.22 : (Math.random() - 0.5) * 0.5;
        const biasZ = pos.z > 0.0 ? -0.18 : (Math.random() - 0.5) * 0.5;
        body.setLinvel(
          {
            x: biasX + (Math.random() - 0.5) * 0.2,
            y: -0.55 - Math.random() * 0.25,
            z: biasZ + (Math.random() - 0.5) * 0.2,
          },
          true
        );
        body.wakeUp();
      }
      grabbedUidRef.current = null;
      willSlipRef.current = false;
      slippedOnTurnRef.current = true;
      swayVelRef.current.z += (Math.random() - 0.5) * 1.4;
      swayVelRef.current.x += (Math.random() - 0.5) * 1.4;
      prongAngleRef.current = 0.45;
      soundEngine.playEmpty();
    };

    if (dropSignal !== lastDropSignalRef.current) {
      lastDropSignalRef.current = dropSignal;
      if (phase === 'idle') {
        attemptedGrabRef.current = false;
        willSlipRef.current = false;
        slippedOnTurnRef.current = false;
        velRef.current.x = 0;
        velRef.current.z = 0;
        setPhase('dropping');
        soundEngine.playDrop();
      }
    }

    if (phase === 'idle') {
      const speed = 1.65;
      const input = inputVectorRef.current;
      const targetVx = canPlay && Math.abs(input.x) > 0.05 ? input.x * speed : 0;
      const targetVz = canPlay && Math.abs(input.z) > 0.05 ? input.z * speed : 0;
      const accel = targetVx !== 0 || targetVz !== 0 ? 14 : 10;
      velRef.current.x = THREE.MathUtils.lerp(velRef.current.x, targetVx, Math.min(1, dt * accel));
      velRef.current.z = THREE.MathUtils.lerp(velRef.current.z, targetVz, Math.min(1, dt * accel));

      if (Math.abs(velRef.current.x) > 0.01 || Math.abs(velRef.current.z) > 0.01) {
        pos.x = THREE.MathUtils.clamp(pos.x + velRef.current.x * dt, BOUNDS.minX, BOUNDS.maxX);
        pos.z = THREE.MathUtils.clamp(pos.z + velRef.current.z * dt, BOUNDS.minZ, BOUNDS.maxZ);

        if (targetVx !== 0 || targetVz !== 0) {
          moveSoundCooldownRef.current -= dt;
          if (moveSoundCooldownRef.current <= 0) {
            soundEngine.playMoveTick();
            moveSoundCooldownRef.current = 0.14;
          }
        }
      }
      prongAngleRef.current = THREE.MathUtils.lerp(prongAngleRef.current, 0.55, dt * 8);
    } else if (phase === 'dropping') {
      pos.y -= 1.65 * dt;

      let hitCapsuleY = BOUNDS.bottomY;
      capsuleBodies.current.forEach((body) => {
        const t = body.translation();
        const dx = t.x - pos.x;
        const dz = t.z - pos.z;
        const horizDist = Math.hypot(dx, dz);
        if (horizDist < 0.36 && t.y + 0.36 > hitCapsuleY && t.y < pos.y) {
          hitCapsuleY = Math.max(hitCapsuleY, t.y + 0.34);
        }
      });

      if (pos.y <= hitCapsuleY) {
        pos.y = hitCapsuleY;
        timerRef.current = 0;
        setPhase('closing');
        soundEngine.playGrab();
      }
    } else if (phase === 'closing') {
      timerRef.current += dt;
      prongAngleRef.current = THREE.MathUtils.lerp(prongAngleRef.current, 0.1, dt * 10);

      if (timerRef.current >= 0.45) {
        let bestUid: string | null = null;
        let bestDist = 0.44;

        capsuleBodies.current.forEach((body, uid) => {
          const t = body.translation();
          const horiz = Math.hypot(t.x - pos.x, t.z - pos.z);
          const vert = Math.abs(t.y - (pos.y - 0.32));
          const total = Math.hypot(horiz, vert * 0.7);
          if (total < bestDist && t.y > -0.1) {
            bestDist = total;
            bestUid = uid;
          }
        });

        if (bestUid) {
          const body = capsuleBodies.current.get(bestUid);
          if (body) {
            // Gunakan hasil roll server untuk user login; fallback Math.random + bonus skill untuk mode tamu
            const bodyT = body.translation();
            const horizAim = Math.hypot(bodyT.x - pos.x, bodyT.z - pos.z);
            const guestAimBonus = horizAim <= 0.14 ? 10 : horizAim <= 0.24 ? 5 : 0;
            const success =
              serverWillCatch !== null && serverWillCatch !== undefined
                ? serverWillCatch
                : Math.random() * 100 < Math.min(95, catchChance + guestAimBonus);
            willSlipRef.current = !success;
            attemptedGrabRef.current = success;

            if (!success) {
              const distToChute = Math.hypot(BOUNDS.chuteX - pos.x, BOUNDS.chuteZ - pos.z);
              const canSlipOnReturn = distToChute > 1.15 && !(pos.x <= -0.55 && pos.z >= 0.25);
              // ~40% chance to slip mid-return (when safely far from chute), ~60% while lifting
              if (canSlipOnReturn && Math.random() < 0.4) {
                slipModeRef.current = 'returning';
                slipProgressRef.current = 0.18 + Math.random() * 0.52;
              } else {
                slipModeRef.current = 'lifting';
                const minSlipY = Math.min(BOUNDS.topY - 0.18, Math.max(1.12, pos.y + 0.18));
                const maxSlipY = BOUNDS.topY - 0.12;
                slipYRef.current = minSlipY + Math.random() * Math.max(0.05, maxSlipY - minSlipY);
              }
            }

            body.setBodyType(rapier.RigidBodyType.KinematicPositionBased, true);
            const t = body.translation();
            grabOffsetRef.current.set(
              THREE.MathUtils.clamp(t.x - pos.x, -0.08, 0.08),
              -0.32,
              THREE.MathUtils.clamp(t.z - pos.z, -0.08, 0.08)
            );
            grabbedUidRef.current = bestUid;
          }
        }
        setPhase('lifting');
      }
    } else if (phase === 'lifting') {
      pos.y += 1.45 * dt;

      // Pre-slip hesitation: prongs gently loosen right before losing grip
      if (willSlipRef.current && slipModeRef.current === 'lifting' && grabbedUidRef.current) {
        const distToSlip = slipYRef.current - pos.y;
        if (distToSlip <= 0.28 && distToSlip > 0) {
          prongAngleRef.current = THREE.MathUtils.lerp(prongAngleRef.current, 0.26, dt * 8);
        }
        // Simulate realistic dynamic claw slip while lifting (random height)
        if (pos.y >= slipYRef.current) {
          releaseGrabbedWithSlip();
        }
      }

      if (pos.y >= BOUNDS.topY) {
        pos.y = BOUNDS.topY;
        returnTargetRef.current = { x: BOUNDS.chuteX, z: BOUNDS.chuteZ };
        returnDistRef.current = Math.hypot(BOUNDS.chuteX - pos.x, BOUNDS.chuteZ - pos.z);
        setPhase('returning');
      }
    } else if (phase === 'returning') {
      const targetX = returnTargetRef.current.x;
      const targetZ = returnTargetRef.current.z;
      const dx = targetX - pos.x;
      const dz = targetZ - pos.z;
      const dist = Math.hypot(dx, dz);
      const returnSpeed = 1.9;

      // Simulate suspenseful claw slip mid-return, guaranteed before entering Drop Zone
      if (willSlipRef.current && slipModeRef.current === 'returning' && grabbedUidRef.current) {
        const progress = returnDistRef.current > 0 ? 1 - dist / returnDistRef.current : 1;
        const nearChute = pos.x <= -0.60 && pos.z >= 0.30;
        if (slipProgressRef.current - progress <= 0.14 && progress < slipProgressRef.current) {
          prongAngleRef.current = THREE.MathUtils.lerp(prongAngleRef.current, 0.26, dt * 8);
        }
        if (progress >= slipProgressRef.current || nearChute) {
          releaseGrabbedWithSlip();
        }
      }

      if (dist <= returnSpeed * dt) {
        pos.x = targetX;
        pos.z = targetZ;
        timerRef.current = 0;
        if (grabbedUidRef.current) {
          setPhase('releasing');
        } else {
          setPhase('cooldown');
          onAttemptFinished(false);
        }
      } else {
        pos.x += (dx / dist) * returnSpeed * dt;
        pos.z += (dz / dist) * returnSpeed * dt;
      }
    } else if (phase === 'releasing') {
      timerRef.current += dt;
      prongAngleRef.current = THREE.MathUtils.lerp(prongAngleRef.current, 0.58, dt * 10);

      if (grabbedUidRef.current) {
        const body = capsuleBodies.current.get(grabbedUidRef.current);
        if (body) {
          body.setBodyType(rapier.RigidBodyType.Dynamic, true);
          body.setLinvel({ x: 0, y: -0.8, z: 0 }, true);
          body.wakeUp();
        }
        grabbedUidRef.current = null;
      }

      if (timerRef.current >= 0.45) {
        timerRef.current = 0;
        setPhase('cooldown');
        if (!attemptedGrabRef.current) {
          soundEngine.playEmpty();
        }
        onAttemptFinished(attemptedGrabRef.current);
      }
    } else if (phase === 'cooldown') {
      timerRef.current += dt;
      if (timerRef.current >= 0.35) {
        setPhase('idle');
      }
    }

    if (grabbedUidRef.current) {
      const body = capsuleBodies.current.get(grabbedUidRef.current);
      if (body) {
        body.setNextKinematicTranslation({
          x: pos.x + grabOffsetRef.current.x,
          y: pos.y + grabOffsetRef.current.y,
          z: pos.z + grabOffsetRef.current.z,
        });
      }
    }

    if (clawPosRef) {
      clawPosRef.current.x = pos.x;
      clawPosRef.current.z = pos.z;
    }

    if (clawBodyRef.current) {
      clawBodyRef.current.setNextKinematicTranslation({ x: pos.x, y: pos.y, z: pos.z });
    }

    if (bridgeRef.current) bridgeRef.current.position.z = pos.z;
    if (trolleyRef.current) trolleyRef.current.position.x = pos.x;

    // Pendulum sway + grab/lift juice (visual only — never alters server accuracy/physics)
    swayClockRef.current += dt;
    const vx = dt > 1e-4 ? (pos.x - prevPosRef.current.x) / dt : 0;
    const vz = dt > 1e-4 ? (pos.z - prevPosRef.current.z) / dt : 0;
    prevPosRef.current.copy(pos);

    const swayFactor = phase === 'dropping' ? 0.35 : phase === 'closing' ? 0.25 : 1.0;
    const targetZ = THREE.MathUtils.clamp(-vx * 0.14 * swayFactor, -0.26, 0.26);
    const targetX = THREE.MathUtils.clamp(vz * 0.14 * swayFactor, -0.26, 0.26);

    // Subtle mechanical jolt when closing prongs or gentle pendulum when lifting a capsule
    const joltZ =
      phase === 'closing'
        ? Math.sin(swayClockRef.current * 44) * 0.025
        : phase === 'lifting' && grabbedUidRef.current
          ? Math.sin(swayClockRef.current * 9) * 0.035
          : 0;
    const joltX =
      phase === 'lifting' && grabbedUidRef.current
        ? Math.cos(swayClockRef.current * 7.5) * 0.025
        : 0;

    const stiffness = 32;
    const damping = 5.4;
    swayVelRef.current.z += ((targetZ + joltZ - swayAngleRef.current.z) * stiffness - swayVelRef.current.z * damping) * dt;
    swayVelRef.current.x += ((targetX + joltX - swayAngleRef.current.x) * stiffness - swayVelRef.current.x * damping) * dt;
    swayAngleRef.current.z += swayVelRef.current.z * dt;
    swayAngleRef.current.x += swayVelRef.current.x * dt;

    const swingOffsetX = Math.sin(swayAngleRef.current.z) * 0.16;
    const swingOffsetZ = -Math.sin(swayAngleRef.current.x) * 0.16;

    // Gentle yaw twist while carrying a capsule & subtle vertical recoil on grab close
    const liftYaw =
      (phase === 'lifting' || phase === 'returning') && grabbedUidRef.current
        ? Math.sin(swayClockRef.current * 3.1) * 0.09
        : 0;
    const closeRecoilY =
      phase === 'closing' ? -Math.sin(Math.min(1, timerRef.current / 0.45) * Math.PI) * 0.035 : 0;

    if (clawHeadRef.current) {
      clawHeadRef.current.position.set(
        pos.x + swingOffsetX,
        pos.y + closeRecoilY,
        pos.z + swingOffsetZ
      );
      clawHeadRef.current.rotation.set(swayAngleRef.current.x, liftYaw, swayAngleRef.current.z);
    }

    // Dynamic phase indicator LED on the claw head bulb (zero extra draw calls)
    if (bulbMatRef.current) {
      let targetColor = PHASE_LED_COLORS.idle;
      let targetIntensity = 0.65 + Math.sin(swayClockRef.current * 3.2) * 0.2;
      if (phase === 'dropping') {
        targetColor = PHASE_LED_COLORS.dropping;
        targetIntensity = 1.05;
      } else if (phase === 'closing') {
        targetColor = PHASE_LED_COLORS.closing;
        targetIntensity = 1.25;
      } else if (slippedOnTurnRef.current && (phase === 'lifting' || phase === 'returning' || phase === 'cooldown')) {
        targetColor = PHASE_LED_COLORS.slip;
        targetIntensity = 0.9 + Math.sin(swayClockRef.current * 24) * 0.45;
      } else if ((phase === 'lifting' || phase === 'returning') && grabbedUidRef.current) {
        targetColor = PHASE_LED_COLORS.holding;
        targetIntensity = 1.15;
      } else if (phase === 'releasing') {
        targetColor = PHASE_LED_COLORS.releasing;
        targetIntensity = 1.35;
      } else if (phase === 'returning' || phase === 'cooldown') {
        targetColor = PHASE_LED_COLORS.returning;
        targetIntensity = 0.7;
      }
      bulbMatRef.current.color.lerp(targetColor, Math.min(1, dt * 10));
      bulbMatRef.current.emissive.lerp(targetColor, Math.min(1, dt * 10));
      bulbMatRef.current.emissiveIntensity = targetIntensity;
    }

    if (cableRef.current) {
      const railY = 3.45;
      const headX = pos.x + swingOffsetX;
      const headZ = pos.z + swingOffsetZ;
      const cableLen = Math.max(0.1, Math.hypot(headX - pos.x, railY - pos.y, headZ - pos.z));
      cableRef.current.position.set((pos.x + headX) / 2, pos.y + (railY - pos.y) / 2, (pos.z + headZ) / 2);
      cableRef.current.scale.set(1, cableLen, 1);
      cableRef.current.rotation.set(swayAngleRef.current.x * 0.35, 0, swayAngleRef.current.z * 0.35);
    }

    prongRefs.current.forEach((prong) => {
      if (prong) {
        prong.rotation.z = prongAngleRef.current;
      }
    });
  });

  return (
    <group>
      <mesh position={[-1.85, 3.45, 0]}>
        <boxGeometry args={[0.08, 0.08, 3.1]} />
        <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[1.85, 3.45, 0]}>
        <boxGeometry args={[0.08, 0.08, 3.1]} />
        <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.25} />
      </mesh>

      <group ref={bridgeRef} position={[0, 3.45, 0]}>
        <mesh>
          <boxGeometry args={[3.75, 0.09, 0.1]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
        </mesh>
        <group ref={trolleyRef} position={[0, -0.05, 0]}>
          <mesh>
            <boxGeometry args={[0.32, 0.16, 0.24]} />
            <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.4} metalness={0.6} />
          </mesh>
        </group>
      </group>

      <mesh ref={cableRef} position={[0, 3.0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>

      <RigidBody ref={clawBodyRef} type="kinematicPosition" colliders="ball" position={[0, BOUNDS.topY, 0]}>
        <mesh visible={false}>
          <sphereGeometry args={[0.14]} />
        </mesh>
      </RigidBody>

      <group ref={clawHeadRef} position={[0, BOUNDS.topY, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.14, 0.18, 0.2, 16]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial ref={bulbMatRef} color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.75} />
        </mesh>

        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((yaw, i) => (
          <group key={i} rotation={[0, yaw, 0]}>
            <group
              ref={(el) => {
                prongRefs.current[i] = el;
              }}
              position={[0.13, -0.06, 0]}
              rotation={[0, 0, 0.55]}
            >
              <mesh castShadow position={[0.08, -0.14, 0]} rotation={[0, 0, 0.45]}>
                <boxGeometry args={[0.045, 0.3, 0.05]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh castShadow position={[0.05, -0.34, 0]} rotation={[0, 0, -0.5]}>
                <boxGeometry args={[0.04, 0.24, 0.045]} />
                <meshStandardMaterial color="#22d3ee" metalness={0.6} roughness={0.25} />
              </mesh>
            </group>
          </group>
        ))}
      </group>
    </group>
  );
});
