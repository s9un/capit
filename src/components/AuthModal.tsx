import { useEffect, useRef, useState } from 'react';
import { LogIn, X } from 'lucide-react';
import { getAssetUrl } from '../data/collectibles';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { trackEvent } from '../utils/analytics';

const GOOGLE_CLIENT_ID = (
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? ''
).trim();

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (opts: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
            context?: string;
            ux_mode?: 'popup' | 'redirect';
            nonce?: string;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: {
              type?: 'standard' | 'icon';
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              width?: number;
              logo_alignment?: 'left' | 'center';
              locale?: string;
            }
          ) => void;
        };
      };
    };
  }
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('GIS failed')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('GIS failed'));
    document.head.appendChild(script);
  });
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

async function createGoogleNoncePair(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawNonce));
  const hashedNonce = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return { rawNonce, hashedNonce };
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gisReady, setGisReady] = useState(false);
  const [gisFailed, setGisFailed] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open || !isSupabaseConfigured || !GOOGLE_CLIENT_ID || !supabase) return;
    let active = true;
    const client = supabase;

    Promise.all([loadGoogleIdentityScript(), createGoogleNoncePair()])
      .then(([, { rawNonce, hashedNonce }]) => {
        if (!active || !window.google?.accounts?.id || !googleBtnRef.current) return;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          ux_mode: 'popup',
          context: 'signin',
          nonce: hashedNonce,
          callback: async (response) => {
            if (!response.credential) {
              setErrorMsg('Login Google dibatalkan atau gagal mendapatkan token.');
              return;
            }
            setErrorMsg(null);
            setLoading(true);
            const { error } = await client.auth.signInWithIdToken({
              provider: 'google',
              token: response.credential,
              nonce: rawNonce,
            });
            setLoading(false);
            if (error) {
              setErrorMsg(error.message);
            } else {
              trackEvent('login_success', { method: 'google_gis' });
              onCloseRef.current();
            }
          },
        });
        googleBtnRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(googleBtnRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: 300,
          logo_alignment: 'center',
          locale: 'id',
        });
        setGisReady(true);
        setGisFailed(false);
      })
      .catch(() => {
        if (!active) return;
        setGisFailed(true);
      });

    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setErrorMsg(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname,
      },
    });

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    } else {
      trackEvent('login_success', { method: 'google_oauth' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:bg-black/75 sm:backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-slate-900/95 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20 hover:text-white"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500/25 to-cyan-500/25 text-cyan-300">
            <LogIn className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-3 text-2xl font-bold text-white">Masuk ke CAPIT</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Simpan koleksi Medallion dan CCoin Anda secara otomatis di cloud agar bisa diakses
            dari perangkat mana saja.
          </p>

          {/* Persuasive Daily Login Perk Card */}
          <div className="mt-4 w-full rounded-2xl border border-cyan-400/35 bg-gradient-to-br from-cyan-500/15 via-slate-900/90 to-pink-500/15 p-3.5 text-left">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={getAssetUrl('/assets/ccoin-free.svg')}
                  alt="CCoin Free"
                  className="h-9 w-9 shrink-0"
                />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    Bonus Login Harian
                  </p>
                  <p className="font-display text-base font-bold leading-tight text-white">
                    +9 CCoin Free / hari
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                3× Tamu
              </span>
            </div>
            <p className="mt-2 border-t border-white/10 pt-2 text-[11px] leading-snug text-slate-300">
              Mode tamu hanya <strong>3× main / hari</strong>. Login sekarang untuk dapat{' '}
              <strong className="text-sky-300">9× main gratis tiap hari</strong>, misi harian
              berhadiah, dan masuk Leaderboard!
            </p>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-4 text-left text-xs leading-relaxed text-amber-200">
            <p className="font-semibold">Supabase belum dikonfigurasi</p>
            <p className="mt-1 text-amber-200/80">
              Tambahkan <code className="rounded bg-black/30 px-1">VITE_SUPABASE_URL</code> dan{' '}
              <code className="rounded bg-black/30 px-1">VITE_SUPABASE_ANON_KEY</code> pada file{' '}
              <code className="rounded bg-black/30 px-1">.env</code> atau GitHub Secrets untuk
              mengaktifkan login Google.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {GOOGLE_CLIENT_ID && !gisFailed ? (
              <div className="flex min-h-[44px] flex-col items-center justify-center">
                <div
                  ref={googleBtnRef}
                  className="flex justify-center overflow-hidden rounded-full"
                  style={{ colorScheme: 'light' }}
                />
                {(!gisReady || loading) && (
                  <p className="mt-2 text-xs text-slate-400">
                    {loading ? 'Menghubungkan ke CAPIT...' : 'Memuat tombol Google...'}
                  </p>
                )}
              </div>
            ) : (
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow transition hover:bg-slate-100 active:scale-95 disabled:opacity-60"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                {loading ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}
              </button>
            )}

            {errorMsg && (
              <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-center text-xs text-rose-300">
                {errorMsg}
              </p>
            )}

            <button
              type="button"
              onClick={onClose}
              className="mx-auto flex h-10 w-full max-w-[300px] cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 px-4 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
            >
              Lanjut Mode Tamu (Gratis 3 CCoin / hari)
            </button>

            <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-400">
              Dengan masuk, Anda menyetujui{' '}
              <a
                href="./terms.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 underline hover:text-cyan-200"
              >
                Syarat &amp; Ketentuan
              </a>{' '}
              dan{' '}
              <a
                href="./privacy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 underline hover:text-cyan-200"
              >
                Kebijakan Privasi
              </a>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
