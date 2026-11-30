export interface ColorZones {
  primary: string;
  headerBg: string;
  headings: string;
  badges: string;
}

export interface CuratedPalette {
  id: string;
  name: string;
  zones: ColorZones;
}

export const DEFAULT_COLOR_ZONES: ColorZones = {
  primary: '#1E3A5F',
  headerBg: '#1E3A5F',
  headings: '#1E3A5F',
  badges: '#0F5C6E',
};

export const CURATED_PALETTES: CuratedPalette[] = [
  {
    id: 'deep-slate-exec',
    name: 'Deep Slate Executive',
    zones: {
      primary: '#1E3A5F',
      headerBg: '#1E3A5F',
      headings: '#1E3A5F',
      badges: '#0F5C6E',
    },
  },
  {
    id: 'deep-teal-modern',
    name: 'Deep Teal Modern',
    zones: {
      primary: '#0F5C6E',
      headerBg: '#0F5C6E',
      headings: '#0F5C6E',
      badges: '#25B9C5',
    },
  },
  {
    id: 'europass-classic',
    name: 'Europass Official Blue',
    zones: {
      primary: '#0E4194',
      headerBg: '#0E4194',
      headings: '#0E4194',
      badges: '#1E3A5F',
    },
  },
  {
    id: 'forest-academic',
    name: 'Deep Forest Academic',
    zones: {
      primary: '#2B4C3F',
      headerBg: '#2B4C3F',
      headings: '#2B4C3F',
      badges: '#0F5C6E',
    },
  },
  {
    id: 'amber-slate-pro',
    name: 'Slate & Amber Accent',
    zones: {
      primary: '#1E3A5F',
      headerBg: '#243B53',
      headings: '#1E3A5F',
      badges: '#B46900',
    },
  },
  {
    id: 'nordic-graphite',
    name: 'Nordic Graphite',
    zones: {
      primary: '#2D3748',
      headerBg: '#1A202C',
      headings: '#2D3748',
      badges: '#0F5C6E',
    },
  },
];

export function isValidHexColor(value: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(value.trim());
}

export function normalizeHexInput(value: string): string | null {
  const cleaned = value.trim().replace(/^#/, '');
  if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9A-Fa-f]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [30, 58, 95];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const sRGB = channel / 255;
    return sRGB <= 0.03928 ? sRGB / 12.92 : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Computes WCAG 2.1 contrast ratio between two #RRGGBB hex colors (1.0 to 21.0).
 */
export function calcContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Picks optimal legible foreground text color (#FFFFFF or #141B24) for a background color.
 */
export function getReadableTextOnBg(bgHex: string): '#FFFFFF' | '#141B24' {
  const whiteRatio = calcContrastRatio(bgHex, '#FFFFFF');
  const darkRatio = calcContrastRatio(bgHex, '#141B24');
  return whiteRatio >= darkRatio ? '#FFFFFF' : '#141B24';
}

export interface ContrastAssessment {
  ratio: number;
  level: 'AAA' | 'AA' | 'Low';
  label: string;
  readableTextOnBg: '#FFFFFF' | '#141B24';
}

/**
 * Evaluates heading readability on white A4 paper (#FFFFFF).
 */
export function assessHeadingOnWhite(headingHex: string): ContrastAssessment {
  const ratio = calcContrastRatio(headingHex, '#FFFFFF');
  const level: ContrastAssessment['level'] =
    ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Low';
  return {
    ratio,
    level,
    label:
      level === 'AAA'
        ? 'Excellent contrast on A4 paper'
        : level === 'AA'
        ? 'WCAG AA legible on A4 paper'
        : 'Low contrast on white paper — consider darkening',
    readableTextOnBg: getReadableTextOnBg(headingHex),
  };
}

/**
 * Darkens a low-contrast hex color cleanly until it passes WCAG AA (>= 4.8:1) on white paper.
 */
export function ensureLegibleOnWhite(hex: string): string {
  if (calcContrastRatio(hex, '#FFFFFF') >= 4.8) return hex.toUpperCase();
  let [r, g, b] = hexToRgb(hex);
  for (let i = 0; i < 18; i += 1) {
    r = Math.max(12, Math.round(r * 0.86));
    g = Math.max(12, Math.round(g * 0.86));
    b = Math.max(12, Math.round(b * 0.86));
    const candidate = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    if (calcContrastRatio(candidate, '#FFFFFF') >= 4.8) {
      return candidate.toUpperCase();
    }
  }
  return '#1E3A5F';
}
