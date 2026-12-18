import {
  formatMedallionSerialLabel,
  getSeriesDisplayName,
  TIER_CONFIG,
  type CollectibleItem,
  type Tier,
} from '../data/collectibles';

const WIDTH = 1080;
const HEIGHT = 1920;
const SITE_URL = 'https://capit.web.id/';

const RIM_COLORS: Record<Tier, [string, string]> = {
  C: ['#e2e8f0', '#475569'],
  B: ['#fde68a', '#92400e'],
  A: ['#ffffff', '#64748b'],
  SS: ['#fef08a', '#b45309'],
  SSR: ['#cffafe', '#0284c7'],
};

const RING_COLORS: Record<Tier, [string, string, string]> = {
  C: ['#334155', '#1e293b', '#0f172a'],
  B: ['#78350f', '#1c1917', '#451a03'],
  A: ['#475569', '#1e293b', '#334155'],
  SS: ['#713f12', '#0f172a', '#92400e'],
  SSR: ['#155e75', '#1e1b4b', '#581c87'],
};

function sanitizeHandle(username?: string | null): string {
  const clean = (username ?? '').trim().replace(/^@+/, '');
  if (!clean) {
    throw new Error('Login diperlukan untuk membuat poster share.');
  }
  return `@${clean}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBackground(ctx: CanvasRenderingContext2D, accentColor: string) {
  const bg = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  bg.addColorStop(0, '#090714');
  bg.addColorStop(0.5, '#13102b');
  bg.addColorStop(1, '#06050c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Center radial glow
  const glow = ctx.createRadialGradient(WIDTH / 2, 880, 80, WIDTH / 2, 880, 620);
  glow.addColorStop(0, `${accentColor}44`);
  glow.addColorStop(0.55, `${accentColor}16`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle decorative stars
  let seed = 1337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 65; i++) {
    const sx = rand() * WIDTH;
    const sy = rand() * HEIGHT;
    const sr = 1.5 + rand() * 3.5;
    ctx.fillStyle = `rgba(255,255,255,${(0.15 + rand() * 0.45).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDiagonalWatermark(ctx: CanvasRenderingContext2D, handle: string) {
  ctx.save();
  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.rotate((-28 * Math.PI) / 180);
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = `${handle}  •  CAPIT.WEB.ID`;
  for (let y = -1300; y <= 1300; y += 210) {
    for (let x = -900; x <= 900; x += 560) {
      ctx.fillText(label, x + ((Math.abs(y) / 210) % 2) * 240, y);
    }
  }
  ctx.restore();
}

function drawHeaderAndFooter(
  ctx: CanvasRenderingContext2D,
  subtitle: string,
  handle: string
) {
  // Top CAPIT Logo (exact game pastel gradient)
  ctx.save();
  ctx.font = '700 104px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const logoGrad = ctx.createLinearGradient(WIDTH / 2 - 200, 0, WIDTH / 2 + 200, 0);
  logoGrad.addColorStop(0, '#fef08a');
  logoGrad.addColorStop(0.5, '#f9a8d4');
  logoGrad.addColorStop(1, '#67e8f9');
  ctx.shadowColor = 'rgba(56,189,248,0.35)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = logoGrad;
  ctx.fillText('CAPIT', WIDTH / 2, 270);
  ctx.restore();

  // Subtitle pill
  ctx.save();
  ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
  const pillW = Math.min(820, ctx.measureText(subtitle).width + 88);
  drawRoundedRect(ctx, WIDTH / 2 - pillW / 2, 345, pillW, 64, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(103,232,249,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle, WIDTH / 2, 378);
  ctx.restore();

  // Prominent @username ownership badge
  ctx.save();
  const ownerText = handle;
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  const ow = Math.min(760, ctx.measureText(ownerText).width + 80);
  drawRoundedRect(ctx, WIDTH / 2 - ow / 2, 1525, ow, 72, 36);
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ownerText, WIDTH / 2, 1562);
  ctx.restore();

  // Bottom CTA / site URL
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('https://capit.web.id', WIDTH / 2, 1650);
  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(203,213,225,0.85)';
  ctx.fillText('Main Gratis Mesin Capit 3D di Browser!', WIDTH / 2, 1696);
  ctx.restore();
}

function drawCurvedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  isTop: boolean
) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;

  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width + 3);
  const totalArc = widths.reduce((sum, w) => sum + w, 0) / radius;
  let angle = isTop ? -Math.PI / 2 - totalArc / 2 : Math.PI / 2 + totalArc / 2;

  for (let i = 0; i < chars.length; i++) {
    const step = widths[i] / radius;
    const charAngle = isTop ? angle + step / 2 : angle - step / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(charAngle) * radius, cy + Math.sin(charAngle) * radius);
    ctx.rotate(isTop ? charAngle + Math.PI / 2 : charAngle - Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    angle = isTop ? angle + step : angle - step;
  }
  ctx.restore();
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal membuat gambar share'));
    }, 'image/png');
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      if (lines.length === maxLines) {
        const prev = lines[lines.length - 1];
        lines[lines.length - 1] =
          ctx.measureText(`${prev}…`).width <= maxWidth
            ? `${prev}…`
            : `${prev.replace(/\s+\S*$/, '')}…`;
        return lines;
      }
      current = word;
    } else {
      current = test;
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

async function deliverSharePoster(
  blob: Blob,
  filename: string,
  title: string,
  text: string
): Promise<ShareResult> {
  const file = new File([blob], filename, { type: 'image/png' });

  // Copy text for easy Instagram Story link sticker paste
  try {
    await navigator.clipboard?.writeText(text);
  } catch {
    // ignore clipboard permission errors
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ title, text, files: [file] });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // fall through to download
    }
  }

  // Desktop / unsupported browser fallback: download PNG
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export async function shareMedallionPoster(opts: {
  item: CollectibleItem;
  username?: string | null;
  contextLabel?: string;
}): Promise<ShareResult> {
  const { item, username, contextLabel = 'KOLEKSI SAYA' } = opts;
  const cfg = TIER_CONFIG[item.tier];
  const handle = sanitizeHandle(username);
  const seriesName = getSeriesDisplayName(item.seriesId);
  const serialLabel = formatMedallionSerialLabel(item);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung');

  drawBackground(ctx, cfg.color);

  // Medallion center & geometry
  const cx = WIDTH / 2;
  const cy = 830;
  const outerR = 320;
  const ringR = 296;
  const artR = 220;

  // Drop shadow behind medallion
  ctx.save();
  ctx.shadowColor = cfg.glow;
  ctx.shadowBlur = 70;
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.restore();

  // Outer metallic rim
  const [r1, r2] = RIM_COLORS[item.tier];
  const rimGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
  rimGrad.addColorStop(0, r1);
  rimGrad.addColorStop(1, r2);
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fillStyle = rimGrad;
  ctx.fill();

  // Inner tier ring
  const [c1, c2, c3] = RING_COLORS[item.tier];
  const ringGrad = ctx.createLinearGradient(cx - ringR, cy - ringR, cx + ringR, cy + ringR);
  ringGrad.addColorStop(0, c1);
  ringGrad.addColorStop(0.5, c2);
  ringGrad.addColorStop(1, c3);
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();

  // Dashed outer ring
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, ringR - 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Center artwork
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, artR, 0, Math.PI * 2);
  ctx.clip();
  if (item.imageUrl) {
    const img = await loadImage(item.imageUrl);
    if (img) {
      ctx.drawImage(img, cx - artR, cy - artR, artR * 2, artR * 2);
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - artR, cy - artR, artR * 2, artR * 2);
    }
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - artR, cy - artR, artR * 2, artR * 2);
    ctx.font = '800 220px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = item.kind === 'letter' ? '#38bdf8' : '#ffffff';
    ctx.fillText(item.kind === 'letter' ? (item.letterValue ?? item.emoji) : item.emoji, cx, cy + 8);
  }
  ctx.restore();

  // Inner white ring stroke
  ctx.beginPath();
  ctx.arc(cx, cy, artR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Curved top & bottom text
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  drawCurvedText(ctx, item.name.toUpperCase(), cx, cy, 256, true);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  drawCurvedText(ctx, serialLabel, cx, cy, 256, false);

  // Subtle diagonal @username watermark over artwork & whole canvas
  drawDiagonalWatermark(ctx, handle);

  // Tier badge below medallion
  ctx.save();
  const badgeText = `${cfg.label.toUpperCase()}  •  ${seriesName.toUpperCase()}`;
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const bw = Math.min(820, ctx.measureText(badgeText).width + 72);
  drawRoundedRect(ctx, cx - bw / 2, 1215, bw, 58, 29);
  ctx.fillStyle = `${cfg.color}28`;
  ctx.fill();
  ctx.strokeStyle = cfg.color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, cx, 1245);
  ctx.restore();

  // Name & description
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 58px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(item.name, cx, 1345);

  ctx.font = '500 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  const lines = wrapTextLines(ctx, item.description, 900, 3);
  const descStartY = lines.length === 3 ? 1402 : 1418;
  lines.forEach((line, idx) => {
    ctx.fillText(line, cx, descStartY + idx * 38);
  });
  ctx.restore();

  drawHeaderAndFooter(ctx, contextLabel, handle);

  const blob = await canvasToBlob(canvas);
  const text = `🎉 ${handle} punya Medallion ${item.name} (${cfg.label} • ${seriesName}) di CAPIT! Coba capit juga di ${SITE_URL}`;
  return deliverSharePoster(blob, `capit-${item.id}.png`, `${item.name} — CAPIT`, text);
}

