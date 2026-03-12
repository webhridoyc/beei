/**
 * User Feedback System
 *
 * Captures thumbs up/down per report section, stores in Appwrite,
 * and provides aggregate analytics for prompt optimization.
 */

export interface FeedbackItem {
  /** The job/report this feedback is for */
  jobId: string;
  /** Which section: "trends" | "sentiment" | "synthesis" | "actions" | "overall" */
  section: string;
  /** +1 (thumbs up) or -1 (thumbs down) */
  rating: 1 | -1;
  /** Optional text comment */
  comment?: string;
  /** User ID */
  userId: string;
  /** Timestamp */
  createdAt: string;
}

export interface FeedbackSummary {
  section: string;
  totalPositive: number;
  totalNegative: number;
  /** Satisfaction rate 0-100 */
  satisfaction: number;
  /** Most common complaints */
  topComplaints: string[];
}

/**
 * Build a feedback payload ready for POST to /api/feedback
 */
export function createFeedback(
  jobId: string,
  section: string,
  rating: 1 | -1,
  userId: string,
  comment?: string
): FeedbackItem {
  return {
    jobId,
    section,
    rating,
    userId,
    comment,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Aggregate feedback items into per-section summaries.
 * Used by the admin dashboard to identify weak spots.
 */
export function aggregateFeedback(items: FeedbackItem[]): FeedbackSummary[] {
  const bySection = new Map<
    string,
    { pos: number; neg: number; complaints: string[] }
  >();

  for (const item of items) {
    const entry = bySection.get(item.section) || {
      pos: 0,
      neg: 0,
      complaints: [],
    };
    if (item.rating === 1) entry.pos++;
    else entry.neg++;
    if (item.rating === -1 && item.comment) {
      entry.complaints.push(item.comment);
    }
    bySection.set(item.section, entry);
  }

  return Array.from(bySection.entries()).map(([section, data]) => {
    const total = data.pos + data.neg;
    return {
      section,
      totalPositive: data.pos,
      totalNegative: data.neg,
      satisfaction: total > 0 ? Math.round((data.pos / total) * 100) : 0,
      topComplaints: data.complaints.slice(0, 5),
    };
  });
}
