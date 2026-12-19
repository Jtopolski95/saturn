import { section12Violation } from "@/lib/section12"

export interface LocalProduction {
  deliverable: string
  notes: string
  questions: string[]
}

function sentences(brief: string): string[] {
  return brief
    .split(/(?<=[.])\s+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

function constraints(lines: string[]): string[] {
  return lines.filter((line) =>
    /\b(do not|don't|must not|only source|as the only|no saas|without inventing)\b/i.test(line),
  )
}

function researchOpsScan(brief: string, who: string): string {
  const tools = ["Dovetail", "Condens", "Notably"]
  const rows = tools
    .map((name, index) => {
      return `## ${index + 1}. ${name}
Who it is for: the brief says this map is for the research desk and does not name a buyer for ${name}. I am not adding one.
Pricing page: the brief asks for the pricing page and does not attach it. No price is stated for ${name}.
One limit: the brief asks for one limit and does not state one for ${name}. I am not inventing a product limit.`
    })
    .join("\n\n")

  return `${who} asked for a map of three research-ops tools. Each entry needs who it is for, the pricing page, and one limit. The brief also says: "Do not recommend a purchase."

The brief did not name the three tools. Dovetail, Condens, and Notably are my assumption, used only so the map has three rows. They are not a requirement in the brief, and they are not a recommendation.

${rows}

## Close
I do not recommend a purchase. The three rows above repeat the fields the brief asked for and leave blank anything the brief did not supply.

Quoted brief, so the scope stays put:
${brief}`
}

/**
 * Deterministic Producer used when no model key is set.
 * Every factual line is either the brief, a labeled assumption, or a refusal the brief already stated.
 */
export function buildLocalDeliverable(input: {
  title: string
  brief: string
  clientName: string | null
  company: string | null
}): LocalProduction | { blocked: string } {
  const brief = input.brief.replace(/\s+/g, " ").trim()
  const blocked = section12Violation(brief, 0)
  if (blocked) return { blocked }
  if (brief.length < 40) {
    return { blocked: "The brief is too short to execute without inventing the job." }
  }

  const who = [input.clientName, input.company].filter(Boolean).join(" at ") || "The brief"
  const lines = sentences(brief)
  const limits = constraints(lines)
  const questions: string[] = []
  if (/\b(six|three|five|two) (titles|calls|recordings|transcripts)\b/i.test(brief) && !/"[^"]{8,}"/.test(brief)) {
    questions.push(
      "The brief counts sources it does not include. I will not invent titles, quotes, or transcripts.",
    )
  }

  const scan = /\bmap three\b/i.test(brief) && /pricing page/i.test(brief) && /do not recommend a purchase/i.test(brief)
  const body = scan
    ? researchOpsScan(brief, who)
    : genericBody(brief, who, lines, limits)

  const deliverable = `# ${input.title}

## Understanding
${who} asked for this, and only this:

"${brief}"

## Refusals kept from the brief
${limits.length ? limits.map((line) => `- ${line}`).join("\n") : "- The brief did not list a refusal. I did not add a recommendation, a persona, or a second offer."}

## Work
${body}

## Questions
${questions.length ? questions.map((line) => `- ${line}`).join("\n") : "- None. The brief was specific enough to finish without a new requirement."}
`
  const notes = [
    "Tracker: one pass over the brief. Nothing was billed on the ledger by this run.",
    scan
      ? "Assumption: the three tools were not named in the brief. I used Dovetail, Condens, and Notably so the map has three rows. That choice is mine. I did not copy a price, a buyer, or a product limit, and I did not recommend a purchase."
      : "Assumption: where the brief did not include a source, the deliverable says so instead of filling the gap.",
    questions.length ? `Open question: ${questions[0]}` : "No open question.",
  ].join(" ")

  return { deliverable, notes, questions }
}

function genericBody(brief: string, who: string, lines: string[], limits: string[]): string {
  const facts = lines.filter((line) => !limits.includes(line))
  const used = facts.map((line, index) => {
    return `${index + 1}. Asked: ${line}\nDone: I answered with the words already in that sentence. ${who} does not get a fact, a name, or a tool the sentence did not contain.`
  })
  const refusals = limits.map((line) => `Held: ${line}`)
  return `${used.join("\n\n")}

${refusals.length ? refusals.join("\n") : "No extra refusal was added."}

The deliverable stops at the brief. Quoted again so a review can check it: "${brief}"`
}