export async function shareAlbumProgressPoster(opts: {
  seriesName: string;
  unlocked: number;
  total: number;
  tierCounts: { SSR: number; SS: number; A: number; B: number };
  username?: string | null;
}): Promise<ShareResult> {
  const { seriesName, unlocked, total, tierCounts, username } = opts;
  const handle = sanitizeHandle(username);
  const pct = total > 0 ? Math.round((unlocked / total) * 100) : 0;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung');

  drawBackground(ctx, '#38bdf8');
  drawDiagonalWatermark(ctx, handle);

  const cx = WIDTH / 2;

  // Big progress circle
  const cy = 760;
  const r = 240;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 34;
  ctx.stroke();

  const pGrad = ctx.createLinearGradient(cx - r, cy, cx + r, cy);
  pGrad.addColorStop(0, '#f472b6');
  pGrad.addColorStop(0.5, '#a78bfa');
  pGrad.addColorStop(1, '#38bdf8');
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * pct) / 100);
  ctx.strokeStyle = pGrad;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 112px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${unlocked}/${total}`, cx, cy - 16);
  ctx.font = '700 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#67e8f9';
  ctx.fillText(`${pct}% TERBUKA`, cx, cy + 72);

  // Series title
  ctx.font = '700 54px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(seriesName, cx, 1110);

  // Tier breakdown chips (2x2 grid)
  const chips: [string, number, string][] = [
    ['TIER SSR', tierCounts.SSR, '#38bdf8'],
    ['TIER SS', tierCounts.SS, '#facc15'],
    ['TIER A', tierCounts.A, '#e2e8f0'],
    ['TIER B', tierCounts.B, '#d97706'],
  ];
  chips.forEach(([label, count, color], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = cx - 390 + col * 410;
    const y = 1190 + row * 145;
    drawRoundedRect(ctx, x, y, 370, 118, 28);
    ctx.fillStyle = 'rgba(15,23,42,0.8)';
    ctx.fill();
    ctx.strokeStyle = `${color}88`;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '800 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = color;
    ctx.fillText(label, x + 185, y + 38);
    ctx.font = '700 44px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${count}`, x + 185, y + 82);
  });

  drawHeaderAndFooter(ctx, 'ALBUM KOLEKSI SAYA', handle);

  const blob = await canvasToBlob(canvas);
  const text = `📚 Progres koleksi ${handle} di CAPIT (${seriesName}): ${unlocked}/${total} (${pct}%) terbuka! Bisa kalahkan koleksiku? ${SITE_URL}`;
  return deliverSharePoster(blob, `capit-album-${pct}pct.png`, 'Album Koleksi CAPIT', text);
}

