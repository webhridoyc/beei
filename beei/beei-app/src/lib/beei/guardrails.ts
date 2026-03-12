/**
 * Safety & Guardrails Layer
 *
 * Pre-query: blocks harmful, off-topic, or PII-containing queries
 * Post-synthesis: redacts PII from report outputs, flags unsupported claims
 */

export interface GuardResult {
  allowed: boolean;
  reason?: string;
  /** Sanitized query (with PII redacted) */
  sanitizedQuery?: string;
}

// ── Pre-Query Guardrails ───────────────────────────────

const BLOCKED_PATTERNS = [
  // Harmful intent
  /\b(how to hack|exploit|ddos|brute.?force|sql.?inject|xss.?attack)\b/i,
  // Personal targeting / doxxing
  /\b(find.?address|find.?phone|find.?email|doxx|stalk)\b/i,
  // Off-topic (not analytics)
  /\b(write.?me.?a.?poem|tell.?me.?a.?joke|who.?are.?you|what.?is.?your.?name)\b/i,
];

const OFF_TOPIC_PATTERNS = [
  /\b(recipe|cooking|weather forecast|horoscope|lottery)\b/i,
  /\b(homework|essay|write my|code for me|program that)\b/i,
];

// PII detection patterns
const PII_PATTERNS = {
  email: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  phone: /\b(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g,
  creditCard: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
};

/**
 * Pre-query check: validates the query is safe and on-topic.
 * Returns { allowed: true } if OK, or { allowed: false, reason } if blocked.
 */
export function preQueryGuard(query: string): GuardResult {
  const q = query.trim();

  // Empty/too short
  if (q.length < 2) {
    return { allowed: false, reason: "Query is too short." };
  }

  // Too long (prevent prompt injection via giant payloads)
  if (q.length > 2000) {
    return { allowed: false, reason: "Query exceeds maximum length (2000 characters)." };
  }

  // Blocked patterns
  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(q)) {
      return {
        allowed: false,
        reason: "This query contains content that Beei cannot assist with. Please rephrase your analytics question.",
      };
    }
  }

  // Off-topic
  for (const pattern of OFF_TOPIC_PATTERNS) {
    if (pattern.test(q)) {
      return {
        allowed: false,
        reason: "Beei specializes in analytics, market research, and social media intelligence. This query appears to be off-topic.",
      };
    }
  }

  // Sanitize PII from the query (replace with placeholders)
  let sanitized = q;
  let piiFound = false;

  for (const [type, pattern] of Object.entries(PII_PATTERNS)) {
    if (pattern.test(sanitized)) {
      piiFound = true;
      sanitized = sanitized.replace(pattern, `[REDACTED-${type.toUpperCase()}]`);
    }
  }

  return {
    allowed: true,
    sanitizedQuery: piiFound ? sanitized : undefined,
  };
}

// ── Post-Synthesis Guardrails ──────────────────────────

/**
 * Sanitize text output by redacting any PII that leaked through
 * from scraped sources.
 */
export function redactPII(text: string): string {
  let result = text;
  for (const [type, pattern] of Object.entries(PII_PATTERNS)) {
    result = result.replace(pattern, `[REDACTED-${type.toUpperCase()}]`);
  }
  return result;
}

/**
 * Post-report check: sanitizes the synthesis report sections.
 */
export function postReportGuard(report: {
  executiveSummary: string[];
  detailedSections: { title: string; content: string; sources: string[] }[];
  methodology: string;
}): typeof report {
  return {
    executiveSummary: report.executiveSummary.map(redactPII),
    detailedSections: report.detailedSections.map((s) => ({
      ...s,
      content: redactPII(s.content),
    })),
    methodology: redactPII(report.methodology),
  };
}
