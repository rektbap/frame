# FRAME — Product UI refinement v2.0

The product is currently clean but feels like form controls in a dark void. Improve presence through typography, real video stills where available, subtle film-room structure and selected placements of image/pattern; keep content truthful.

## Dashboard (`/dashboard`)
- Use an intro band with `YOUR FILM ROOM / Your rolls` and one clear upload CTA. Add an editorial horizontal accent on one side, not giant empty padding.
- Rebuild roll list as compact film-strip rows: real thumbnail or `roll-placeholder.svg`, title, `gi/no-gi · rank · date`, concise status and a clear review action.
- Do not claim or fake video length, camera stills, duration or performance stats. If real duration exists, show it; otherwise omit.
- Consider a small right rail that explains what a review contains (the same three analytical dimensions), but only when it fits >1200px, and avoid fake data.
- Dashboard empty state should show an editorial BJJ image panel with `Upload your first roll` and meaningful explanation; do not portray the image as an uploaded video.

## Upload (`/upload`)
- Desktop: 2/3 upload form + 1/3 branded editorial side panel with `grip-detail.webp`, a subtle mat-texture background, and 3-step guidance.
- The upload dropzone is the main focus: height ~220–260px, clear icon, animated border only on drag-hover, file types/limit visible.
- Primary action use current user's belt accent (if configured); background not flooded with purple.
- Mobile: image panel hidden or moved below form as a short crop; no extra scrolling before upload action.

## Settings (`/settings`)
- Separate account settings from belt-theme settings into sections/cards with proper hierarchy.
- Belt selector: 5 visual mini-bars (white, blue, purple, brown, black) and labels; selected ring clearly tied to user accent. No brand logo recoloring.
- Add tiny actual UI preview (`button + selected marker`) when belt changes, before Save. No fake change to performance analytics.
- Ensure saving belt rank updates the authenticated shell theme; form state and persisted state match after reload.

## Login / signup
- Desktop split layout: left editorial panel with image and sentence `The details you missed. The work you can do.`; right form in a constrained, high-contrast 420px column.
- Knot/wordmark visible at meaningful scale, not tiny; no invented sign-in providers.
- Mobile simplified form with a short image accent or header artwork; prioritize usability.

## Roll report (`/videos/[id]`) — strongest product surface
- Desktop: actual video 7/12 left + `What happened / Why / What to drill` insight panel 5/12 right. Preserve all current fields, caveats and structure.
- Film-like scrubber with functional marker positions; selected key moments as thumbnails only if real frames exist.
- Main `Training focus` gets a clear section highlight but no fake performance scoring; technical text is readable and adequately spaced.
- Moments as well-structured timeline cards (timecode, position, event, evidence, correction, drill, feedback controls). Clicking timestamp must seek video.
- Do not obscure footage with permanent decorative overlays; no fake heat maps/body tracking.
- Mobile: player first, timeline second, key findings third; avoid putting tiny video beside long technical text.

## Universal detail decisions
- Navigation active state one affordance only (underlined OR subtle filled tab). Existing double-outline/underline looks like a focus bug.
- Header brand assets sized for visual presence, approx 32–36px mark and 20px wordmark.
- Main content max-width roughly 1240–1320px with 24–32px desktop gutters. Intentional asymmetry and clear hierarchy; not uniform rectangular boxes for everything.
- Show real thumbnails where available; fall back to purposeful `roll-placeholder.svg`, not fabricated event photos.
- Do not change Gemini, Supabase, auth, URL signing, polling, retry, feedback logic, or DB schema.
