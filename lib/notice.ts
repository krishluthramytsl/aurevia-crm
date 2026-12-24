// Normalise free-text notice-period strings to days. Pure, deterministic, no
// external calls. Handles "immediate", "15 days", "1 month", "2 months",
// "30-60 days", "serving notice", "LWD <date>" hints. Returns null when unknown.
// Used for availability sorting and client SLA matching.

export type NoticeParse = {
  days: number | null; // canonical notice length in days
  immediate: boolean; // can join at once / already serving-out ended
};

const IMMEDIATE = /\b(immediate(ly)?|right away|available now|zero\s*notice|0\s*days|serving|notice\s*served|lwd)\b/i;

export function parseNotice(input: string | null | undefined): NoticeParse {
  const text = (input ?? "").trim();
  if (!text) return { days: null, immediate: false };
  if (IMMEDIATE.test(text)) return { days: 0, immediate: true };

  // Collect numbers with a day/week/month unit; take the largest (worst-case).
  const re = /(\d+(?:\.\d+)?)\s*(day|days|week|weeks|month|months|mon|mos)\b/gi;
  let max: number | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const n = parseFloat(m[1]);
    if (!isFinite(n)) continue;
    const unit = m[2].toLowerCase();
    let days: number;
    if (unit.startsWith("week")) days = n * 7;
    else if (unit.startsWith("mo")) days = n * 30;
    else days = n;
    max = max == null ? days : Math.max(max, days);
  }
  return { days: max == null ? null : Math.round(max), immediate: max === 0 };
}

// Bucket for filters/sorting.
export type NoticeBucket = "immediate" | "within_15" | "within_30" | "within_60" | "over_60" | "unknown";

export function noticeBucket(input: string | null | undefined): NoticeBucket {
  const { days } = parseNotice(input);
  if (days == null) return "unknown";
  if (days <= 0) return "immediate";
  if (days <= 15) return "within_15";
  if (days <= 30) return "within_30";
  if (days <= 60) return "within_60";
  return "over_60";
}

export const NOTICE_LABEL: Record<NoticeBucket, string> = {
  immediate: "Immediate",
  within_15: "≤ 15 days",
  within_30: "≤ 30 days",
  within_60: "≤ 60 days",
  over_60: "> 60 days",
  unknown: "Not stated",
};

// Can the candidate start on or before the client's required-by date?
export function canJoinBy(noticeInput: string | null | undefined, requiredByIsoDate: string): boolean {
  const { days } = parseNotice(noticeInput);
  if (days == null) return false;
  const target = new Date(requiredByIsoDate);
  if (isNaN(target.getTime())) return false;
  const earliest = new Date();
  earliest.setUTCDate(earliest.getUTCDate() + days);
  return earliest <= target;
}
