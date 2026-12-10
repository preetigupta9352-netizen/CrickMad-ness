import type { IdStyle, ThemeSpec } from '../types';

export const CRICKET_ID_SUFFIX = '@Cricket.Lover@App';

export function cleanHandleToken(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9]/g, '');
  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export function buildCricketId(
  firstName: string,
  lastName: string,
  adjective: string,
  style: IdStyle = 'compact'
): string {
  const f = cleanHandleToken(firstName);
  const l = cleanHandleToken(lastName);
  const a = cleanHandleToken(adjective);

  if (!f && !l && !a) {
    return `YourAdjectiveName${CRICKET_ID_SUFFIX}`;
  }

  if (style === 'dotted') {
    const parts = [a, f, l].filter(Boolean);
    return `${parts.join('.')}${CRICKET_ID_SUFFIX}`;
  }

  return `${a}${f}${l}${CRICKET_ID_SUFFIX}`;
}

export function normalizeExternalCricketId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase().endsWith(CRICKET_ID_SUFFIX.toLowerCase())) {
    const stem = trimmed
      .slice(0, trimmed.length - CRICKET_ID_SUFFIX.length)
      .replace(/\s+/g, '');
    return `${stem}${CRICKET_ID_SUFFIX}`;
  }
  const stem = trimmed.replace(/@.*/g, '').replace(/[^a-zA-Z0-9._]/g, '');
  return stem ? `${stem}${CRICKET_ID_SUFFIX}` : '';
}

export function makeJoinCode(shortCode: string): string {
  const prefix = shortCode
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)
    .padEnd(2, 'X');
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${digits}`;
}

export function makeFriendRequestId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatOvers(legalBalls: number): string {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function getRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs / legalBalls) * 6).toFixed(2);
}

export function gradientCss(
  start: string,
  mid: string,
  end: string,
  angle = 130
): string {
  return `linear-gradient(${angle}deg, ${start} 0%, ${mid} 54%, ${end} 100%)`;
}

export const PRESET_THEMES: ThemeSpec[] = [
  {
    id: 'preset_vice_rose',
    name: 'Vice Rose',
    startColor: '#FF2E7E',
    midColor: '#FF5A5F',
    endColor: '#FF8547',
    angle: 130,
    isPreset: true,
  },
  {
    id: 'preset_leonida_sunset',
    name: 'Leonida Sunset',
    startColor: '#D9266F',
    midColor: '#FF5E3A',
    endColor: '#FFAA4C',
    angle: 125,
    isPreset: true,
  },
  {
    id: 'preset_shady_plum',
    name: 'Shady Plum',
    startColor: '#4B1D52',
    midColor: '#B8256A',
    endColor: '#FF6B35',
    angle: 135,
    isPreset: true,
  },
  {
    id: 'preset_floodlight_amber',
    name: 'Floodlight Amber',
    startColor: '#7C2323',
    midColor: '#D9532F',
    endColor: '#F5B041',
    angle: 130,
    isPreset: true,
  },
  {
    id: 'preset_midnight_dusk',
    name: 'Midnight Dusk',
    startColor: '#241436',
    midColor: '#6E2564',
    endColor: '#D9386B',
    angle: 140,
    isPreset: true,
  },
];

export const ADJECTIVE_SUGGESTIONS = [
  'Shady',
  'Blazing',
  'Clutch',
  'Savage',
  'Midnight',
  'Yorker',
  'Ruthless',
  'Turbo',
  'Velvet',
  'Silent',
  'Neon',
  'Fearless',
  'Phantom',
  'Lethal',
  'Wicked',
  'Royal',
];

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
