# FRAME — Screen blueprints v1.0

The design reference is `previews/frame-components.html`. Layout descriptions below are contracts, not a recommendation to alter the app's route structure or data shape.

## Route: `/dashboard` — Your rolls
**Desktop**: max-width 1240; page H1 left and upload CTA right; one-line description. Below, compact **row-based RollCard** list with 12–16px gaps. Thumbnail/title/meta lead; status and context action at right. The UI should let users open a review in one action. Current two-card giant empty rows should be replaced.

**Mobile**: header compact; title/CTA stacked; each RollCard is 2-row with thumbnail at left, title/metadata and status; 44px touch actions. Avoid horizontal scrolling.

**States**: empty / uploading / uploaded / processing / completed / failed must all have meaningful representations.

## Route: `/videos/[id]` — Roll review (hero screen)
**Desktop** (≥1024):
1. Back link, title, metadata (belt, gi/no-gi, goal, date) and optional contextual actions.
2. Primary workspace grid **7/12 video + timeline** and **5/12 findings**. Gap 24px.
3. Left: actual video player, timeline with markers, moments thumbnail row (if available).
4. Right: summary, overall pattern, and highlighted priority training focus. Summary scroll flow should be readable; if content too long, don't crop it.
5. Below: section `Key moments` with three structured InsightCards (full width or two columns if fits content). Timestamp controls seek the same player.
6. Below: next training focus, visibility caveats and feedback.

**Tablet** (640–1023): video full width, timeline, then summary/priority, then insight list.

**Mobile** (<640): same order as tablet, one column, 16–20px horizontal gutters. Don't force side-by-side reports next to a small video. Use sticky nav only if it doesn't steal video viewport height.

**Information hierarchy**:
- `Priority focus` and actual clips are high emphasis.
- `Overall pattern` is a descriptive editorial section.
- Each insight leads with timestamp, position/event, then actionable correction/drill.
- Avoid emphasizing belt/gi metadata more than the review itself.

## Route: `/upload` — Upload a roll
- Page header with 2-sentence explanation and privacy reassurance (“Your videos are private to your account”).
- UploadDropzone first. Progress and validation states directly beneath.
- Optional metadata form: belt, gi/no-gi, starting position, goal; use current form fields and names.
- Clear primary `Upload roll` / `Analyze roll` CTA according to existing flow. No promise of instant processing.
- Keep error and max-size messaging honest based on runtime config.

## Route: `/settings` — Profile / belt rank
- Basic account info, current belt rank setting and sign-out.
- Belt rank selector: White, Blue, Purple, Brown, Black; optional Unset. Show a tiny visual sample of each accent. Persist to existing profile if available. Changing rank adjusts `data-belt`/CSS variable, *not* the logo or analysis facts.
- No achievements/progress dashboards invented.

## Routes: `/login`, `/signup`
- Minimal branded auth shell: knot icon, wordmark, one short promise, clean form. Keep friction low. Preserve existing auth provider, validation, email confirmation, and redirects.
- Use thoughtful light visual texture only in side illustration on desktop, never behind form text.

## Landing `/`
- Hero with lockup and claim “See the moments that matter.”
- CTA to upload / sign up, as appropriate for auth state.
- Three restrained steps: upload → review → train.
- Brand imagery can use editorial close-ups of BJJ belt/gi, but keep athlete footage clearly illustrative and licensed if production imagery is added.

## Final QA checklist
- All existing routes keep working and preserve Supabase RLS/session flows.
- Video seek, thumbnails, polling, retry and feedback stay functional.
- Desktop 1440/1280 and mobile 390/360 pass visual comparison.
- Screens are usable at 320px, browser zoom 200%, reduced-motion and keyboard only.
- One consistent belt accent theme per logged-in user; brand mark never changes.
- No mocked content in application production routes.
