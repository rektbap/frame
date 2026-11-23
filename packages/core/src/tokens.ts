// MatReplay design tokens — brand kit v2 (dark-first). Raw values for cross-platform use.
//
// Canonical source: docs/brand-kit/frame-tokens.json (mirrored by the CSS
// variables in apps/web/src/app/globals.css). The web renders from those CSS
// variables; React Native / Expo has no CSS pipeline, so this module exposes the
// SAME values as a typed object a native theme can read directly. Keep it in
// sync with frame-tokens.json — same keys, same hex values.
//
// v2 is a dark-only app. Color is reserved for meaning: a belt-rank accent
// (`--frame-accent`, chosen by the signed-in user's belt), fixed semantic status,
// and the logo red (logo only). Marketing/auth surfaces use a fixed brand purple.

// Neutrals / brand surfaces (dark-first).
export const brand = {
  canvas: "#0B0F17",
  header: "#0D141F",
  surface: "#111827",
  surfaceRaised: "#172231",
  surfaceHover: "#1E2A3A",
  border: "#293545",
  borderStrong: "#3B4B60",
  text: "#F6F3EE",
  textSecondary: "#A4ADBD",
  textMuted: "#778496",
  link: "#89B4FF",
  logoRed: "#DE3144",
} as const;

// Marketing / public surfaces (landing, auth) — fixed brand purple accent,
// independent of any belt.
export const marketing = {
  purple: "#8B5CF6",
  purpleHover: "#A78BFA",
  purpleGlow: "#B794F6",
} as const;

// Fixed semantic colors — never belt-themed.
export const semantic = {
  success: "#26BB91",
  warning: "#E8AC56",
  danger: "#EE6B73",
  info: "#89B4FF",
} as const;

export type Belt = "white" | "blue" | "purple" | "brown" | "black";

// Per-belt accent and the legible on-accent text color. `unset` is the default
// before a belt is known. In the web, the signed-in shell sets `data-belt` and
// `--frame-accent` resolves accordingly; a native theme picks the accent from
// the user's belt the same way. Marketing surfaces use `marketing.purple`.
export const belts: Record<
  Belt | "unset",
  { accent: string; accentText: string }
> = {
  unset: { accent: "#7CA7FA", accentText: "#0B0F17" },
  white: { accent: "#ECEFF4", accentText: "#0B0F17" },
  blue: { accent: "#79A9FF", accentText: "#0B0F17" },
  purple: { accent: "#B38AF5", accentText: "#0B0F17" },
  brown: { accent: "#D49A6B", accentText: "#0B0F17" },
  black: { accent: "#EE6875", accentText: "#0B0F17" },
};

// Job status — fixed semantics mapped onto the brand kit (matches globals.css).
export const status = {
  uploaded: brand.textMuted,
  processing: semantic.info,
  completed: semantic.success,
  failed: semantic.danger,
} as const;

// Review confidence — honesty, not alarm (low is muted, never red).
export const confidence = {
  high: semantic.success,
  medium: semantic.warning,
  low: brand.textMuted,
} as const;

// Corner radii in points/px — vary by role.
export const radii = {
  control: 10,
  card: 14,
  large: 20,
  pill: 999,
} as const;

// 4-based spacing scale (dp/px).
export const space = [4, 8, 12, 16, 24, 32, 40, 48, 64, 80] as const;

export const typography = {
  family: "Inter",
  mono: "ui-monospace, SFMono-Regular, monospace",
  // Font size / line-height pairs in px.
  sizes: {
    display: { size: 40, lineHeight: 48 },
    h1: { size: 32, lineHeight: 40 },
    h2: { size: 24, lineHeight: 32 },
    h3: { size: 18, lineHeight: 26 },
    body: { size: 16, lineHeight: 24 },
    compact: { size: 14, lineHeight: 20 },
    caption: { size: 12, lineHeight: 16 },
  },
} as const;

export const shadow = {
  raised: "0 12px 30px rgba(0,0,0,.20)",
} as const;

export const motion = {
  quickMs: 120,
  normalMs: 180,
} as const;

export const breakpoints = {
  mobileMax: 639,
  tabletMin: 640,
  desktopMin: 1024,
} as const;

export const tokens = {
  brand,
  marketing,
  semantic,
  belts,
  status,
  confidence,
  radii,
  space,
  typography,
  shadow,
  motion,
  breakpoints,
} as const;
