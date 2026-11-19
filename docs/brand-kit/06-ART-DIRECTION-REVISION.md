# FRAME — Art direction revision v2.0

## The diagnosis
The first redesign correctly adopted dark surfaces, typography, knot SVG and accent tokens, but the screens remain generic because the first brief lacked actual photography and required image-placement instructions. It used the brand as decoration on a standard app, not as the organizing visual language.

## Mandatory visual concept
**A dedicated BJJ film room.** Raw, physically credible BJJ details meet the precision of sports-film analysis. Contrasts: kinetic editorial photography outside the app; calm, exact data structures inside the app. The brand should feel made by people who train rather than a fintech dashboard painted purple.

## Visual pillars
1. **The exchange:** show real body contact, cloth tension, leverages, grips, guards and scrambles. Avoid distant posed fighters, silhouettes, stock gym poses and UFC octagons.
2. **The replay:** meaningful timecodes, single-action timeline markers, video stills and film strips. Their function comes before ornament.
3. **The craft:** tatami seams, pearl-weave gi fabric, rank-tab red. Use textures locally and lightly, *never* noise behind critical form labels or reports.
4. **The discipline:** large expressive editorial headings on marketing; compact, evidence-first typography on reports.
5. **The belt:** logo stays fixed ivory/red. Belt level personalizes app accent tokens, not the logo.

## Brand imagery included (original AI-generated marketing illustration)
- `assets/photography/hero-bjj-desktop.webp`: wide BJJ image with dark negative space on the left; use for public landing hero.
- `assets/photography/hero-bjj-mobile.webp`: tighter action crop for narrow hero on phones.
- `assets/photography/grip-detail.webp`: editorial image crop for upload/auth split layouts or a feature panel; not a user submission.
- `assets/photography/editorial-roll-preview.webp`: marketing sample only, not roll-card thumbnails.
- `assets/patterns/gi-weave.svg`: fine fabric motif in banners/panels only.
- `assets/patterns/tatami-grid.svg`: subtle mat lines in transition areas.
- `assets/patterns/belt-stripe.svg`: sparse editorial divider/footer motif, not a replacement logo.
- `assets/patterns/roll-placeholder.svg`: intentionally neutral placeholder for genuine video records without thumbnails.
- `assets/patterns/film-grain.png`: barely visible texture at opacity <= 0.04.
- `assets/patterns/insight-brackets.svg`: annotate sample/key-moment imagery; never stack with another framing icon in the header.

## Image crop contracts
- Public landing desktop: display hero art in an absolutely positioned full-bleed image area; set object-position around **72% center** so the athlete pair stays on the right and copy remains readable on the left.
- Overlay dark-to-transparent gradient. Do not bake any copy, logo, UI boxes or timecodes into the image.
- Mobile landing: use provided mobile crop with image BELOW the copy. Keep faces/limbs visible, no 16:9 mini-letterbox. Reserve sufficient height (290–430px, depending viewport).
- Desktop editorial two-column panel: place photo on one side, with opposite black background and concise insight on the other. Do not duplicate the exact hero photo as a supposed customer-uploaded thumbnail.
- Product/dashboard: user video posters must derive from the user's real videos or use `roll-placeholder.svg`. **Do not reuse marketing imagery as actual roll thumbnails.**

## Color semantics
Core existing v1 colors remain: canvas `#0B0F17`, surface `#111827`, text warm ivory `#F9FAFB`, purple brand accent `#8B5CF6`, hover `#A78BFA`, fixed red rank tab.
- Public marketing pages use purple for CTA/highlights and ivory for primary typography.
- Authenticated app can use a `data-belt` rank accent. Apply consistently to primary CTAs, selected tabs, active timeline markers and focus rings; *do not* recolor the logo, success or error states.
- White belt: silver-blue accent for contrast; black belt: pale neutral accent with dark borders, tiny red secondary detail. Never choose invisible pure white/pure black actions.
- Do not apply belt colors to body text wholesale, or color huge surfaces to the user's belt.

## Photo usage and accuracy
Marketing images supplied here are AI-generated illustrations. Do not pretend they depict real customer footage or a model output from this exact scene. Any mock analysis shown beside them must be labeled `Illustrative example` or replaced with an actual permitted product demo later. Test sport anatomy and photographic credibility before public release.

## What to remove from the previous redesign
- Giant empty sections with a single tiny copy block.
- All-text three-step rows with no photography or storytelling.
- Weak 12–14px logo in an otherwise empty 70px nav; nav wordmark should be legible around 20px and knot roughly 32–36px.
- Overreliance on subdued paragraph gray as the main visual language.
- Purple outlined ACTIVE nav pill plus underline; use *one* active affordance.
- Placeholder video cards with identical empty dark squares when real thumbnails are available. If none, use purposeful illustrative placeholder shapes, not made-up footage.
- Full-height dark slabs in auth/settings with nothing anchoring the space. Balance with image or pattern panels on desktop; collapse on mobile.
