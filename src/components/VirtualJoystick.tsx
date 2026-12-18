import { useRef, useState, type PointerEvent } from 'react';

interface VirtualJoystickProps {
  onChange: (vec: { x: number; z: number }) => void;
  disabled?: boolean;
}

const OUTER_RADIUS = 48; // px
const MAX_KNOB_DIST = 30; // px
const DEAD_ZONE = 0.14;

export function VirtualJoystick({ onChange, disabled = false }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > MAX_KNOB_DIST) {
      dx = (dx / dist) * MAX_KNOB_DIST;
      dy = (dy / dist) * MAX_KNOB_DIST;
    }

    setKnob({ x: dx, y: dy, active: true });

    const nx = dx / MAX_KNOB_DIST;
    const nz = dy / MAX_KNOB_DIST;
    const mag = Math.hypot(nx, nz);

    if (mag < DEAD_ZONE) {
      onChange({ x: 0, z: 0 });
    } else {
      onChange({ x: nx, z: nz });
    }
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onChange({ x: 0, z: 0 });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    updateFromClientPos(e.clientX, e.clientY);
  };

  const handlePointerUpOrCancel = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    reset();
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Joystick Analog"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      className={`relative flex touch-none select-none items-center justify-center rounded-full border-2 border-cyan-400/40 bg-slate-900/80 shadow-[inset_0_2px_12px_rgba(0,0,0,0.65)] ${
        disabled ? 'opacity-45' : 'cursor-grab active:cursor-grabbing'
      }`}
      style={{ width: OUTER_RADIUS * 2, height: OUTER_RADIUS * 2 }}
    >
      {/* Directional guide dots */}
      <span className="pointer-events-none absolute top-2 h-1.5 w-1.5 rounded-full bg-cyan-300/40" />
      <span className="pointer-events-none absolute bottom-2 h-1.5 w-1.5 rounded-full bg-cyan-300/40" />
      <span className="pointer-events-none absolute left-2 h-1.5 w-1.5 rounded-full bg-cyan-300/40" />
      <span className="pointer-events-none absolute right-2 h-1.5 w-1.5 rounded-full bg-cyan-300/40" />

      {/* Inner knob */}
      <div
        className={`pointer-events-none h-11 w-11 rounded-full border-2 border-cyan-200/80 bg-gradient-to-b from-cyan-400 to-sky-600 shadow-[0_0_16px_rgba(56,189,248,0.55)] ${
          knob.active ? '' : 'transition-transform duration-150 ease-out'
        }`}
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}
