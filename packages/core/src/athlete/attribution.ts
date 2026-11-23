import type {
  Report,
  SubjectStatus,
  InsightPerspective,
} from "../schema/report";
import type { AthleteIdentityMode } from "../schema/athleteIdentity";

// Deterministic guardrail applied AFTER model validation and BEFORE persistence,
// so a stored report can never present personal coaching the identity hint does
// not support. The model is instructed to do this too, but we enforce it in code
// and persist the result (spec: guardrails must be deterministic + persisted).
// The UI then suppresses personal fields whenever status !== "supported".

const STRENGTH: Record<SubjectStatus, number> = {
  supported: 2,
  uncertain: 1,
  unavailable: 0,
};

// The weaker (more cautious) of two statuses.
function weaker(a: SubjectStatus, b: SubjectStatus): SubjectStatus {
  return STRENGTH[a] <= STRENGTH[b] ? a : b;
}

export function enforceAttribution(
  report: Report,
  mode: AthleteIdentityMode,
): Report {
  // General mode: no personal attribution at all — every insight is a neutral
  // observation, and nothing is coached to "you".
  if (mode === "general") {
    return {
      ...report,
      subject_attribution: {
        mode: "general",
        status: "unavailable",
        observed_cues: null,
        limitations: report.subject_attribution?.limitations ?? [],
      },
      insights: report.insights.map((i) => ({
        ...i,
        perspective: "neutral" as InsightPerspective,
        attribution_status: "unavailable" as SubjectStatus,
      })),
    };
  }

  // Personalized modes. Default a missing attribution to "uncertain" — we never
  // upgrade to a support the model did not assert.
  const status: SubjectStatus = report.subject_attribution?.status ?? "uncertain";
  const subject_attribution = {
    mode: report.subject_attribution?.mode ?? mode,
    status,
    observed_cues: report.subject_attribution?.observed_cues ?? null,
    limitations: report.subject_attribution?.limitations ?? [],
  };

  const insights = report.insights.map((i) => {
    const perspective: InsightPerspective = i.perspective ?? "neutral";
    // A user-perspective claim defaults to the report-level status and can never
    // be stronger than it; neutral/opponent observations stand on their own.
    const raw: SubjectStatus =
      i.attribution_status ?? (perspective === "user" ? status : "supported");
    const attribution_status =
      perspective === "user" ? weaker(raw, status) : raw;
    return { ...i, perspective, attribution_status };
  });

  return { ...report, subject_attribution, insights };
}
