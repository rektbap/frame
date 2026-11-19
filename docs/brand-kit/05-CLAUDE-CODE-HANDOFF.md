# Implementation handoff — paste the prompt below into Claude Code Plan Mode

```text
You are the frontend engineer integrating an APPROVED visual identity into the existing Frame BJJ analysis MVP.

First inspect CLAUDE.md, the current repo, and the new frame-brand-kit folder.
Read in order:
- frame-brand-kit/README.md
- frame-brand-kit/design/01-BRAND-BRIEF.md
- frame-brand-kit/design/02-VISUAL-STYLEGUIDE.md
- frame-brand-kit/design/03-COMPONENT-SPECS.md
- frame-brand-kit/design/04-SCREEN-BLUEPRINTS.md
- frame-brand-kit/previews/frame-components.html (reference ONLY)
- frame-brand-kit/styles/frame-tokens.css
- frame-brand-kit/assets/logo/*.svg

ROLE SPLIT
The designer has already finalized the selected visual direction and provided SVG assets, color tokens, component specs and screen blueprints. You are implementing that system, not inventing a new one.

APPROVED IDENTITY
Frame — Film Room x Tatami Editorial hybrid. Logo is knot-only 2A.3 Bold Knot: NO letter F icon, NO four-corner frame logo, NO generic AI graphics. Use the supplied SVG; do not redraw it with an icon library. Use Inter UI typography. Dark-first and restrained.

FUNCTIONAL FREEZE
DO NOT modify Supabase schema, RLS, authentication, storage flows, Gemini API calls, analysis pipeline, JSON/Zod report structure, video URL signing, polling, retry flow, timestamp-seeking behavior, or feedback persistence except for a genuinely necessary integration fix that you explain and obtain approval for first.
DO NOT fabricate dashboard rows, analysis scores, thumbnails, or technical insights.

TASK: PLAN ONLY
1. Map the existing codebase components/routes to these specifications.
2. Identify which supplied assets and tokens to copy/import.
3. Identify any conflict with the existing styling, Tailwind configuration or user belt profile field.
4. Propose an implementation in 4 small batches:
   A — integrate SVG logo, font, color/spacing tokens, navigation and global shell
   B — dashboard, RollCard, upload, auth/settings
   C — video/report layout, timeline, focus and insight cards
   D — mobile/accessibility polish, full regression tests and visual QA
5. List exact files to modify and how to verify each batch.
6. STOP and wait for approval. Do not write code during planning.

IMPLEMENTATION RULES AFTER APPROVAL
- Do batches in order; run typecheck, lint and build after each.
- Use current app data and route handlers. Only change presentation unless explicitly necessary.
- Use supplied `frame-brand-kit/styles/frame-tokens.css` / JSON tokens as truth.
- If belt rank personalization is supported in profile, set a single `data-belt` on authenticated shell. Do not recolor the brand logo. Use Unset theme when missing.
- Keep semantic success/error colors independent of belt theme.
- Preserve focus indicators, keyboard controls, 44px tap areas, reduced-motion and responsive behavior.
- After each batch report files changed, tests run, and screenshots/URLs to review.
```

## Separate, shorter Phase A execution prompt (only after approving the plan)

```text
Implement Batch A ONLY from the approved plan. Use the supplied SVG logo files and design tokens verbatim; update typography, app shell, and nav. Do not touch application data or workflows. Run typecheck, lint and build. Stop for visual review.
```
