# FRAME — Landing page art direction & build specification

The **single largest corrective priority**. Visual match the provided `previews/landing-v2.html` and `previews/landing-v2.png`. Do not reuse the image-free landing from v1.

## Header (64–76px)
- Brand knot icon 32–36px high and bold wordmark about 20px, left, with adequate clear space.
- Right: `How it works` scroll anchor, `Log in`, `Get started` real routes. If logged in, use existing relevant action.
- One quiet border; no huge pills around every tab.

## Hero (desktop >=1024)
- Height approx 660–740px including header adjacent but not overlaid.
- Image `hero-bjj-desktop.webp` extends across the right half and can bleed full width under a dark left-hand gradient.
- Headline on the LEFT, measure max 680px: `See the moments that matter.` Can highlight *matter.* in luminous muted purple. Use 68–88px/0.98 font, strong weight, careful tracking.
- Small uppercase overline: `THE BJJ FILM ROOM` with tiny red stripe. Not overused.
- Body: one short paragraph addressing the problem and result (avoid AI jargon).
- CTA `Upload a roll` / `Get started` for anonymous user; secondary `See how it works` anchors below. Both wired to real destinations.
- One **optional** glass-style, dark insight annotation in lower right, clearly labeled `Illustrative example`, separated from UI screenshot. Ensure it never occludes faces or limbs.
- Avoid SVG cartoon illustration replacing sports photography; photo is the hero.

## Hero (mobile <=767)
- Content first, hero photo BELOW the intro as a full-width bounded image crop, ~300–420px tall, not tiny or 100vh.
- Main H1 ~44–52px and proper readable body. Hide floating example if cramped; no text overlay over busy grappling.
- Primary CTA full-width on narrow screens, secondary visually subordinate.

## Between hero and page content
- Narrow dark `proof-of-process` strip with three concise stages: `01 / Upload your roll`, `02 / Understand the moment`, `03 / Train the fix`.
- Dividers inspired by tatami seam; one spare glyph per step. No invented statistical proof or endorsements.

## Section 2 — Show the product, not generic cards
- Heading `A clearer view of your game.`
- Split 55/45: LEFT an illustrative video-review mini-workspace (image, purple timecode markers, one callout); RIGHT a readable example output: Moment, likely cause, correction, drill.
- Explicit `Illustrative example` label unless an authorized real output is used. Example text demonstrates information structure, not proof of model accuracy.
- UI mock should resemble the ACTUAL `/videos/[id]` report components to build recognition when users sign in.

## Section 3 — BJJ craft
- Editorial crop of `grip-detail.webp` with compact tatami/gi texture and clean copy: `Small details change the round.`
- One small belt-stripe divider only, not multiple aggressive belt graphics.
- Dark overlay gradient to maintain contrast.

## Last CTA / footer
- One short CTA and privacy/coach caveat; no fake social proof, pricing, subscriptions, or claims that model is always correct.
- Logo, tagline and functional navigation.

## Acceptance criteria
- Entire top viewport at 1440x900 has immediate BJJ identity and visual drama, without pushing the CTA beneath the fold.
- At 390px, copy is legible and the athletes remain visible in the crop.
- No text is embedded in raster files; localization and a11y remain possible.
- Color contrast meets WCAG AA for real text and controls; no full-screen superfluous animation.
- Never use AI-generated marketing art as a user-uploaded video thumbnail.
- No nonexistent routes; preserve existing auth conditional linking.
- Maintain `next/image` optimization, descriptive `alt` or decorative alt="", and appropriate `priority` for hero.
