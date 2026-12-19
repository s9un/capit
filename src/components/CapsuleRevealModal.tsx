import { useState } from 'react';
import { Share2, Sparkles } from 'lucide-react';
import {
  getSeriesDisplayName,
  TIER_CONFIG,
  type CapsuleEntity,
  type CollectibleItem,
} from '../data/collectibles';
import { shareMedallionPoster } from '../utils/sharePoster';
import { soundEngine } from '../utils/sound';
import { Medallion3D } from './Medallion3D';

interface CapsuleRevealModalProps {
  capsule: CapsuleEntity | null;
  prize: CollectibleItem | null;
  isGuest?: boolean;
  username?: string | null;
  onShared?: () => void;
  onClose: () => void;
}

export function CapsuleRevealModal({
  capsule,
  prize,
  isGuest = false,
  username = null,
  onShared,
  onClose,
}: CapsuleRevealModalProps) {
  const [opened, setOpened] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  if (!capsule || !prize) return null;

  const cfg = TIER_CONFIG[prize.tier];
  const isArcheanEgg = capsule.seriesId === 'archean-genesis';
  const isChristmasOrnament = capsule.seriesId === 'christmas-2026';
  const spotColor = capsule.isGolden ? '#eab308' : capsule.shellColor;

  const handleOpen = () => {
    if (opened) return;
    setOpened(true);
    soundEngine.playReveal(prize.tier);
  };

  const handleClose = () => {
    setOpened(false);
    setShareNote(null);
    onClose();
  };

  const handleShare = async () => {
    if (isGuest || !username || sharing) return;
    setSharing(true);
    setShareNote(null);
    try {
      const result = await shareMedallionPoster({
        item: prize,
        username,
        contextLabel: 'BARU SAJA DIDAPAT!',
      });
      if (result === 'downloaded') {
        setShareNote('Poster diunduh & teks disalin!');
        onShared?.();
      } else if (result === 'shared') {
        setShareNote('Berhasil dibagikan!');
        onShared?.();
      }
    } catch {
      setShareNote('Gagal membuat poster share.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:bg-black/75 sm:backdrop-blur-md">
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-900/95 p-6 text-center shadow-2xl"
        style={{ boxShadow: `0 0 60px ${cfg.glow}` }}
      >
        {!opened ? (
          <div className="flex flex-col items-center py-4">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />{' '}
              {isArcheanEgg
                ? 'Telur Berhasil Didapat!'
                : isChristmasOrnament
                  ? 'Ornamen Natal Berhasil Didapat!'
                  : 'Kapsul Berhasil Didapat!'}
            </span>

            <h2 className="font-display mt-2 text-2xl font-bold text-white">
              Siap Membuka Hadiah?
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {isArcheanEgg
                ? 'Klik telur di bawah untuk menetaskannya.'
                : isChristmasOrnament
                  ? 'Klik ornamen di bawah untuk membuka hadiahnya.'
                  : 'Klik kapsul di bawah untuk melihat isi di dalamnya.'}
            </p>

            <button
              onClick={handleOpen}
              className="animate-capsule-wobble group relative my-8 flex h-40 w-36 cursor-pointer flex-col items-center justify-center focus:outline-none"
            >
              <div
                className="absolute inset-0 rounded-full blur-2xl transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: cfg.glow, opacity: 0.7 }}
              />
              {isArcheanEgg ? (
                <div
                  className="relative h-36 w-28 overflow-hidden rounded-[50%_50%_46%_46%/62%_62%_38%_38%] shadow-[inset_-12px_-16px_26px_rgba(92,70,45,0.28),inset_10px_12px_22px_rgba(255,255,255,0.75)]"
                  style={{
                    background: capsule.isGolden
                      ? 'radial-gradient(circle at 35% 28%, #fef08a 0%, #fbbf24 55%, #b45309 100%)'
                      : '#f5efe2',
                  }}
                >
                  {/* Varied prehistoric egg speckles (no seam line) */}
                  <span
                    className="absolute left-4 top-6 h-5 w-4 rotate-12 rounded-full opacity-70"
                    style={{ backgroundColor: spotColor }}
                  />
                  <span
                    className="absolute right-5 top-10 h-6 w-5 -rotate-12 rounded-full opacity-60"
                    style={{ backgroundColor: spotColor }}
                  />
                  <span
                    className="absolute left-9 top-16 h-4 w-6 rotate-6 rounded-full opacity-55"
                    style={{ backgroundColor: spotColor }}
                  />
                  <span
                    className="absolute bottom-7 left-5 h-7 w-5 -rotate-6 rounded-full opacity-65"
                    style={{ backgroundColor: spotColor }}
                  />
                  <span
                    className="absolute bottom-5 right-6 h-5 w-6 rotate-12 rounded-full opacity-70"
                    style={{ backgroundColor: spotColor }}
                  />
                  <span
                    className="absolute left-1/2 top-4 h-3 w-4 -translate-x-1/2 rounded-full opacity-50"
                    style={{ backgroundColor: spotColor }}
                  />
                  {capsule.isGolden && (
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_25%,rgba(254,240,138,0.55),transparent_60%)]" />
                  )}
                </div>
              ) : isChristmasOrnament ? (
                <div className="relative flex flex-col items-center">
                  {/* Golden hanging ring & cap */}
                  <div className="h-4 w-4 rounded-full border-[3px] border-yellow-300" />
                  <div className="-mt-1 h-4 w-10 rounded-t-md border border-yellow-200/70 bg-gradient-to-b from-yellow-200 via-amber-400 to-amber-600 shadow" />
                  {/* Glossy bauble sphere */}
                  <div
                    className="relative -mt-0.5 h-32 w-32 rounded-full shadow-[inset_-14px_-16px_28px_rgba(0,0,0,0.45),inset_12px_12px_24px_rgba(255,255,255,0.45)]"
                    style={{
                      background: capsule.isGolden
                        ? 'radial-gradient(circle at 32% 28%, #fef08a 0%, #fbbf24 55%, #b45309 100%)'
                        : `radial-gradient(circle at 32% 28%, #ffffffaa 0%, ${capsule.shellColor} 45%, #0f172a 125%)`,
                    }}
                  />
                </div>
              ) : (
                <>
                  <div
                    className="relative h-16 w-32 rounded-t-full border-2 border-white/30 shadow-inner"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, #ffffff88, ${capsule.shellColor})`,
                    }}
                  />
                  <div className="relative z-10 h-2.5 w-34 rounded-full border border-white/40 bg-white/90 shadow-md" />
                  <div
                    className="relative h-16 w-32 rounded-b-full border-2 border-white/30"
                    style={{
                      background: 'radial-gradient(circle at 35% 30%, #ffffff, #cbd5e1)',
                    }}
                  />
                </>
              )}
            </button>

            <button
              onClick={handleOpen}
              className="font-display w-full rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500 px-6 py-3.5 text-lg font-bold text-white shadow-lg shadow-purple-500/30 transition hover:brightness-110 active:scale-95"
            >
              {isArcheanEgg
                ? 'TETASKAN TELUR!'
                : isChristmasOrnament
                  ? 'BUKA ORNAMEN!'
                  : 'BUKA KAPSUL!'}
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center py-3">
            <span
              className={`animate-pop-in inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold uppercase tracking-wider ${cfg.badgeClass}`}
            >
              <Sparkles className="h-3.5 w-3.5" /> {cfg.label} •{' '}
              {getSeriesDisplayName(prize.seriesId)}
            </span>

            <div className="my-4 w-full">
              <Medallion3D item={prize} heightClass="h-[340px]" />
            </div>

            <h2 className="animate-pop-in font-display text-2xl font-bold text-white">{prize.name}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{prize.description}</p>

            {isGuest && prize.kind !== 'zonk' && (
              <p className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                Mode Tamu: hadiah ini tidak disimpan meskipun nanti Anda mendaftar akun baru.
              </p>
            )}

            {shareNote && (
              <p className="mt-2 text-xs font-semibold text-cyan-300">{shareNote}</p>
            )}

            <div className="mt-5 flex gap-2">
              {!isGuest && prize.kind !== 'zonk' && (
                <button
                  type="button"
                  onClick={handleShare}
                  disabled={sharing}
                  className="font-display flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-cyan-400/40 bg-cyan-500/20 px-4 py-3 text-sm font-bold text-cyan-100 transition hover:bg-cyan-500/30 active:scale-95 disabled:opacity-50"
                >
                  <Share2 className="h-4 w-4" />
                  {sharing ? 'Membuat...' : 'Share'}
                </button>
              )}
              <button
                onClick={handleClose}
                className={`font-display cursor-pointer rounded-2xl bg-white px-6 py-3 text-base font-bold text-slate-900 transition hover:bg-slate-200 active:scale-95 ${
                  !isGuest && prize.kind !== 'zonk' ? 'flex-1' : 'w-full'
                }`}
              >
                {prize.kind === 'zonk' ? 'Coba Lagi' : isGuest ? 'Tutup' : 'Simpan'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
