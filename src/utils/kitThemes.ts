import type { KitPatternId, ThemeSpec } from '../types';

export interface KitPatternMeta {
  id: KitPatternId;
  label: string;
  short: string;
  /** Returns layered CSS backgroundImage (overlay + linear-gradient) */
  overlayCss: () => string;
  backgroundSize?: string;
}

function svgUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg.trim())}")`;
}

const HEX_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="49" viewBox="0 0 28 49"><g fill="none" stroke="rgba(255,255,255,0.19)" stroke-width="1.2"><path d="M13.99 9.25l13 7.5v15l-13 7.5L1 31.75v-15l12.99-7.5zM3 17.9v12.7l10.99 6.34 11-6.35V17.9l-11-6.34L3 17.9z"/><path d="M0 15l12.98-7.5V0h-2v6.35L0 12.69v2.3zm0 18.5L12.98 41v8h-2v-6.85L0 35.81v-2.3zM15 0v7.5L27.99 15H28v-2.31h-.01L17 6.35V0h-2zm0 49v-8l12.99-7.5H28v2.31h-.01L17 42.15V49h-2z"/></g></svg>`
);

const CHEVRON_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24" viewBox="0 0 32 24"><path d="M0 16 L16 4 L32 16 L32 22 L16 10 L0 22 Z" fill="rgba(255,255,255,0.14)"/></svg>`
);

const DIAMOND_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path d="M12 0 L24 12 L12 24 L0 12 Z" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.2"/><path d="M12 5 L19 12 L12 19 L5 12 Z" fill="rgba(255,255,255,0.08)"/></svg>`
);

const LIGHTNING_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44"><path d="M25 2 L10 23 H21 L18 42 L34 19 H23 Z" fill="rgba(255,255,255,0.14)"/></svg>`
);

const CAMO_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><path d="M6 18 Q22 4 38 20 T68 18 Q74 36 52 40 T18 42 Z" fill="rgba(0,0,0,0.18)"/><path d="M0 58 Q24 44 44 60 T80 56 L80 78 L0 78 Z" fill="rgba(255,255,255,0.1)"/><circle cx="58" cy="26" r="10" fill="rgba(255,255,255,0.09)"/></svg>`
);

const WAVES_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="20" viewBox="0 0 48 20"><path d="M0 10 Q12 0 24 10 T48 10" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2"/><path d="M0 18 Q12 8 24 18 T48 18" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="1.5"/></svg>`
);

const STARS_SVG = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36"><path d="M18 4 L20.5 12.5 L29 15 L20.5 17.5 L18 26 L15.5 17.5 L7 15 L15.5 12.5 Z" fill="rgba(255,255,255,0.15)"/><circle cx="5" cy="5" r="1.4" fill="rgba(255,255,255,0.22)"/><circle cx="31" cy="30" r="1.4" fill="rgba(255,255,255,0.22)"/></svg>`
);

