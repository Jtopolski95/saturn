/**
 * Spec section 12, applied to Scout, Product Creator, Outreach, Producer, and Coordinator.
 * Survey sites, reward apps, offer walls, and most microtask platforms are out.
 * So are MLMs, scams, significant upfront payments, and banned automation.
 */
export const SIGNIFICANT_UPFRONT_CAPITAL = 500

const RULES: { pattern: RegExp; reason: string }[] = [
  {
    pattern:
      /\b(mturk|mechanical turk|swagbucks|inboxdollars|survey junkie|clickworker|appen|microworkers|picoworkers|offer ?walls?|reward apps?|gpt sites?|get-paid-to|survey sites?)\b/i,
    reason:
      "Survey sites, reward apps, offer walls, and microtask platforms are out of scope.",
  },
  {
    pattern: /\b(mlm|multi-level marketing|downline|network marketing)\b/i,
    reason: "MLM-style offers are discarded.",
  },
  {
    pattern:
      /\b(guaranteed income|wire fee|crypto doubling|pay\b[\s\S]{0,40}upfront)\b/i,
    reason: "Scam pattern or an offer that requires paying upfront.",
  },
  {
    pattern:
      /\b(auto-?sends?|mass messages?|dm blasts?|bot outreach|automated linkedin|scrape and message)\b/i,
    reason: "Banned automation or a likely terms-of-service violation.",
  },
]

export function section12Violation(
  text: string,
  capitalRequired = 0,
): string | null {
  if (capitalRequired >= SIGNIFICANT_UPFRONT_CAPITAL) {
    return `Requires significant upfront capital ($${SIGNIFICANT_UPFRONT_CAPITAL}+).`
  }
  const trimmed = text.trim()
  if (trimmed.length < 20) {
    return "Unclear offer: not enough detail to act on."
  }
  for (const rule of RULES) {
    if (rule.pattern.test(trimmed)) return rule.reason
  }
  return null
}
