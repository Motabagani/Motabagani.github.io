// Rafeeq's brand palette, ported verbatim from the web app's design tokens
// (src/rafeeq/styles/index.js). Deep green surfaces, a mint accent, cream in
// light mode. These are the single source of truth for the native UI.

// 'black' is the dark theme on true black and neutral greys instead of green.
export type ThemeName = 'dark' | 'light' | 'black';
export const isDarkTheme = (s: ThemeName) => s !== 'light';

export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  bodyGlow: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  lineSoft: string;
  accent: string;
  accentInk: string;
  accentSoft: string;
  onAccent: string;
  stepDeep: string;
  stepDeepInk: string;
  coral: string;
  amber: string;
  amberSoft: string;
  red: string;
  redSoft: string;
  logoMark: string;
  logoMark2: string;
};

export const PALETTES: Record<ThemeName, Palette> = {
  dark: {
    bg: '#0F2A20',
    surface: '#16382B',
    surface2: '#1C4234',
    bodyGlow: '#1D4A39',
    ink: '#E9F2ED',
    inkSoft: '#A6BEB4',
    inkFaint: '#7B9488',
    line: '#2A4C3E',
    lineSoft: '#20402F',
    accent: '#2FD6B0',
    accentInk: '#8FF0D6',
    accentSoft: 'rgba(47,214,176,0.13)',
    onAccent: '#06231A',
    stepDeep: '#0F6B4F',
    stepDeepInk: '#CFF6EA',
    coral: '#E7998A',
    amber: '#E0B15C',
    amberSoft: 'rgba(224,177,92,0.14)',
    red: '#E38279',
    redSoft: 'rgba(227,130,121,0.15)',
    logoMark: '#2FD6B0',
    logoMark2: '#8FF0D6',
  },
  // Neutral black for the menus, cards and lines; the logo and the mint accent
  // stay as they are.
  black: {
    bg: '#000000',
    surface: '#121212',
    surface2: '#1C1C1E',
    bodyGlow: '#0A0A0A',
    ink: '#F2F2F2',
    inkSoft: '#ABABAB',
    inkFaint: '#7C7C7C',
    line: '#2C2C2E',
    lineSoft: '#1C1C1E',
    accent: '#2FD6B0',
    accentInk: '#8FF0D6',
    accentSoft: 'rgba(47,214,176,0.12)',
    onAccent: '#04140F',
    stepDeep: '#1C1C1E',
    stepDeepInk: '#F2F2F2',
    coral: '#E7998A',
    amber: '#E0B15C',
    amberSoft: 'rgba(224,177,92,0.14)',
    red: '#E38279',
    redSoft: 'rgba(227,130,121,0.15)',
    logoMark: '#2FD6B0',
    logoMark2: '#8FF0D6',
  },
  light: {
    bg: '#F3F1EA',
    surface: '#FFFFFF',
    surface2: '#F7F4EC',
    bodyGlow: '#FBFAF3',
    ink: '#132A20',
    inkSoft: '#4C5A52',
    inkFaint: '#8A968E',
    line: '#E3DFD4',
    lineSoft: '#ECE8DD',
    accent: '#0E7A58',
    accentInk: '#0A5239',
    accentSoft: '#E2F0E9',
    onAccent: '#FFFFFF',
    stepDeep: '#0A5239',
    stepDeepInk: '#FFFFFF',
    coral: '#C96A54',
    amber: '#9A6611',
    amberSoft: '#FAF0DA',
    red: '#A8362F',
    redSoft: '#F8E6E3',
    logoMark: '#0E7A58',
    logoMark2: '#2FA37E',
  },
};

// Spacing scale (pt). Keep it small and consistent.
export const SP = { xs: 6, sm: 10, md: 14, lg: 20, xl: 28, xxl: 40 } as const;

// Corner radii.
export const R = { sm: 12, md: 18, lg: 24, pill: 999 } as const;

// Type scale.
export const FS = {
  display: 34,
  title: 26,
  h2: 20,
  body: 16,
  sub: 14,
  cap: 12.5,
} as const;