export const KIT_PATTERNS: KitPatternMeta[] = [
  { id: 'solid', label: 'Clean Gradient', short: 'Solid', overlayCss: () => '' },
  {
    id: 'stripes',
    label: 'Vertical Stripes',
    short: 'Stripes',
    overlayCss: () =>
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 10px, transparent 10px, transparent 22px)',
  },
  {
    id: 'diagonal',
    label: 'Turbo Slash',
    short: 'Slash',
    overlayCss: () =>
      'repeating-linear-gradient(-45deg, rgba(255,255,255,0.15) 0px, rgba(255,255,255,0.15) 8px, transparent 8px, transparent 20px)',
  },
  {
    id: 'pinstripes',
    label: 'Pro Pinstripes',
    short: 'Pins',
    overlayCss: () =>
      'repeating-linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, transparent 1.5px, transparent 11px)',
  },
  {
    id: 'chevrons',
    label: 'V-Chevron Armor',
    short: 'Chevron',
    overlayCss: () => CHEVRON_SVG,
    backgroundSize: '32px 24px, 100% 100%',
  },
  {
    id: 'hex',
    label: 'Cyber Hex Mesh',
    short: 'Hex',
    overlayCss: () => HEX_SVG,
    backgroundSize: '28px 49px, 100% 100%',
  },
  {
    id: 'diamonds',
    label: 'Diamond Argyle',
    short: 'Diamond',
    overlayCss: () => DIAMOND_SVG,
    backgroundSize: '24px 24px, 100% 100%',
  },
  {
    id: 'lightning',
    label: 'Volt Lightning',
    short: 'Volt',
    overlayCss: () => LIGHTNING_SVG,
    backgroundSize: '44px 44px, 100% 100%',
  },
  {
    id: 'camo',
    label: 'Night Turf Camo',
    short: 'Camo',
    overlayCss: () => CAMO_SVG,
    backgroundSize: '80px 80px, 100% 100%',
  },
  {
    id: 'waves',
    label: 'Heat Waves',
    short: 'Waves',
    overlayCss: () => WAVES_SVG,
    backgroundSize: '48px 20px, 100% 100%',
  },
  {
    id: 'halftone',
    label: 'Stadium Dots',
    short: 'Dots',
    overlayCss: () =>
      'radial-gradient(circle, rgba(255,255,255,0.22) 1.6px, transparent 1.7px)',
    backgroundSize: '12px 12px, 100% 100%',
  },
  {
    id: 'stars',
    label: 'Champion Stars',
    short: 'Stars',
    overlayCss: () => STARS_SVG,
    backgroundSize: '36px 36px, 100% 100%',
  },
];

export const VALID_KIT_PATTERN_IDS: KitPatternId[] = KIT_PATTERNS.map((p) => p.id);

export function kitBackgroundStyle(
  start: string,
  mid: string,
  end: string,
  angle = 130,
  pattern: KitPatternId = 'solid'
): { backgroundImage: string; backgroundSize?: string } {
  const base = `linear-gradient(${angle}deg, ${start} 0%, ${mid} 54%, ${end} 100%)`;
  const meta = KIT_PATTERNS.find((p) => p.id === pattern);
  const overlay = meta?.overlayCss() ?? '';
  if (!overlay) {
    return { backgroundImage: base };
  }
  return {
    backgroundImage: `${overlay}, ${base}`,
    ...(meta?.backgroundSize ? { backgroundSize: meta.backgroundSize } : {}),
  };
}

interface PaletteSeed {
  name: string;
  start: string;
  mid: string;
  end: string;
  angle: number;
}

interface FamilySeed {
  category: string;
  palettes: PaletteSeed[];
}

/**
 * 15 curated cricket kit families × 6 distinct 3-stop palettes = 90 base colorways.
 * 90 colorways × 12 kit patterns = 1,080 unique named kit themes!
 */
