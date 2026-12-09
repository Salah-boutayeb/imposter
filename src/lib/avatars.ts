export interface AvatarStyle {
  bg: string;
  text: string;
  ring: string;
  label: string;
}

export const AVATAR_PALETTE: AvatarStyle[] = [
  { bg: 'bg-[#E11D48]', text: 'text-white', ring: 'ring-[#E11D48]/40', label: 'Crimson' },
  { bg: 'bg-[#2563EB]', text: 'text-white', ring: 'ring-[#2563EB]/40', label: 'Cobalt' },
  { bg: 'bg-[#059669]', text: 'text-white', ring: 'ring-[#059669]/40', label: 'Emerald' },
  { bg: 'bg-[#D97706]', text: 'text-white', ring: 'ring-[#D97706]/40', label: 'Amber' },
  { bg: 'bg-[#7C3AED]', text: 'text-white', ring: 'ring-[#7C3AED]/40', label: 'Plum' },
  { bg: 'bg-[#0891B2]', text: 'text-white', ring: 'ring-[#0891B2]/40', label: 'Teal' },
  { bg: 'bg-[#EA580C]', text: 'text-white', ring: 'ring-[#EA580C]/40', label: 'Rust' },
  { bg: 'bg-[#475569]', text: 'text-white', ring: 'ring-[#475569]/40', label: 'Slate' },
];

export function getAvatarStyle(index: number): AvatarStyle {
  const safe = Math.abs(Math.floor(index || 0)) % AVATAR_PALETTE.length;
  return AVATAR_PALETTE[safe];
}

export function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
