# Frame — Design System

The visual identity for Frame. Tokens live in `src/app/globals.css` as semantic
CSS variables (the cross-platform source of truth) and map to Tailwind utilities
via `@theme inline`. A living reference renders at `/style-guide`.

## Direction: the review room

Frame is **film study for grapplers**. Its value is the freeze-frame — the
timestamped moment where a round turned. The identity centers on that: a calm,
precise analyst's tool where the **timecoded key moment is the hero** and
everything else stays quiet. Not a dashboard, not flashy — a place to study tape.

**Spend boldness in one place:** the timecode and the round timeline. Everything
around them is disciplined.

## Principles

1. **Review room, not dashboard.** Calm, high legibility, the key moment is the hero.
2. **Color means something.** The brand is near-monochrome slate. Color is reserved for belt rank, review confidence, job status, and one temporal signal — never decoration.
3. **Timecodes are first-class.** Monospace, prominent, and (soon) interactive — tap to seek.
4. **Sequence only where it's real.** The 3 key moments are a timeline, so they are numbered; nothing else pretends to be a sequence.
5. **Mobile-first, thumb-first.** Designed for phone upload and browsing; desktop is the roomy reading version. Native iOS/Android apps are planned, so tokens and the component vocabulary are kept portable.
6. **Quiet structure.** Hairline cool borders and spacing carry hierarchy; elevation is reserved for the one focal element.

## Color

Semantic tokens (see `globals.css` for exact light/dark hex). Reference via
Tailwind (`bg-surface`, `text-ink`, `border-line`, `text-secondary`,
`text-muted`, `text-signal`) or `var(--token)` directly for the specialized sets.

| Group | Tokens |
| --- | --- |
| Neutrals | `--page`, `--surface`, `--surface-sunken`, `--ink`, `--secondary`, `--muted`, `--line`, `--line-strong` |
| Signal (temporal) | `--signal`, `--signal-contrast` |
| Confidence | `--confidence-high` (green), `--confidence-medium` (amber), `--confidence-low` (muted slate — never red) |
| Status | `--status-uploaded`, `--status-processing`, `--status-completed`, `--status-failed` |
| Belt ranks | `--belt-white`, `--belt-blue`, `--belt-purple`, `--belt-brown`, `--belt-black` (+ `--belt-black-bar`) |

## Typography

Two voices, both available on Google Fonts and Expo (so they port to native).

- **Archivo** (`font-display`) — headings and titles. Weights 500/600/700, tight tracking at large sizes.
- **IBM Plex Sans** (`font-sans`, the body default) — UI and prose. Weights 400/500/600.
- **IBM Plex Mono** (`font-mono`) — **timecodes and durations only** (`00:40`, `2:30`). Content-driven tabular numerals, not decorative labels.

Type scale (sentence case always — no ALL-CAPS labels): titles 28/24, headings 18/16, body 15/14, caption 13, timecode 14–20 mono.

## Spacing & shape

- Spacing on a 4pt scale (4, 8, 12, 16, 20, 24, 32, 40, 56, 72). Touch targets ≥ 44pt.
- Radii vary by role: `--round-input` 6, `--round-control` 10, `--round-surface` 14, `--round-chip` 999. Never one radius on everything.
- Borders are hairline (`--line`); elevate only the focal element.

## Component vocabulary

Kept small and portable (each maps cleanly to a React Native component later):
surface, button (primary = ink / signal, secondary = outline), chip, input,
**belt chip**, **confidence indicator**, **status badge**, **timecode**,
**timeline**.

## What this replaces

The pre–design-system UI leaned on templated defaults that read as generated:
tracked-out `UPPERCASE` eyebrow labels, middle-dot meta strings (`A · B · C`),
monospace used loosely, tinted near-black (`zinc-900`) standing in for black, and
`←/→` glyphs in link text. The system removes these deliberately.

## Cross-platform

Tokens are raw, platform-agnostic values in one place. Web consumes them as CSS
variables now; the same values will seed a React Native theme for the native
apps. Keep the token layer free of Tailwind-only constructs.
