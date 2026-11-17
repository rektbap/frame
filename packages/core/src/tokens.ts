// Frame design tokens — raw values, exposed for cross-platform consumption.
//
// The web app renders from the semantic CSS variables in
// apps/web/src/app/globals.css (and swaps them for dark mode via a
// prefers-color-scheme media query). React Native / Expo has no CSS pipeline,
// so this module mirrors the SAME raw values as a plain TypeScript object that a
// native theme can read directly.
//
// Source of truth note: globals.css remains the web's source of truth; this
// file must be kept in sync with it — same semantic keys, same hex values.
// Color is reserved for meaning (belt rank, review confidence, job status, and
// one temporal "signal" accent), never decoration.

export const colorsLight = {
  // Neutrals — cool slate on chalk
  page: "#f2f4f6",
  surface: "#ffffff",
  surfaceSunken: "#ecf0f3",
  ink: "#141a21",
  secondary: "#596573",
  muted: "#8a94a0",
  line: "#e1e6eb",
  lineStrong: "#cbd2da",

  // Signal — the one temporal / interactive accent
  signal: "#1667e0",
  signalContrast: "#ffffff",

  // Confidence — honesty, not alarm (low is muted, never red)
  confidenceHigh: "#2e7d54",
  confidenceMedium: "#b07a1e",
  confidenceLow: "#6b7682",

  // Job status
  statusUploaded: "#6b7682",
  statusProcessing: "#1667e0",
  statusCompleted: "#2e7d54",
  statusFailed: "#c0392b",

  // Semantic
  success: "#2e7d54",
  warning: "#b07a1e",
  danger: "#c0392b",

  // Belt ranks — the sport's own color system
  beltWhite: "#d9dee3",
  beltBlue: "#2e5bd6",
  beltPurple: "#6b3fb8",
  beltBrown: "#7a4b2c",
  beltBlack: "#1a1e24",
  beltBlackBar: "#c33a3a",
} as const;

export const colorsDark: Record<ColorToken, string> = {
  page: "#0d131a",
  surface: "#141d26",
  surfaceSunken: "#0f171f",
  ink: "#e7ecf1",
  secondary: "#9aa7b4",
  muted: "#68747f",
  line: "#243040",
  lineStrong: "#32404f",

  signal: "#4d94ff",
  signalContrast: "#0d131a",

  confidenceHigh: "#4caf80",
  confidenceMedium: "#d6a24a",
  confidenceLow: "#8a94a0",

  statusUploaded: "#8a94a0",
  statusProcessing: "#4d94ff",
  statusCompleted: "#4caf80",
  statusFailed: "#e2685a",

  success: "#4caf80",
  warning: "#d6a24a",
  danger: "#e2685a",

  beltWhite: "#d9dee3",
  beltBlue: "#4d7bea",
  beltPurple: "#9166d6",
  beltBrown: "#a06b45",
  beltBlack: "#1b1f27",
  beltBlackBar: "#e2685a",
};

export type ColorToken = keyof typeof colorsLight;
export type ColorScheme = "light" | "dark";

export const colors: Record<ColorScheme, Record<ColorToken, string>> = {
  light: colorsLight,
  dark: colorsDark,
};

// Corner radii in points/px — vary by role, never one value on everything.
export const radii = {
  input: 6,
  control: 10,
  surface: 14,
  chip: 999,
} as const;

// Font family names. The web maps these to next/font via CSS variables; a
// native theme loads the same families (Archivo, IBM Plex) directly.
export const fonts = {
  display: "Archivo",
  sans: "IBM Plex Sans",
  mono: "IBM Plex Mono",
} as const;

export const tokens = { colors, radii, fonts } as const;
