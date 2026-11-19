# FRAME — Visual style guide v1.0

## 1. Logo
**Selected concept, v1 vector draft:** 2A.3 Bold Knot — vector in `assets/logo/frame-mark.svg`.

### Color
- Ribbon: warm ivory `#F6F3EE`
- Black-belt rank tab: `#DE3144`
- Dark canvas behind the mark: `#0B0F17`
- Light version: ink `#111827` ribbons; preserve red rank tab.

### Clear space and scale
- Minimum clear space on all sides: **0.25× symbol height**; for a lockup, use at least **0.5× the wordmark cap height** around it.
- Do not crop the ribbon or place other UI glyphs within the clear-space zone.
- Minimum digital symbol size: **24 CSS px wide** for familiar brand contexts; prefer **32px+**. At 16px favicon size, evaluate manually; if needed use a simplified 1-color raster export.
- Normal nav logo height: 30–34px for the mark; wordmark optical height 22–26px.
- Maintain source aspect ratio; never stretch/rotate/recolor dynamically.

### Don't
No gradients/textures inside the icon; no frame box around the symbol; no user-belt-colored logo; no shadows or glow on mark; no logo in semantic status colors.

## 2. Core palette

| Token | Hex | Role |
| --- | --- | --- |
| `--frame-bg` | `#0B0F17` | Page canvas |
| `--frame-header` | `#0D141F` | Top navigation |
| `--frame-surface` | `#111827` | Cards/panels |
| `--frame-surface-raised` | `#172231` | Active cards, popovers, priority panels |
| `--frame-surface-hover` | `#1E2A3A` | Hover states |
| `--frame-border` | `#293545` | Default separators, outlines |
| `--frame-border-strong` | `#3B4B60` | Interactive outlines |
| `--frame-text` | `#F6F3EE` | Headings/body (warm ivory) |
| `--frame-text-secondary` | `#A4ADBD` | Metadata |
| `--frame-text-muted` | `#778496` | Captions / disabled (test contrast contextually) |
| `--frame-link` | `#89B4FF` | Text links, always consistent |
| `--frame-logo-red` | `#DE3144` | Logo mark ONLY / intentional editorial art |

### Functional status colors (fixed, NOT affected by belt)
- Success `#26BB91`; warning `#E8AC56`; danger `#EE6B73`; informational `#89B4FF`.
- Always use text + icon with statuses. Never convey meaning through color alone.
- The red logo tab is not the error color; don't use it to label failures.

## 3. Belt-dependent personalization
Set the theme based on a **profile setting**, not on a guessed belt from the video. This is a feature design specification only: if Settings already persists belt level, reuse it; otherwise implement the smallest profile-backed setting, not a new personalization backend.

| User belt | UI accent (`--frame-accent`) | On-accent text |
| --- | --- | --- |
| Unset (default) | `#7CA7FA` | `#0B0F17` |
| White | `#ECEFF4` | `#0B0F17` |
| Blue | `#79A9FF` | `#0B0F17` |
| Purple | `#B38AF5` | `#0B0F17` |
| Brown | `#D49A6B` | `#0B0F17` |
| Black | `#EE6875` | `#0B0F17` |

**Black belt note:** UI uses a brighter red-rank-tab accent because literal black would vanish against the canvas. The user's badge should still show a tiny black belt + red rank bar, and explicit “Black belt” text.

Use the belt accent on: **primary CTA, active nav underline, selected timeline marker, selected report tab, focus-ring outline, and the border of the priority-focus panel**. Limit accent to ~5–10% of visible area.

Do **not** recolor the entire background, brand logo, success/error states, secondary text, or all video thumbnails. Don't derive a person's rank from AI content. Keep the selected belt consistent between pages.

## 4. Typography
**UI family:** Inter, with system sans fallback. Use `next/font` or approved package import in the repo. Do not embed or distribute font binaries in the asset kit.

| Role | Size / line | Weight |
| --- | --- | --- |
| Display / marketing | 40 / 48 px | 700 |
| Page H1 | 32 / 40 px | 700 |
| Section H2 | 24 / 32 px | 650–700 |
| Card H3 | 18 / 26 px | 600 |
| Body | 16 / 24 px | 400 |
| Compact UI | 14 / 20 px | 400–600 |
| Caption/timecode | 12 / 16 px | 500 |

Timecodes use tabular figures (`font-variant-numeric: tabular-nums`) and optional system monospace. Sentence case for UI; avoid wide-tracked ALL CAPS except tiny section-eyebrow labels.

## 5. Layout and spacing
- 4px base grid: 4 / 8 / 12 / 16 / 24 / 32 / 40 / 48 / 64 / 80.
- Desktop content max width: **1240px**. Normal reading blocks should be narrower (~1100px).
- Desktop header: 72px tall. Mobile header: 64px.
- Desktop page horizontal padding: 32–40px; mobile: 16–20px.
- Card radius 14px; control radius 10px; prominent panel radius 20px; pills fully rounded.
- Border generally 1px; do not use loud drop shadows on every card. Raised surfaces use low-key shadow only when truly overlaid.
- Desktop 12-column grid. Tablet 8 columns; mobile 4 columns.
- Breakpoints: mobile <640px; tablet 640–1023px; desktop ≥1024px.

## 6. Graphics and imagery
**Film Room cues:** timeline markers, thin rails, timecodes, clip thumbnails, precise section dividers.
**Tatami cues:** warm ivory typography, rare 1px belt-stripe details, restrained woven texture in marketing hero images only (never under long report text).

Never place decorative textures behind report content. Prefer the user's real uploaded video for roll imagery. Avoid stock BJJ action photos that imply the user is in them.

## 7. Interaction
- Primary CTA filled with belt accent and dark text. Secondary CTA dark with light border. Destructive CTA outlined/filled danger as appropriate.
- Hover: slightly lift contrast, not scale wildly. Focus: highly visible 2px accent outline with offset.
- 120–180ms transitions; respect reduced-motion preferences.
- Accessible target: minimum ~44×44px for touch controls.
- Keyboard accessible timeline and insight links; timestamp buttons must seek video and expose an accessible label.
- Don't hide safety / uncertainty caveats behind collapsed sections by default.

## 8. Brand composition
Aim for **90% calm UI, 10% distinctive BJJ identity**. Your viewer and technical observations are the hero; the logo and accent support them.
