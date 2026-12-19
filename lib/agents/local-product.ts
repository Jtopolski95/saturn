import { textField } from "@/lib/format"
import type { ChecklistItem, Opportunity, ProductFile, Profile } from "@/lib/types"

export type ProductKind = "guide" | "prompt" | "template" | "tool"

export interface LocalProductDraft {
  title: string
  description: string
  sales_copy: string
  price: number
  files: ProductFile[]
  platform: string
  launch_checklist: ChecklistItem[]
}

function clean(text: string | null | undefined): string {
  return (text ?? "").replace(/\s+/g, " ").trim()
}

function firstSentence(text: string | null | undefined): string {
  const value = clean(text)
  const match = value.match(/^.{30,240}?[.]/)
  return match?.[0] ?? value.slice(0, 200)
}

function detectKind(opportunity: Opportunity): ProductKind {
  const title = (opportunity.title ?? "").toLowerCase()
  const description = (opportunity.description ?? "").toLowerCase()
  // Title wins. A field guide that says "not another prompt dump" is still a guide.
  if (/\bfield guide\b|\bguide\b/.test(title)) return "guide"
  if (/\btypescript\b|\bcli\b|command-line|\btool\b/.test(title)) return "tool"
  if (/\bprompts?\b/.test(title)) return "prompt"
  if (/\btemplate\b|\bchecklist\b|\bnotion\b/.test(title)) return "template"
  if (/\btypescript\b|\bcli\b|command-line/.test(description)) return "tool"
  if (/\bprompt pack\b/.test(description)) return "prompt"
  if (/\bprompts?\b/.test(description) && !/not another prompt/.test(description)) return "prompt"
  if (/\btemplate\b|\bnotion\b/.test(description)) return "template"
  return "guide"
}

function suggestPrice(opportunity: Opportunity): number {
  const revenue = opportunity.estimated_revenue ?? 0
  if (revenue >= 3000) return 49
  if (revenue >= 1400) return 39
  if (revenue >= 700) return 29
  return 19
}

function platformFor(kind: ProductKind): string {
  return kind === "tool" ? "own_site" : "gumroad"
}

function productTitle(opportunity: Opportunity): string {
  const raw = (opportunity.title ?? "Untitled idea")
    .replace(/^(field guide|productized|small typescript tool|annotated public-filing memo)\s*:\s*/i, "")
    .trim()
  const titled = raw.charAt(0).toUpperCase() + raw.slice(1)
  return titled.length > 90 ? `${titled.slice(0, 87).trimEnd()}.` : titled
}

function slug(title: string): string {
  const value = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
  return value || "draft"
}

function checklist(title: string, price: number, platform: string): ChecklistItem[] {
  return [
    {
      id: "example",
      label: `Use the worked example in “${title}” on one real task of yours`,
      done: false,
    },
    {
      id: "copy",
      label: "Read the sales copy aloud and cut a sentence you would not say",
      done: false,
    },
    {
      id: "price",
      label: `Confirm $${price} on ${platform} is the price you will charge`,
      done: false,
    },
    {
      id: "assets",
      label: "Open every file and fix one line that is still too vague",
      done: false,
    },
    {
      id: "hold",
      label: "Keep the status as draft. This screen does not publish.",
      done: false,
    },
  ]
}

function guideFiles(title: string, job: string, plan: string, hours: number): ProductFile[] {
  return [
    {
      name: `${slug(title)}-guide.md`,
      kind: "markdown",
      content: `# ${title}

## The job
${job}

This is a field guide, not a prompt dump. A buyer should be able to finish one real piece of work with it in a sitting.

## What you refuse
- Do not invent a requirement the brief did not name.
- Do not automate a platform that bans bots, and do not tell the buyer to.
- Do not promise income. The only promise is a finished artifact.

## Method
1. Write the outcome in one paragraph a client could accept without a call.
2. List the only sources the work may use. Anything not listed is out of bounds.
3. Write three non-goals. Start from this constraint: ${plan}
4. Produce one artifact. Budget about ${hours} hours for the whole draft, not an open-ended research project.
5. Review with three yes/no checks: the outcome is still true, every claim has a source you listed, and no non-goal crept back in.

## Review pass
Read the draft once looking only for invented requirements. Delete them. Do not replace them with a cleverer invention.

## Leave-behind
The buyer keeps the one-page brief: outcome, sources, non-goals, and the three checks.
`,
    },
    {
      name: "worked-example.md",
      kind: "markdown",
      content: `# Worked example

Situation, in the buyer's words: ${job}

## Before
"Look into this and write something useful."

## After
Outcome: one artifact a stranger could use without asking what you meant.
Sources: only the public pages and notes named in the brief.
Non-goals: no roadmap, no persona the sources do not support, no outreach sent on the buyer's behalf.
Next action: ${plan}

## Checks
- Could the buyer hand this to a colleague without a preface?
- Is every number either from a named source or marked as an estimate?
- Did you stop when the outcome was met?
`,
    },
  ]
}

function promptFiles(title: string, job: string, plan: string): ProductFile[] {
  return [
    {
      name: "prompt-pack.md",
      kind: "markdown",
      content: `# ${title}

Use these in order. Do not paste a transcript or a customer list into a tool you would not show the customer.

## 1. Plan the session
You are preparing a working session for this job: ${job}
Write a 25-minute plan with five questions. Each question must ask for a past event, not a hypothetical. End the plan with what decision the session is supposed to change. Do not add a pitch.

## 2. Separate the notes
You are sorting notes from that session.
Split every line into one of three labels: quote, inference, or action.
If a line is not something the person said, it cannot be a quote.
If you cannot name the decision an action changes, delete the action.
Do not build a persona the notes do not support.

## 3. Write the memo
Write a memo of at most 400 words.
Open with the decision. Then three quotes. Then the inferences, each one labeled as an inference.
Close with this next step, rewritten in the buyer's voice: ${plan}
Refuse any recommendation that needs a fact you were not given.
`,
    },
    {
      name: "note-template.md",
      kind: "markdown",
      content: `# Note template

Session:
Decision this session is for:

## Quotes
- 

## Inferences
Label each one. If you did not hear it, it is an inference.

## Actions
One action. If there is no action, write "no action."

## What this pack will not do
It will not send a message, scrape a directory, or invent a buyer you did not speak to.
`,
    },
  ]
}

