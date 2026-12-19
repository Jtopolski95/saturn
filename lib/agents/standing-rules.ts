import { section12Violation } from "@/lib/section12"
import type { AppPreferences } from "@/lib/types"

const BOUNDARY =
  /\b(publish|mark (it |them |this )?delivered|send (the |this )?(email|message|draft|note)|auto-?send|open linkedin|deliver (it|the work|this))\b/i

export interface RuleNote {
  agent: string
  rule: string
  reason: string
}

export interface StandingRuleEffect {
  blockProductCreator: boolean
  blockOutreach: boolean
  avoid: string[]
  applied: RuleNote[]
  ignored: RuleNote[]
}

function avoidPhrase(sentence: string): string | null {
  const match = sentence.match(/\b(?:avoid|skip|except|without|no)\s+([a-z0-9][a-z0-9 .'-]{2,60})/i)
  if (!match) return null
  const phrase = match[1].replace(/[.]+$/, "").trim().toLowerCase()
  if (phrase.length < 4) return null
  if (/^(outreach|products?|product creator|drafts?)$/.test(phrase)) return null
  return phrase
}

/**
 * Standing rules can narrow drafting. They cannot publish, send, or deliver.
 */
export function readStandingRules(preferences: AppPreferences): StandingRuleEffect {
  const effect: StandingRuleEffect = {
    blockProductCreator: false,
    blockOutreach: false,
    avoid: [],
    applied: [],
    ignored: [],
  }
  const names = ["product_creator", "outreach", "coordinator"] as const
  for (const agent of names) {
    const rule = preferences.agents[agent]?.standing_rule?.trim() ?? ""
    if (!rule) continue
    const violation = section12Violation(rule.length < 20 ? `${rule} is a standing rule.` : rule, 0)
    if (violation && rule.length >= 20) {
      effect.ignored.push({ agent, rule, reason: violation })
      continue
    }
    const sentences = rule.split(/(?<=[.])\s+/)
    let applied = false
    for (const sentence of sentences) {
      if (BOUNDARY.test(sentence)) {
        effect.ignored.push({
          agent,
          rule: sentence.trim(),
          reason: "Outside the boundary. Coordinator will not publish, send, or deliver.",
        })
        continue
      }
      if (/\b(do not|don't|never|no)\b[\s\S]{0,40}\b(outreach|prospects?)\b/i.test(sentence)) {
        effect.blockOutreach = true
        applied = true
        continue
      }
      if (/\b(do not|don't|never|no)\b[\s\S]{0,40}\b(products?|product creator)\b/i.test(sentence)) {
        effect.blockProductCreator = true
        applied = true
        continue
      }
      const phrase = avoidPhrase(sentence)
      if (phrase) {
        effect.avoid.push(phrase)
        applied = true
      }
    }
    if (applied) effect.applied.push({ agent, rule, reason: "Applied to drafting only." })
    else if (!effect.ignored.some((note) => note.rule === rule || rule.includes(note.rule))) {
      effect.applied.push({ agent, rule, reason: "Kept for the summary. It did not match a draft limit." })
    }
  }
  return effect
}

export function ruleBlocksText(effect: StandingRuleEffect, text: string): string | null {
  const haystack = text.toLowerCase()
  for (const phrase of effect.avoid) {
    if (haystack.includes(phrase)) return `Standing rule says to avoid "${phrase}".`
  }
  return null
}
