# Claude Code — Frame visual redesign, v2.0

Paste the prompt below into **Plan Mode**, after placing `frame-brand-kit-v2` at the repo root. The v1 kit is included inside v2 for compatibility; v2 design docs override v1 presentation preferences, not application functionality.

```text
You are implementing a FINALIZED art direction for an existing functional BJJ video analysis app, Frame.

This is not an open-ended redesign. The earlier integration correctly used the color tokens, but omitted essential brand imagery and left the landing page generic. Treat this as a focused art-direction correction.

READ IN ORDER
1. CLAUDE.md
2. frame-brand-kit-v2/README.md
3. frame-brand-kit-v2/design/06-ART-DIRECTION-REVISION.md
4. frame-brand-kit-v2/design/07-LANDING-PAGE-REQUIRED-SPEC.md
5. frame-brand-kit-v2/design/08-PRODUCT-SCREEN-REFINEMENT.md
6. frame-brand-kit-v2/design/02-VISUAL-STYLEGUIDE.md
7. frame-brand-kit-v2/previews/landing-v2.html and landing-v2.png
8. frame-brand-kit-v2/assets/photography/ASSET-CREDITS.md

ROLE SPLIT
- Designer has selected the knot-only logo and supplied assets, reference layouts, copy, palette, and placement rules.
- You are the front-end engineer, responsible for integrating exact supplied assets and the layouts into the existing app's components and routes.
- Do not invent a different visual direction or new logo; do not replace photography with stock emoji, generic illustrations or big blank cards.

NON-NEGOTIABLE FUNCTIONAL FREEZE
Preserve authentication, Supabase, private video storage, Gemini analysis pipeline, report schemas, video playback and timecode seeking, retry/job polling, insight feedback and existing routes. Do not fabricate roll thumbnails, metrics, reviews or coach endorsements. No new backend or database changes for styling.

FIRST DELIVERABLE — PLAN ONLY
1. Audit each current screen vs. the v2 art direction; report visual gaps.
2. Identify exact files where the v2 hero/mobile photography, patterns and existing logo should be used.
3. Propose copy and CSS/layout changes for the landing page, using landing-v2.html as the visual reference; explain mobile approach.
4. Identify existing video thumbnail behavior and whether live posters are actually available. If not, specify `roll-placeholder.svg` as honest fallback.
5. Identify why selecting a blue belt still leaves any purple primary actions; propose one consistent `data-belt` token flow for authenticated UI, with marketing pages using brand purple.
6. List modifications and verification in three phases: A landing page, B dashboard/upload/settings/auth, C report page and final responsive/accessibility QA.
7. STOP. Do not implement anything until I approve the plan.

AFTER PLAN APPROVAL
- Implement phase A ONLY first. This is the highest priority.
- Copy generated assets into public/brand/ or import them from the new kit. Use actual image files, no hotlinked placeholders.
- Use Next Image for images where appropriate and an accessible HTML text layer over the hero.
- Keep the brand logo knot icon and fixed red tip. No F monogram, no frame-corner logo, no knot recoloring by rank.
- Use supplied photo with left-facing copy negative space; render sample insight with an explicit illustrative label.
- No fake UI controls: every visible CTA works.
- Test at 1440x900, 1280x800, 768px and 390x844; inspect visual output (screenshots) and check nav/CTA.
- Run typecheck, lint and production build. Summarize and STOP for visual review before phase B.
```

## If the plan is already approved, Phase A execution prompt

```text
Proceed with phase A (landing page ONLY) from the approved v2 plan. Use the included hero image, mobile crop, textures, existing knot logo and landing-v2 reference exactly. Replace the image-free landing hero with cinematic BJJ photography and a clear product example; keep all auth/CTA links functional. No Supabase or Gemini changes. Check mobile/desktop rendering, typecheck, lint and build. Stop for screenshots and review before Phase B.
```
