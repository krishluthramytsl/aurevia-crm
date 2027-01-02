// Item 108: canonical analytics event catalogue. Categories are enforced by a
// CHECK on public.app_events; event names are conventions documented here.
export const EVENT_CATEGORIES = [
  "acquisition", "search", "apply", "employer", "pipeline",
  "interview", "offer", "messaging", "retention", "revenue",
] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

// Canonical event names per category (the "catalogue"). Add new names here so
// the viewer and any reporting stay consistent.
export const EVENT_CATALOGUE: Record<EventCategory, string[]> = {
  acquisition: ["visit.landing", "signup.started", "signup.completed"],
  search: ["jobs.searched", "job.viewed"],
  apply: ["apply.started", "apply.submitted", "quick_apply.submitted"],
  employer: ["employer.job_requested", "employer.reviewed_submission"],
  pipeline: ["submission.created", "pipeline.stage_changed"],
  interview: ["interview.scheduled", "interview.slot_chosen", "interview.rated"],
  offer: ["offer.sent", "offer.responded"],
  messaging: ["messaging.sent"],
  retention: ["feed.post_created", "referral.created"],
  revenue: ["placement.created"],
};