function templateFiles(title: string, job: string, plan: string): ProductFile[] {
  return [
    {
      name: "filled-example.md",
      kind: "markdown",
      content: `# Filled example: ${title}

The example below is already filled. The blank shell is in the other file. Sell both. A blank shell alone is not a product.

## Job
${job}

## Outcome
One page a buyer can reuse without hiring you for the thinking.

## Sources the example used
The description of the opportunity and the next action already chosen: ${plan}

## Non-goals
No ads. No list you do not have. No claim that this publishes itself.

## Monday move
${plan}
`,
    },
    {
      name: "template.md",
      kind: "markdown",
      content: `# ${title}

Copy this after you have read the filled example. Fill it with your own sources. Do not leave the headings as the product.

## Job
Who is this for, and what are they trying to finish this week?

## Outcome
What does done look like, in one paragraph they could accept?

## Sources
List only what the work may use.

## Non-goals
Write the requirements you do not want invented.

## Monday move
One action. If there is no action, write "no action."

## Check
Could a stranger follow this without a call? If not, the outcome is still vague.
`,
    },
  ]
}

function toolFiles(title: string, job: string, plan: string): ProductFile[] {
  const file = slug(title)
  return [
    {
      name: `${file}.ts`,
      kind: "typescript",
      content: `/**
 * ${title}
 * Turns notes the user already has into a brief.
 * It does not fetch pages, send messages, or call a model.
 */

export function buildBrief(notes: string): string {
  const source = notes.replace(/\\s+/g, " ").trim()
  if (source.length < 40) {
    throw new Error("Paste at least a paragraph of notes you already have.")
  }
  const sentences = source.split(/(?<=[.])\\s+/).filter((line) => line.length > 30)
  const quotes = sentences.slice(0, 4)
  const lines = [
    "# Brief",
    "",
    "## Job",
    ${JSON.stringify(job)},
    "",
    "## Notes kept as quotes",
    ...quotes.map((line) => "- " + line),
    "",
    "## Inferences",
    "Anything not listed above is an inference. Label it or delete it.",
    "",
    "## Next action",
    ${JSON.stringify(plan)},
    "",
    "## Non-goals",
    "- Do not invent a requirement that is not in the notes.",
    "- Do not send this brief anywhere.",
  ]
  return lines.join("\\n")
}
`,
    },
    {
      name: "readme.md",
      kind: "markdown",
      content: `# ${title}

A local script. You run it on notes you already have. It does not browse, log in, or send anything.

## What it does
Given a paragraph, \`buildBrief\` returns a markdown brief: the job, up to four sentences kept as quotes, a place for inferences, and one next action.

The job this draft was written for: ${job}

## How to try it
Paste a real paragraph into \`buildBrief\`. If the paragraph is shorter than a few sentences, it should refuse. That refusal is the point.

## What you still do by hand
${plan}

Ship the file and this readme together. The readme without the script is not the product.
`,
    },
  ]
}

/**
 * Deterministic Product Creator used when no model key is set.
 * Follows prompts/product_creator.txt: a specific draft, sales copy, price, files, and a checklist.
 * The checklist is unchecked. Nothing here is published.
 */
export function buildLocalProduct(
  opportunity: Opportunity,
  profile: Profile,
): LocalProductDraft {
  const kind = detectKind(opportunity)
  const title = productTitle(opportunity)
  const price = suggestPrice(opportunity)
  const platform = platformFor(kind)
  const job = firstSentence(opportunity.description) || title
  const plan =
    textField(opportunity.raw_data, "action_plan") ||
    "Finish one artifact a buyer could use without a call, then stop."
  const name = profile.full_name?.trim() || "The author"
  const hours = opportunity.estimated_hours ?? 8
  const files =
    kind === "prompt"
      ? promptFiles(title, job, plan)
      : kind === "tool"
        ? toolFiles(title, job, plan)
        : kind === "template"
          ? templateFiles(title, job, plan)
          : guideFiles(title, job, plan, hours)

  const kindLabel =
    kind === "prompt"
      ? "a prompt pack"
      : kind === "tool"
        ? "a small local script and its readme"
        : kind === "template"
          ? "a filled example plus the shell"
          : "a field guide and a worked example"

  const description = `${name} drafted ${title} for a buyer who already has this problem: ${job} It is ${kindLabel}, priced as a single digital file, not a retainer and not a course.`

  const sales_copy = `${title}
A specific draft for one job, not a generic kit.

${job}

${name} would sell this under their own name. The differentiation is the filled example and the refusal list: no invented requirements, no automated outreach, no income promise.

You get:
- ${files[0]?.name ?? "The main file"}: the piece a buyer can use today
- ${files[1]?.name ?? "The second file"}: the example or the instructions that keep the first file honest
- A price of $${price} on ${platform}, chosen against the revenue estimate of $${opportunity.estimated_revenue ?? 0} for the whole offer, not as a 90-day forecast
- A publish checklist you complete yourself

Next action this draft assumes: ${plan}

This file is a draft. Generating it does not publish it.`

  return {
    title,
    description,
    sales_copy,
    price,
    files,
    platform,
    launch_checklist: checklist(title, price, platform),
  }
}
