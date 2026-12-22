// Deterministic shape variant (0 = ornament, 1 = gift box, 2 = star) from capsule UID
export function getChristmasVariant(uid: string): 0 | 1 | 2 {
  let h = 0;
  for (let i = 0; i < uid.length; i += 1) {
    h = (h * 31 + uid.charCodeAt(i)) | 0;
  }
  return (Math.abs(h) % 3) as 0 | 1 | 2;
}

type EggSizeVariant = {
  tier: 'small' | 'medium' | 'large';
  scale: number;
  colliderRadius: number;
  label: string;
};

// Deterministic Archean egg size (small / medium / large) from capsule UID
export function getArcheanEggSize(uid: string): EggSizeVariant {
  let h = 0;
  for (let i = 0; i < uid.length; i += 1) {
    h = (h * 37 + uid.charCodeAt(i)) | 0;
  }
  const mod = Math.abs(h) % 3;
  if (mod === 0) return { tier: 'small', scale: 0.78, colliderRadius: 0.19, label: 'Telur Kecil' };
  if (mod === 2) return { tier: 'large', scale: 1.22, colliderRadius: 0.29, label: 'Telur Besar' };
  return { tier: 'medium', scale: 1.0, colliderRadius: 0.24, label: 'Telur' };
}
