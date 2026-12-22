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

/**
 * CareerCanvas signature default accent zones:
 * - Sea Blue (#0F4E77) primary accent
 * - Soft Sea-Tint (#E3EFF6) header/sidebar surface with Coffee Grounds / Deep Slate ink
 * - Crisp Sea Blue (#0F4E77) section headings on white A4 paper
 * - Soft Matcha (#DCE6D4) skill & badge highlights with dark legible ink
 */
export const DEFAULT_COLOR_ZONES: ColorZones = {
  primary: '#0F4E77',
  headerBg: '#E3EFF6',
  headings: '#0F4E77',
  badges: '#DCE6D4',
};

/**
 * Curated CareerCanvas Light Accent Palettes — anchored by Sea Blue (#0F4E77),
 * Lemonade (#FBD271), Matcha (#89A377), Honey Drizzle (#E7BD8B), Soft Sky, and Warm Sand.
 */
export const CURATED_PALETTES: CuratedPalette[] = [
  {
    id: 'sea-blue-matcha',
    name: 'Sea Blue & Matcha',
    zones: {
      primary: '#0F4E77',
      headerBg: '#E3EFF6',
      headings: '#0F4E77',
      badges: '#DCE6D4',
    },
  },
  {
    id: 'lemonade-honey',
    name: 'Lemonade & Honey',
    zones: {
      primary: '#FBD271',
      headerBg: '#FEF6DF',
      headings: '#6B4214',
      badges: '#F5E4CC',
    },
  },
  {
    id: 'matcha-studio',
    name: 'Matcha Studio',
    zones: {
      primary: '#89A377',
      headerBg: '#E4EDE0',
      headings: '#2F4624',
      badges: '#DCE6D4',
    },
  },
  {
    id: 'honey-espresso',
    name: 'Honey & Coffee',
    zones: {
      primary: '#E7BD8B',
      headerBg: '#F6E8D6',
      headings: '#372516',
      badges: '#EED7B9',
    },
  },
  {
    id: 'soft-sky-studio',
    name: 'Soft Sky Studio',
    zones: {
      primary: '#BEE3F8',
      headerBg: '#DCEFFB',
      headings: '#0F4E77',
      badges: '#BEE3F8',
    },
  },
  {
    id: 'soft-mint-air',
    name: 'Soft Mint Fresh',
    zones: {
      primary: '#B8EAD9',
      headerBg: '#D6F5EB',
      headings: '#145343',
      badges: '#B8EAD9',
    },
  },
];

export const LIGHT_ACCENT_SWATCHES: Array<{
  name: string;
  hex: string;
  headerTint: string;
  headingInk: string;
  badgeTint: string;
}> = [
  {
    name: 'Sea Blue',
    hex: '#0F4E77',
    headerTint: '#E3EFF6',
    headingInk: '#0F4E77',
    badgeTint: '#DCE6D4',
  },
  {
    name: 'Matcha',
    hex: '#89A377',
    headerTint: '#E4EDE0',
    headingInk: '#2F4624',
    badgeTint: '#DCE6D4',
  },
  {
    name: 'Lemonade',
    hex: '#FBD271',
    headerTint: '#FEF6DF',
    headingInk: '#6B4214',
    badgeTint: '#FDE8AE',
  },
  {
    name: 'Honey Drizzle',
    hex: '#E7BD8B',
    headerTint: '#F6E8D6',
    headingInk: '#372516',
    badgeTint: '#EED7B9',
  },
  {
    name: 'Soft Sky',
    hex: '#BEE3F8',
    headerTint: '#DCEFFB',
    headingInk: '#0F4E77',
    badgeTint: '#BEE3F8',
  },
  {
    name: 'Soft Mint',
    hex: '#B8EAD9',
    headerTint: '#D6F5EB',
    headingInk: '#145343',
    badgeTint: '#B8EAD9',
  },
  {
    name: 'Warm Sand',
    hex: '#F2E2C4',
    headerTint: '#F6ECD8',
    headingInk: '#5C3D18',
    badgeTint: '#F2E2C4',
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
  if (clean.length !== 6) return [37, 185, 197];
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
 * Picks optimal high-contrast foreground text color (#0F172A dark slate or #FFFFFF)
 * for any swatch, badge, or header background.
 */
export function getReadableTextOnBg(bgHex: string): '#FFFFFF' | '#0F172A' {
  const whiteRatio = calcContrastRatio(bgHex, '#FFFFFF');
  const darkRatio = calcContrastRatio(bgHex, '#0F172A');
  return darkRatio >= whiteRatio ? '#0F172A' : '#FFFFFF';
}

export interface ContrastAssessment {
  ratio: number;
  level: 'AAA' | 'AA' | 'Low';
  label: string;
  readableTextOnBg: '#FFFFFF' | '#0F172A';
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
        : 'Light tint on white paper — use Auto-Fix for darker crisp ink',
    readableTextOnBg: getReadableTextOnBg(headingHex),
  };
}

/**
 * Gently deepens a light tint strictly for text/heading readability until it passes WCAG AA (>= 4.8:1) on white paper.
 */
export function ensureLegibleOnWhite(hex: string): string {
  if (calcContrastRatio(hex, '#FFFFFF') >= 4.8) return hex.toUpperCase();
  let [r, g, b] = hexToRgb(hex);
  for (let i = 0; i < 20; i += 1) {
    r = Math.max(15, Math.round(r * 0.85));
    g = Math.max(23, Math.round(g * 0.85));
    b = Math.max(42, Math.round(b * 0.85));
    const candidate = `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    if (calcContrastRatio(candidate, '#FFFFFF') >= 4.8) {
      return candidate.toUpperCase();
    }
  }
  return '#1E293B';
}

/**
 * Converts a chosen accent hex into a harmonious 4-zone light palette
 * (light header tint, crisp WCAG-legible heading ink, soft badge tint).
 */
export function buildLightZonesFromAccent(hex: string): ColorZones {
  const match = LIGHT_ACCENT_SWATCHES.find(
    (s) => s.hex.toLowerCase() === hex.toLowerCase()
  );
  if (match) {
    return {
      primary: match.hex,
      headerBg: match.headerTint,
      headings: match.headingInk,
      badges: match.badgeTint,
    };
  }
  const normalized = normalizeHexInput(hex) ?? '#25B9C5';
  const [r, g, b] = hexToRgb(normalized);
  // Mix 78% white for a soft light header/sidebar tint
  const tintR = Math.round(r * 0.24 + 255 * 0.76);
  const tintG = Math.round(g * 0.24 + 255 * 0.76);
  const tintB = Math.round(b * 0.24 + 255 * 0.76);
  const lightTint = `#${[tintR, tintG, tintB]
    .map((c) => Math.min(255, Math.max(0, c)).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();

  return {
    primary: normalized,
    headerBg: relativeLuminance(normalized) > 0.55 ? normalized : lightTint,
    headings: ensureLegibleOnWhite(normalized),
    badges: relativeLuminance(normalized) > 0.55 ? normalized : lightTint,
  };
}
