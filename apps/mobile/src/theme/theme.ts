// Native theme derived entirely from the shared brand-kit v2 tokens in
// @frame/core. Nothing here hardcodes a color, radius, or size — they all come
// from the same source the web app mirrors (docs/brand-kit/frame-tokens.json),
// so web and mobile stay in sync. MatReplay is a dark-only app.
import {
  belts,
  brand,
  confidence,
  marketing,
  motion,
  radii,
  semantic,
  space,
  status,
  typography,
  type Belt,
} from "@frame/core/tokens";

export type BeltSelection = Belt | "unset";

// React Native has no CSS weight -> file mapping: each weight is its own loaded
// font face. These names match the faces loaded from @expo-google-fonts/inter
// in app/_layout.tsx, and correspond to tokens.typography.family ("Inter").
export const fontFamily = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

export type TypographyVariant = keyof typeof typography.sizes;

// Build a ready-to-spread RN text style for a token type size.
export function textStyle(
  variant: TypographyVariant,
  family: keyof typeof fontFamily = "regular",
) {
  const { size, lineHeight } = typography.sizes[variant];
  return {
    fontFamily: fontFamily[family],
    fontSize: size,
    lineHeight,
  } as const;
}

// The full theme is a function of the active belt: surfaces/text/semantics are
// fixed, the accent swaps with belt rank (default `unset`).
export function buildTheme(belt: BeltSelection) {
  const { accent, accentText } = belts[belt];
  return {
    belt,
    colors: {
      ...brand,
      accent,
      accentText,
      marketing,
      semantic,
      status,
      confidence,
    },
    radii,
    space,
    typography,
    motion,
    fontFamily,
  } as const;
}

export type Theme = ReturnType<typeof buildTheme>;
