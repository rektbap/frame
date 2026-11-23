# CLAUDE.md

## Product

This project is an MVP for a Brazilian jiu-jitsu video analysis app.

Users upload sparring videos, also called rolls. The app analyzes the video and returns a timestamped technical review.

The product is specifically for BJJ. It is not a generic sports analysis app.

## Working product name

MatReplay

> Renamed from **Frame** on 2026-11-19 — a brand-only change (name, wordmark,
> visible copy). The knot logo, color system, BJJ photography, layouts, product
> flows, Supabase and Gemini functionality are unchanged. Legacy `Frame` names
> are intentionally left as-is: the `Frame.ai/` project folder, the archived
> brand-kit files under `docs/brand-kit/` (`frame-tokens.*`), the `FrameMark`
> logo component, the `frame` repo/Expo slug, and the `com.frame.mobile`
> bundle identifiers. Name availability (trademark/domain/store) is subject to
> clearance.

## Tagline

Review your rolls. Improve your game.

Product descriptor: AI video analysis for Brazilian jiu-jitsu.

Alternative tagline:

Upload your rolls. Find your leaks.

## Core value proposition

Upload a roll. Find the key moments that changed the round. Get one clear training focus for next class.

The app should help serious BJJ hobbyists understand:

- why they got passed
- why they lost top position
- why a submission failed
- why they lost control
- what recurring mistake they should work on next

## Product positioning

Use conservative language.

Good language:

- roll review
- key moments
- likely technical cause
- training focus
- based on video visibility
- suggested correction
- recurring pattern
- priority focus

Avoid language like:

- black belt AI coach
- guaranteed improvement
- perfect technique detection
- detects every move
- replaces your coach

## MVP scope

Build a thin but functional web app.

Included:

- auth
- dashboard
- video upload
- video storage
- analysis job creation
- Gemini video analysis
- structured report display
- feedback on each insight

Not included:

- payments
- subscriptions
- social features
- mobile app
- coach marketplace
- real-time feedback
- pose estimation
- custom ML model training
- multi-sport support

## Tech stack

Use:

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase for auth, database, and storage
- Gemini API for video analysis
- Zod for validation

## Core user flow

1. User signs up or logs in.
2. User lands on the dashboard.
3. User uploads a BJJ sparring video.
4. User adds optional metadata:
   - belt level
   - gi or no-gi
   - starting position if known
   - analysis goal
5. App stores video in Supabase Storage.
6. App creates an analysis job.
7. Server sends the video to Gemini.
8. App validates the model output.
9. App stores the structured report.
10. User views the report.
11. User rates each insight.

## Analysis goals

Allowed analysis goals:

- general roll review
- why did I get passed?
- why did I lose top position?
- why did my submission fail?
- what should I focus on?

## Report schema

The analysis report should follow this structure:

```json
{
  "summary": "string",
  "athlete_profile_assumption": "string | null",
  "overall_pattern": "string",
  "priority_focus": "string",
  "insights": [
    {
      "timestamp": "string",
      "position": "string",
      "event": "string",
      "what_happened": "string",
      "likely_cause": "string",
      "correction": "string",
      "drill": "string",
      "confidence": "low | medium | high",
      "visibility_notes": "string | null"
    }
  ],
  "next_training_focus": "string",
  "caveats": ["string"]
}
```

## BJJ taxonomy

### Positions

- standing
- closed guard
- open guard
- half guard
- butterfly guard
- seated guard
- headquarters
- side control
- knee on belly
- mount
- back control
- turtle
- front headlock
- leg entanglement
- scramble
- reset / unclear

### Events

- guard pass
- sweep
- submission attempt
- escape
- reversal
- back take
- takedown
- failed takedown
- guard recovery
- control loss
- dominant position established
- reset
- unclear

### Common failure causes

- lost inside position
- accepted crossface
- flattened shoulders
- weak frames
- poor head position
- exposed back
- poor hip angle
- overextended arm
- weak grip fighting
- lost knee-elbow connection
- failed to control distance
- poor weight distribution
- rushed transition
- failed to stabilize position
- unclear due to visibility

## AI behavior

The model should behave like a conservative BJJ video reviewer.

It should:

- identify only the 3 highest-leverage moments
- use approximate timestamps
- classify position and event using the taxonomy
- explain likely technical cause
- recommend one correction and one drill
- include confidence level
- include visibility notes when uncertain
- avoid hallucinating grips, submissions, or positions
- say when something is unclear

It should not:

- describe every second of the video
- invent details
- overpraise the user
- give generic advice without tying it to a specific moment
- claim certainty when visibility is poor

## Gemini analysis prompt requirements

Create a versioned prompt constant.

The prompt should instruct Gemini to analyze the uploaded video as a Brazilian jiu-jitsu sparring round.

The model should return JSON only.

The prompt should include:

