# MatReplay — Design system

The visual identity is the **MatReplay brand kit v2** (Film Room × Tatami Editorial,
dark-first): raw, physically credible BJJ photography outside the app; calm, exact
data structures inside it. The kit is unchanged by the 2026-11-19 rename from Frame;
its archived spec files under [`docs/brand-kit/`](docs/brand-kit/) still carry the
legacy `Frame`/`frame-tokens` names and are left as historical record:

- `01-BRAND-BRIEF.md` — concept, positioning, personality
- `02-VISUAL-STYLEGUIDE.md` — palette, belt theming, typography, spacing, logo rules
- `03-COMPONENT-SPECS.md` — component library specifications
- `04-SCREEN-BLUEPRINTS.md` — per-route layout contracts
- `06-ART-DIRECTION-REVISION.md` — the photography layer + image-placement rules
- `07-LANDING-PAGE-REQUIRED-SPEC.md` — mandatory landing hero/responsive spec
- `08-PRODUCT-SCREEN-REFINEMENT.md` — dashboard/upload/settings/auth/report refinements
- `ASSET-CREDITS.md` — provenance of the supplied imagery
- `frame-tokens.css` / `frame-tokens.json` — the canonical token values

The raw kit (heavy preview/source art) lives outside version control in
`frame-brand-kit-v2/` (gitignored); the distilled specs above are the in-repo copy.

## How it's wired in the app

- **Tokens** live in `apps/web/src/app/globals.css` as `--frame-*` CSS variables
  (dark-only). Our semantic names (`--page`, `--surface`, `--ink`, `--line`,
  `--signal`, …) map onto them, and `@theme inline` exposes Tailwind utilities
  (`bg-surface`, `text-ink`, `text-secondary`, …).
- **Two accent scopes, one variable** (`--frame-accent`):
  - **Authenticated UI** → set per user by `data-belt` on the signed-in shell
    (`apps/web/src/app/(app)/layout.tsx`), driven by the profile `belt_level`.
    Unset defaults to `#7ca7fa`.
  - **Public marketing** (landing + login/signup/forgot/reset) → wrapped in
    `data-scope="marketing"`, which resolves `--frame-accent` to brand purple
    (`--frame-purple`). Every CTA flips to purple with no per-component change.
  - Accent is reserved for primary CTAs, the active nav underline, the active
    timeline marker, focus rings, the priority-focus panel border, and the
    training-focus highlight. Status/confidence colors are fixed, never themed.
- **Photography & patterns** live in `apps/web/public/brand/`: hero crops,
  `grip-detail`, `editorial-roll-preview`, and the SVG patterns (`gi-weave`,
  `tatami-grid`, `belt-stripe`, `roll-placeholder`, `insight-brackets`). They are
  AI-generated *marketing illustration* — never presented as real customer footage
  and never used as user roll thumbnails.
- **Type**: Inter via `next/font`.
- **Logo**: the supplied belt-knot SVGs in `apps/web/public/brand/` (used verbatim —
  never redrawn or recolored by belt) via `components/brand/FrameMark`.

## Rules carried from the kit

- Dark-first; ~90% calm UI, ~10% BJJ identity.
- The logo is the knot only — fixed ivory/red, never recolored by belt.
- Never fabricate roll thumbnails, scores, or insights. No stored posters exist, so
  rolls without a real frame use `roll-placeholder.svg`.
- Never place decorative texture behind report content.
- Never convey meaning by color alone; keep focus rings, 44px targets, keyboard
  access, and reduced-motion support.

## Cross-platform

Platform-agnostic tokens and the component vocabulary are kept in `@frame/core`
where possible, so the planned Expo app can share them (see
`docs/mobile-app-plan.md`).
