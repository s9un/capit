import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { VirtualJoystick } from './VirtualJoystick';

interface ArcadeControlsProps {
  disabled: boolean;
  buttonLabel?: string;
  onVectorChange: (vec: { x: number; z: number }) => void;
  onDrop: () => void;
}

export function ArcadeControls({
  disabled,
  buttonLabel,
  onVectorChange,
  onDrop,
}: ArcadeControlsProps) {
  const stop = () => onVectorChange({ x: 0, z: 0 });
  const handleDrop = () => {
    if (disabled) return;
    try {
      navigator.vibrate?.(20);
    } catch {
      // Ignore vibrate API errors
    }
    onDrop();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:px-4 sm:pb-0">
      <div className="pointer-events-auto touch-none flex items-center gap-8 rounded-3xl border border-purple-400/30 bg-gradient-to-b from-slate-900/95 to-slate-950/98 px-5 py-3 shadow-[0_12px_40px_rgba(0,0,0,0.65),0_0_25px_rgba(168,85,247,0.2)] sm:gap-7 sm:from-slate-900/90 sm:to-slate-950/95 sm:px-6 sm:py-3.5 sm:backdrop-blur-md">
        {/* Mobile: Virtual Analog Joystick 360° */}
        <div className="sm:hidden">
          <VirtualJoystick disabled={disabled} onChange={onVectorChange} />
        </div>

        {/* Desktop: Classic D-Pad + Keyboard */}
        <div className="hidden grid-cols-3 gap-1.5 sm:grid">
          <div />
          <button
            onPointerDown={() => onVectorChange({ x: 0, z: -1 })}
            onPointerUp={stop}
            onPointerLeave={stop}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
            aria-label="Maju"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div />

          <button
            onPointerDown={() => onVectorChange({ x: -1, z: 0 })}
            onPointerUp={stop}
            onPointerLeave={stop}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
            aria-label="Kiri"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            onPointerDown={() => onVectorChange({ x: 0, z: 1 })}
            onPointerUp={stop}
            onPointerLeave={stop}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
            aria-label="Mundur"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            onPointerDown={() => onVectorChange({ x: 1, z: 0 })}
            onPointerUp={stop}
            onPointerLeave={stop}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/35 border-b-4 border-b-cyan-900/90 bg-slate-800/90 text-cyan-200 shadow-inner transition hover:bg-cyan-500/30 active:translate-y-0.5 active:border-b-0 sm:h-10 sm:w-10"
            aria-label="Kanan"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <button
          onClick={handleDrop}
          disabled={disabled}
          className="font-display flex h-16 min-w-32 items-center justify-center rounded-2xl border-b-4 border-rose-800 bg-gradient-to-b from-pink-400 via-pink-500 to-rose-600 px-6 text-lg font-bold tracking-wider text-white shadow-[0_0_28px_rgba(236,72,153,0.5)] transition hover:brightness-110 active:translate-y-1 active:border-b-0 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {buttonLabel ?? (disabled ? 'PROSES...' : 'CAPIT!')}
        </button>
      </div>
    </div>
  );
}