- the report schema
- the BJJ taxonomy
- the selected analysis goal
- user-provided metadata when available
- conservative-analysis instructions
- instruction to return exactly 3 insights unless the video is too short or unclear
- instruction to include caveats when visibility is poor

The prompt should explicitly say:

- Do not invent grips, submissions, positions, or outcomes.
- If something is unclear, say it is unclear.
- Focus on actionable coaching feedback, not generic commentary.
- Prefer “likely” language when uncertain.
- Use BJJ-specific vocabulary appropriate for blue/purple belt hobbyists.

## JSON validation

Use Zod to validate model output.

If the model response is invalid JSON:

1. Store the raw invalid response.
2. Attempt one repair pass.
3. Validate the repaired response.
4. If validation still fails, mark the job as failed and store the validation error.

## Analysis states

Videos and jobs can have these statuses:

- uploaded
- processing
- completed
- failed

If a job fails, show a useful error message and allow retry.

## Pages

Build the following pages:

- Landing page
- Login / signup
- Dashboard
- Upload page
- Video detail page
- Analysis report page
- Basic settings/profile page

## Dashboard

The dashboard should show:

- uploaded videos
- upload date
- analysis status
- analysis goal
- link to report if completed
- retry action if failed

## Upload page

The upload page should include:

- drag-and-drop video upload
- common video format support
- upload progress
- optional metadata fields
- creation of video record
- creation of analysis job

## Report page

The report page should show:

- video title or filename
- overall summary
- overall pattern
- priority focus
- insight cards
- next training focus
- caveats

Each insight card should show:

- timestamp
- position
- event
- what happened
- likely cause
- correction
- drill
- confidence
- visibility notes
- feedback buttons

## Insight feedback

Users should be able to rate each insight as:

- useful
- somewhat useful
- wrong
- unclear

Users should also be able to add optional written feedback.

## Data persistence

Store:

- user profile
- video metadata
- storage path
- analysis job status
- raw model output
- parsed model output
- validation errors
- final report
- individual insights
- user feedback per insight
- prompt version
- model name
- processing duration

## Suggested database tables

Use these tables unless there is a strong reason to adjust:

- profiles
- videos
- analysis_jobs
- analysis_reports
- report_insights
- insight_feedback

Relationships:

- a profile belongs to a Supabase auth user
- a video belongs to a profile/user
- an analysis job belongs to a video
- an analysis report belongs to a video and an analysis job
- a report insight belongs to an analysis report
- insight feedback belongs to a report insight and user

## Security

- Gemini API key must only be used server-side.
- Users can only access their own videos, jobs, reports, and feedback.
- Supabase row-level security should be enabled.
- Use signed URLs where needed.
- Do not expose private storage URLs publicly.
- Validate all user inputs.
- Never trust client-side user IDs.

## Environment variables

Include an `.env.example` with at least:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
```

Add any other required environment variables as needed.

## UX principles

The app should feel like a serious training tool.

Tone:

- direct
- technical
- useful
- conservative
- not flashy

Preferred vocabulary:

- roll review
- key moment
- technical cause
- recurring pattern
- priority focus
- drill
- visibility notes

Avoid gimmicky AI language.

## UI style

Use a clean, minimal interface.

The product should feel:

- focused
- credible
- slightly premium
- designed for serious hobbyists

Prefer:

- simple cards
- clear status badges
- clean typography
- minimal dashboards
- restrained visual design

Avoid:

- gamified clutter
- social-feed patterns
- excessive gradients
- fake performance scores
- overconfident AI branding

## Code quality

- Keep implementation simple.
- Avoid premature abstractions.
- Prefer explicit, readable code.
- Use TypeScript types and Zod schemas.
- Keep AI prompt in a versioned constant.
- Add comments only when useful.
- Do not add unnecessary dependencies.
- Do not build features outside MVP scope unless explicitly requested.
- Prefer boring, maintainable code over clever code.

## Development sequence

Build in this order:

1. Project structure
2. Supabase schema and migrations
3. Environment variable template
4. README setup instructions
5. Auth
6. Dashboard
7. Video upload
8. Analysis job creation
9. Gemini analysis service
10. JSON validation and repair pass
11. Report persistence
12. Report display
13. Insight feedback
14. Error handling and retry
15. UI polish

## README requirements

The README should explain:

- what the app does
- required services
- environment variables
- how to set up Supabase
- how to run migrations
- how to create the storage bucket
- how to run the app locally
- how the Gemini analysis pipeline works
- known MVP limitations

## MVP limitations to document

Document these limitations clearly:

- analysis quality depends on video angle and visibility
- the model may be wrong
- this is not a replacement for a coach
- timestamps are approximate
- the app currently supports BJJ only
- no custom model training yet
- no pose estimation yet
- no payment system yet

## Critical instruction

Do not overbuild.

This is an MVP to test whether BJJ practitioners find AI-generated roll reviews useful enough to upload again and eventually pay.