export async function shareLeaderboardPoster(opts: {
  seriesName: string;
  rank: number;
  username: string;
  unlocked: number;
  total: number;
  ssr: number;
  ss: number;
  a: number;
  b: number;
}): Promise<ShareResult> {
  const { seriesName, rank, username, unlocked, total, ssr, ss, a, b } = opts;
  const handle = sanitizeHandle(username);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung');

  const accent = rank === 1 ? '#facc15' : rank === 2 ? '#e2e8f0' : rank === 3 ? '#d97706' : '#38bdf8';
  drawBackground(ctx, accent);
  drawDiagonalWatermark(ctx, handle);

  const cx = WIDTH / 2;
  const cy = 770;

  // Rank medallion
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 55;
  ctx.beginPath();
  ctx.arc(cx, cy, 220, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText('PERINGKAT', cx, cy - 82);
  ctx.font = '700 156px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`#${rank}`, cx, cy + 28);

  // Username & score
  ctx.font = '700 62px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(handle, cx, 1110);

  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${unlocked} / ${total} KOLEKSI`, cx, 1195);

  ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#bae6fd';
  ctx.fillText(seriesName, cx, 1255);

  // Breakdown line
  drawRoundedRect(ctx, cx - 390, 1320, 780, 110, 28);
  ctx.fillStyle = 'rgba(15,23,42,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const stats: [string, number, string][] = [
    ['SSR', ssr, '#38bdf8'],
    ['SS', ss, '#facc15'],
    ['A', a, '#e2e8f0'],
    ['B', b, '#d97706'],
  ];
  stats.forEach(([lbl, val, col], idx) => {
    const x = cx - 290 + idx * 193;
    ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = col;
    ctx.fillText(lbl, x, 1356);
    ctx.font = '700 38px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${val}`, x, 1398);
  });

  drawHeaderAndFooter(ctx, 'LEADERBOARD CAPIT', handle);

  const blob = await canvasToBlob(canvas);
  const text = `🏆 ${handle} ada di Peringkat #${rank} Leaderboard CAPIT (${seriesName}) dengan ${unlocked}/${total} koleksi! Bisa kalahkan aku? ${SITE_URL}`;
  return deliverSharePoster(blob, `capit-rank-${rank}.png`, `Peringkat #${rank} — CAPIT`, text);
}
