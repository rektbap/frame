# FRAME — Component library specifications v1.0

This is a *design* component specification, not new TSX to paste over existing app logic. Claude should implement it using the current Next.js/Tailwind architecture and preserve all working behavior.

## Shared principles
- 4px spacing grid and token-only colors.
- Every interactive component needs default, hover, focus-visible, disabled, busy/error states where relevant.
- Components must work at 320px wide and at desktop ≥1440px.
- No fake scores, data, status, clips, profiles or social features.

## Navigation / product shell
**AppHeader**: full width 72px desktop / 64px mobile; left knot + wordmark; right navigation `Rolls`, `Upload`, `Settings`, `Sign out`; muted inactive links; belt-accent short underline or subtle active pill; bottom 1px divider. Mobile: symbol+wordmark left and compact accessible navigation (can collapse into menu if needed). No unnecessary app-switcher or progress tab.

**PageHeader**: H1 plus optional one-line helper, optional primary action aligned right on desktop, stacked on mobile. H1 32/40, helper 14/20, gap 8–12.

## Buttons
**PrimaryButton**: 44px min height, 10px radius, 14px medium text, belt-accent fill, ink text; optional 16px icon; hover slightly brighten/darken, focus ring, disabled 45% opacity *and* disabled semantics. Loading state retains width + spinner; no duplicate submissions.

**SecondaryButton**: 44px min, background raised surface, 1px strong-border, ivory text.

**TextButton**: unboxed, accent or consistent link blue depending on action; 44px tap target. Text links use fixed link blue, not belt color.

**IconButton**: 40–44px square; subtle border on dark surface; accessible name/tooltip.

## Tags, chips, and statuses
**BeltChip**: 12/16 text, pill; shows rank text plus a mini belt graphic or colored marker. Purple belt example uses muted purple fill/tint but strong readable label. White belt needs border. Black belt uses dark inset rectangle and red tab. Always show rank name.

**MetadataChip**: gi/no-gi, analysis goal; neutral outline, text 12–13px. Never fill all chips with saturated colors.

**StatusBadge**: Completed = green dot + label; Processing = neutral spinner + label; Failed = red icon + label; Uploaded = gray dot + label. Fixed semantic colors, never personalized by belt.

**ConfidenceBadge**: High/medium/low plus text. Use subtle fills, not huge solid blocks. Do not use the user's belt color as confidence indicator.

## Dashboard
**RollCard**: desktop horizontal card min 96–112px tall; thumbnail 152×86 (16:9), radius 9px; title 16/24 semibold; metadata below; status and `View report` or `Analyze` on right. On mobile stack status/action or position under title. Whole-card navigation allowed only if nested actions remain independently keyboard operable. Provide image placeholder when video poster not yet available; do not invent media.

**EmptyState**: centered panel ≤680px, thoughtful copy “Your first roll starts here”, upload CTA, simple line-art belt/timeline motif only if available as asset. Do not show fabricated analytics.

## Upload
**UploadDropzone**: 1px dashed strong-border, 14–20px radius, min height 220px desktop / 180px mobile; centered upload icon and concise copy, supported formats and file-size limit. Dragover changes outline to belt accent. Include accessible browse button, explicit error text, and real upload progress. Avoid fullscreen gradients and generic AI sparkle.

**Field**: label above control (14px), optional helper below (12px); input/select min 44px high, radius 10px, raised surface, border 1px. Field errors in text and semantic danger with `aria-describedby`.

## Video analysis workspace
**VideoPlayerShell**: preserve existing video playback implementation, signed URL behavior and aspect ratio 16:9. Surface dark black; unobtrusive 1px border / radius 14px. Playback controls should not overlap essential annotation text. Video is priority element. No giant decorative frame marks over action footage.

**AnalysisTimeline**: rail at least 6px visually, touch/keyboard targets ≥44px; time ticks/markers use belt-accent only for active/selected insight; other markers muted blue-gray. Timestamp/timecode readable. Clicking an insight seeks to corresponding timestamp; selecting a marker scrolls or highlights its insight. Retain original behavior and state.

**MomentThumbnail**: video-generated poster at specific timestamp if already supported, otherwise use existing thumbnail behavior; 16:9 (140–180px wide desktop), small numeric marker and timecode; active selected card accent border. Never substitute generated action imagery for real clips.

**SummaryPanel**: summary/overall pattern as editorial reading sections, not dense cards piled on cards. 16px body / 24 line-height, easy scanning.

**PriorityFocusPanel**: raised surface, 1px belt-accent border or subtle left rule; small “NEXT SESSION” eyebrow; one bold actionable focus; no claim of certainty without evidence. This should be visible above the fold on desktop if feasible.

**InsightCard**: index `01/02/03`, timestamp button, position/event title, confidence pill; below, labeled `What happened`, `Likely cause`, `Correction`, `Drill`. Use clear hierarchy; on mobile collapsible sections optional only if report remains understandable. Evidence and caveats stay accessible. Feedback controls below.

**FeedbackControl**: four choices exactly as existing schema (`useful`, `somewhat_useful`, `wrong`, `unclear`); one selected at a time; accessible pressed state and saved confirmation; optional comment textarea. Make this low-friction, visually secondary to insight content.

**CaveatNotice**: neutral informational note with direct text; not an alarm if simply uncertain. If content truly fails, use danger/error semantics and recovery action.

## Loading, failed, and retry
**JobProgress**: neutral processing label, no fake percentage unless the backend emits real progress; polling state should not require user to refresh manually.

**FailedState**: concise error explanation and `Retry analysis` action; avoid exposing raw Gemini/Supabase errors or secrets.

**Skeleton**: rectangles that approximate eventual cards; respect reduced motion; no spinner forest.

## Component acceptance list
A component is finished when it uses tokens, exposes keyboard and touch behaviors, reads real state, passes dark-mode contrast review, is mobile-safe, and doesn't disrupt any existing features.