const KIT_FAMILIES: FamilySeed[] = [
  {
    category: 'Vice Neon',
    palettes: [
      { name: 'Vice Rose', start: '#FF2E7E', mid: '#FF5A5F', end: '#FF8547', angle: 130 },
      { name: 'Pinksh Glow', start: '#FF1493', mid: '#FF4DC4', end: '#8A2EFF', angle: 135 },
      { name: 'Miami Dusk', start: '#E100FF', mid: '#7F00FF', end: '#00C9FF', angle: 125 },
      { name: 'Neon Magenta', start: '#F72585', mid: '#B5179E', end: '#3A0CA3', angle: 140 },
      { name: 'Arcade Pulse', start: '#FF006E', mid: '#8338EC', end: '#3A86FF', angle: 120 },
      { name: 'Hot Coral', start: '#FF3366', mid: '#FF6B6B', end: '#FFD166', angle: 132 },
    ],
  },
  {
    category: 'IPL Fire',
    palettes: [
      { name: 'Mumbai Surge', start: '#003B8E', mid: '#0066CC', end: '#FFB703', angle: 135 },
      { name: 'Chennai Crown', start: '#F59E0B', mid: '#FACC15', end: '#1D4ED8', angle: 125 },
      { name: 'Bengaluru Bold', start: '#7F1D1D', mid: '#DC2626', end: '#18181B', angle: 140 },
      { name: 'Kolkata Knight', start: '#2E1065', mid: '#5B21B6', end: '#EAB308', angle: 130 },
      { name: 'Hyderabad Sun', start: '#9A3412', mid: '#F97316', end: '#1C1917', angle: 135 },
      { name: 'Jaipur Royal', start: '#DB2777', mid: '#EC4899', end: '#1E3A8A', angle: 128 },
    ],
  },
  {
    category: 'UP & India',
    palettes: [
      { name: 'Meerut Blaze', start: '#FF2E7E', mid: '#FF6B35', end: '#FFB156', angle: 135 },
      { name: 'Ghaziabad Storm', start: '#4C1D95', mid: '#8A2EFF', end: '#FF4DC4', angle: 130 },
      { name: 'UP Warrior', start: '#1E3A8A', mid: '#7C3AED', end: '#F59E0B', angle: 125 },
      { name: 'Lucknow Giant', start: '#0284C7', mid: '#0EA5E9', end: '#F97316', angle: 135 },
      { name: 'Team Blue', start: '#0B3D91', mid: '#1D63DC', end: '#FF6B00', angle: 140 },
      { name: 'Tricolor Flash', start: '#FF6B00', mid: '#1D4ED8', end: '#15803D', angle: 120 },
    ],
  },
  {
    category: 'Midnight Turf',
    palettes: [
      { name: 'Midnight Dusk', start: '#241436', mid: '#6E2564', end: '#D9386B', angle: 140 },
      { name: 'Rooftop Violet', start: '#140B29', mid: '#4A1D96', end: '#EC4899', angle: 135 },
      { name: 'Night Pitch', start: '#0F172A', mid: '#1E293B', end: '#10B981', angle: 130 },
      { name: 'Floodlight Fog', start: '#111827', mid: '#3730A3', end: '#38BDF8', angle: 145 },
      { name: 'Afterhours', start: '#180B24', mid: '#701A75', end: '#F43F5E', angle: 125 },
      { name: 'Shadow Six', start: '#09090B', mid: '#27272A', end: '#A855F7', angle: 138 },
    ],
  },
  {
    category: 'Royal Heritage',
    palettes: [
      { name: 'Imperial Gold', start: '#1C1917', mid: '#78350F', end: '#FACC15', angle: 135 },
      { name: 'Velvet Plum', start: '#4B1D52', mid: '#B8256A', end: '#FF6B35', angle: 135 },
      { name: 'Maharaja Silk', start: '#450A0A', mid: '#991B1B', end: '#F59E0B', angle: 130 },
      { name: 'Crown Sapphire', start: '#0C1445', mid: '#1E40AF', end: '#D4AF37', angle: 140 },
      { name: 'Emerald Regent', start: '#022C22', mid: '#065F46', end: '#FBBF24', angle: 128 },
      { name: 'Obsidian Crest', start: '#18181B', mid: '#3F3F46', end: '#EAB308', angle: 122 },
    ],
  },
  {
    category: 'Cyber Volt',
    palettes: [
      { name: 'Volt Acid', start: '#090D16', mid: '#00C896', end: '#C8FF00', angle: 130 },
      { name: 'Matrix Cyan', start: '#020617', mid: '#0891B2', end: '#22D3EE', angle: 135 },
      { name: 'Laser Grid', start: '#1A0536', mid: '#00F5D4', end: '#7B2CBF', angle: 120 },
      { name: 'Hyper Lime', start: '#064E3B', mid: '#16A34A', end: '#A3E635', angle: 140 },
      { name: 'Tron Runner', start: '#030712', mid: '#2563EB', end: '#06B6D4', angle: 125 },
      { name: 'Plasma Core', start: '#3B0764', mid: '#EC4899', end: '#22D3EE', angle: 132 },
    ],
  },
  {
    category: 'Solar Flare',
    palettes: [
      { name: 'Leonida Sunset', start: '#D9266F', mid: '#FF5E3A', end: '#FFAA4C', angle: 125 },
      { name: 'Floodlight Amber', start: '#7C2323', mid: '#D9532F', end: '#F5B041', angle: 130 },
      { name: 'Inferno Over', start: '#450A0A', mid: '#EA580C', end: '#FDE047', angle: 138 },
      { name: 'Copper Heat', start: '#431407', mid: '#C2410C', end: '#FDBA74', angle: 122 },
      { name: 'Magma Core', start: '#7F1D1D', mid: '#EF4444', end: '#FB923C', angle: 142 },
      { name: 'Tangerine Rush', start: '#BE123C', mid: '#F97316', end: '#FACC15', angle: 134 },
    ],
  },
  {
    category: 'Arctic Ice',
    palettes: [
      { name: 'Glacier Mint', start: '#0F172A', mid: '#0284C7', end: '#67E8F9', angle: 130 },
      { name: 'Frostbite', start: '#1E293B', mid: '#60A5FA', end: '#E0F2FE', angle: 140 },
      { name: 'Polar Aurora', start: '#0F172A', mid: '#2DD4BF', end: '#818CF8', angle: 125 },
      { name: 'Ice Breaker', start: '#082F49', mid: '#0EA5E9', end: '#BAE6FD', angle: 135 },
      { name: 'Silver Chill', start: '#1E293B', mid: '#64748B', end: '#CBD5E1', angle: 120 },
      { name: 'Cryo Violet', start: '#1E1B4B', mid: '#6366F1', end: '#38BDF8', angle: 132 },
    ],
  },
  {
    category: 'Toxic Venom',
    palettes: [
      { name: 'Venom Strike', start: '#052E16', mid: '#22C55E', end: '#BEF264', angle: 135 },
      { name: 'Acid Viper', start: '#1A2E05', mid: '#65A30D', end: '#D9F99D', angle: 130 },
      { name: 'Biohazard', start: '#09090B', mid: '#16A34A', end: '#FACC15', angle: 140 },
      { name: 'Cobra Fang', start: '#1E1B4B', mid: '#10B981', end: '#A3E635', angle: 125 },
      { name: 'Nuclear Moss', start: '#064E3B', mid: '#14B8A6', end: '#84CC16', angle: 128 },
      { name: 'Slime Flash', start: '#0B132B', mid: '#3A506B', end: '#5BC0BE', angle: 136 },
    ],
  },
  {
    category: 'Crimson Fury',
    palettes: [
      { name: 'Blood Moon', start: '#2B0404', mid: '#991B1B', end: '#F87171', angle: 135 },
      { name: 'Cherry Bomb', start: '#4C0519', mid: '#E11D48', end: '#FB7185', angle: 130 },
      { name: 'Ruby Yorker', start: '#3B0712', mid: '#BE123C', end: '#F43F5E', angle: 140 },
      { name: 'Scarlet Pace', start: '#7F1D1D', mid: '#DC2626', end: '#F97316', angle: 125 },
      { name: 'Garnet Heat', start: '#1F0A14', mid: '#881337', end: '#E11D48', angle: 122 },
      { name: 'Red Leather', start: '#450A0A', mid: '#B91C1C', end: '#FCA5A5', angle: 138 },
    ],
  },
  {
    category: 'Emerald Pitch',
    palettes: [
      { name: 'Turf Legend', start: '#022C22', mid: '#059669', end: '#34D399', angle: 135 },
      { name: 'Baggy Green', start: '#052E16', mid: '#15803D', end: '#FACC15', angle: 130 },
      { name: 'Proteas Jade', start: '#064E3B', mid: '#0D9488', end: '#FDE047', angle: 140 },
      { name: 'Shaheen Mint', start: '#052E16', mid: '#16A34A', end: '#4ADE80', angle: 125 },
      { name: 'Forest Outfield', start: '#14532D', mid: '#166534', end: '#86EFAC', angle: 120 },
      { name: 'Jungle Spin', start: '#042F2E', mid: '#0F766E', end: '#2DD4BF', angle: 132 },
    ],
  },
  {
    category: 'Sakura Pink',
    palettes: [
      { name: 'Sakura Drift', start: '#831843', mid: '#EC4899', end: '#FBCFE8', angle: 130 },
      { name: 'Bubblegum Six', start: '#9D174D', mid: '#F472B6', end: '#C084FC', angle: 135 },
      { name: 'Flamingo Club', start: '#BE185D', mid: '#FF4DC4', end: '#FF9EBB', angle: 125 },
      { name: 'Rose Quartz', start: '#4C0519', mid: '#DB2777', end: '#FDE68A', angle: 140 },
      { name: 'Candy Riot', start: '#701A75', mid: '#E879F9', end: '#FB7185', angle: 128 },
      { name: 'Peach Blossom', start: '#9F1239', mid: '#FB7185', end: '#FDBA74', angle: 134 },
    ],
  },
  {
    category: 'Ocean Storm',
    palettes: [
      { name: 'Deep Pacific', start: '#082F49', mid: '#0369A1', end: '#38BDF8', angle: 135 },
      { name: 'Tsunami Wave', start: '#042F2E', mid: '#0284C7', end: '#2DD4BF', angle: 130 },
      { name: 'Cobalt Thunder', start: '#172554', mid: '#1D4ED8', end: '#60A5FA', angle: 140 },
      { name: 'Kraken Ink', start: '#020617', mid: '#1E3A8A', end: '#7C3AED', angle: 125 },
      { name: 'Lagoon Breeze', start: '#134E4A', mid: '#0EA5E9', end: '#A5F3FC', angle: 122 },
      { name: 'Marina Night', start: '#0F172A', mid: '#2563EB', end: '#EC4899', angle: 138 },
    ],
  },
  {
    category: 'Carbon Stealth',
    palettes: [
      { name: 'Black Caps', start: '#09090B', mid: '#18181B', end: '#52525B', angle: 135 },
      { name: 'Stealth Pink', start: '#09090B', mid: '#27272A', end: '#FF2E7E', angle: 130 },
      { name: 'Stealth Gold', start: '#0C0A09', mid: '#292524', end: '#F59E0B', angle: 140 },
      { name: 'Stealth Cyan', start: '#020617', mid: '#1E293B', end: '#06B6D4', angle: 125 },
      { name: 'Stealth Lime', start: '#09090B', mid: '#1F2937', end: '#84CC16', angle: 128 },
      { name: 'Stealth Crimson', start: '#09090B', mid: '#27272A', end: '#EF4444', angle: 132 },
    ],
  },
  {
    category: 'Champion Trophy',
    palettes: [
      { name: 'World Cup Gold', start: '#78350F', mid: '#D97706', end: '#FEF08A', angle: 130 },
      { name: 'Platinum MVP', start: '#334155', mid: '#94A3B8', end: '#F8FAFC', angle: 135 },
      { name: 'Bronze Titan', start: '#451A03', mid: '#B45309', end: '#FDBA74', angle: 125 },
      { name: 'Rose Gold Pro', start: '#881337', mid: '#E11D48', end: '#FDE68A', angle: 140 },
      { name: 'Legend Aura', start: '#3B0764', mid: '#D97706', end: '#FDE047', angle: 132 },
      { name: 'Diamond Final', start: '#1E1B4B', mid: '#38BDF8', end: '#F0ABFC', angle: 128 },
    ],
  },
];

export const KIT_CATEGORIES: string[] = KIT_FAMILIES.map((f) => f.category);

function buildCatalog(): ThemeSpec[] {
  const list: ThemeSpec[] = [];
  let idx = 1;
  for (const family of KIT_FAMILIES) {
    for (const pal of family.palettes) {
      for (const pat of KIT_PATTERNS) {
        const id = `kit_${String(idx).padStart(4, '0')}`;
        const label = pat.id === 'solid' ? pal.name : `${pal.name} · ${pat.short}`;
        list.push({
          id,
          name: label.slice(0, 40),
          startColor: pal.start,
          midColor: pal.mid,
          endColor: pal.end,
          angle: pal.angle,
          pattern: pat.id,
          category: family.category,
          isPreset: true,
        });
        idx += 1;
      }
    }
  }
  return list;
}

/** 1,080 unique named cricket kit themes & patterns */
export const KIT_THEME_CATALOG: ThemeSpec[] = buildCatalog();

export function randomHexColor(): string {
  const n = Math.floor(Math.random() * 0xffffff);
  return `#${n.toString(16).padStart(6, '0').toUpperCase()}`;
}
