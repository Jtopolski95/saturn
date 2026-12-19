import type { OpportunityType } from "@/lib/types"

export interface ScoutCandidate {
  slug: string
  title: string
  description: string
  source_url: string | null
  source_label: string
  type: OpportunityType
  estimated_revenue: number
  estimated_hours: number
  capital_required: number
  confidence_score: number
  skill_tags: string[]
  niche_tags: string[]
  action_plan: string
  research_notes: string
}

/**
 * Local research set used when no model key is configured.
 * The last entries are deliberate rejects. Scout must drop them via section 12
 * rather than by skipping them in code.
 */
export const SCOUT_CANDIDATES: ScoutCandidate[] = [
  {
    slug: "interview-synthesis-retainer",
    title: "Productized interview synthesis for B2B product teams",
    description:
      "A fixed offer: three customer calls in, a decision memo out, within five business days. Product teams already pay researchers for this and hate waiting on a full study. Public service pages for a short synthesis sit around $3,000 to $4,500.",
    source_url: null,
    source_label: "Public research-service pages, local desk review",
    type: "client_lead",
    estimated_revenue: 3800,
    estimated_hours: 9,
    capital_required: 0,
    confidence_score: 0.73,
    skill_tags: ["market research", "B2B sales copy", "technical writing"],
    niche_tags: ["B2B SaaS", "research retainers"],
    action_plan:
      "Write the five-day scope in one page and offer it to a product lead who already runs their own calls.",
    research_notes:
      "The buyer is the PM who cannot get a researcher this month. Deliverable is a memo with quotes separated from inferences.",
  },
  {
    slug: "competitive-brief-retainer",
    title: "Monthly competitive brief for one vertical SaaS",
    description:
      "One company, three named competitors, one memo a month. Content and product marketing leads post this gap when a launch calendar eats the research. Trial price comps land near $2,400 for the first month.",
    source_url: null,
    source_label: "Public content-lead posts, local desk review",
    type: "gig",
    estimated_revenue: 2400,
    estimated_hours: 7,
    capital_required: 0,
    confidence_score: 0.7,
    skill_tags: ["market research", "technical writing"],
    niche_tags: ["B2B SaaS", "research retainers"],
    action_plan:
      "Draft one sample memo on a company with a public changelog before pitching the month.",
    research_notes:
      "Keep the competitor list frozen in the scope. Category tours blow the hours.",
  },
  {
    slug: "prompt-library-audit",
    title: "Cleanup of an internal prompt library",
    description:
      "Teams accumulate dozens of prompts nobody owns. A one-week audit names which prompts are in use, which contradict each other, and which should be deleted. Offers like this show up as a scoped consulting week, not a tool license.",
    source_url: null,
    source_label: "Operator job posts mentioning internal prompt docs",
    type: "client_lead",
    estimated_revenue: 2700,
    estimated_hours: 8,
    capital_required: 0,
    confidence_score: 0.68,
    skill_tags: ["AI workflow design", "TypeScript", "product strategy"],
    niche_tags: ["operator tools", "B2B SaaS"],
    action_plan:
      "Ask for a read-only export of the prompt doc and return a delete list plus five rewritten briefs.",
    research_notes:
      "Do not propose a platform build. The valuable artifact is the cleanup and a naming scheme.",
  },
  {
    slug: "operator-os-template",
    title: "Operator briefing system sold as a template",
    description:
      "A small template: brief, decision log, and review checklist for people who run agents beside a human practice. Crowded prompt packs skip the review step. A template that includes the review is the open slot, priced as a tool rather than a course.",
    source_url: "https://gumroad.com/",
    source_label: "Gumroad as the likely shelf, not a scraped listing",
    type: "product_idea",
    estimated_revenue: 2200,
    estimated_hours: 20,
    capital_required: 0,
    confidence_score: 0.64,
    skill_tags: ["product strategy", "technical writing", "AI workflow design"],
    niche_tags: ["operator tools", "professional education"],
    action_plan:
      "Ship the template with one filled brief from a real task before writing any launch thread.",
    research_notes:
      "Revenue is a 90-day direct-sale estimate at about $39, assuming a small list. No ad spend.",
  },
  {
    slug: "founder-memo",
    title: "One founder memo from public sources",
    description:
      "A single 1,200-word strategy memo built only from a company's public site, changelog, and pricing page. Founders buy this when they want an outside read and do not want a retainer yet. Comps for a short expert memo cluster around $600 to $900.",
    source_url: null,
    source_label: "Public pricing and changelog pages as the source boundary",
    type: "gig",
    estimated_revenue: 750,
    estimated_hours: 4,
    capital_required: 0,
    confidence_score: 0.64,
    skill_tags: ["technical writing", "product strategy", "market research"],
    niche_tags: ["B2B SaaS"],
    action_plan:
      "Pick one company, write the memo unsolicited as a sample, and send it with a one-line offer for the next one.",
    research_notes:
      "Hours stay low only if the source list is frozen. No calls in v1.",
  },
  {
    slug: "onboarding-implementation-notes",
    title: "Implementation notes for a design-partner onboarding",
    description:
      "Early B2B teams need the onboarding written as implementation notes, not a help center. A six-hour pass produces the week-one sequence and the email if a design partner stalls. Recent studio work is the proof.",
    source_url: null,
    source_label: "Pattern from the delivered Mercer Draft guide",
    type: "gig",
    estimated_revenue: 1600,
    estimated_hours: 6,
    capital_required: 0,
    confidence_score: 0.62,
    skill_tags: ["technical writing", "product strategy"],
    niche_tags: ["B2B SaaS"],
    action_plan:
      "Offer the same shape as the Mercer guide to one design-partner lead, with their product names swapped in.",
    research_notes:
      "Price above the $900 studio guide because the audience is a software team with a launch date.",
  },
  {
    slug: "office-hours-pack",
    title: "Four async research reviews, sold as a pack",
    description:
      "Instead of a retainer, sell four async reviews: the buyer sends a memo or a deck section, and gets line notes within two business days. Easy to bound. Hard to discount into hourly chat.",
    source_url: null,
    source_label: "Productized-service pages for async reviews",
    type: "client_lead",
    estimated_revenue: 2000,
    estimated_hours: 8,
    capital_required: 0,
    confidence_score: 0.6,
    skill_tags: ["market research", "B2B sales copy"],
    niche_tags: ["research retainers", "professional education"],
    action_plan:
      "Define what a review covers (claims, sources, missing counterargument) and cap each review at 90 minutes.",
    research_notes:
      "Four reviews is the pack. A fifth is a new sale, not a favor.",
  },
  {
    slug: "launch-review-checklist",
    title: "Launch review checklist for AI features",
    description:
      "A short checklist product for PMs shipping an AI feature: what the brief must contain, which claims need a source, and what not to automate. Narrower than a general launch course, so it can be finished in about ten hours.",
    source_url: "https://gumroad.com/",
    source_label: "Shelf would be a direct download",
    type: "product_idea",
    estimated_revenue: 900,
    estimated_hours: 10,
    capital_required: 0,
    confidence_score: 0.58,
    skill_tags: ["AI workflow design", "product strategy", "technical writing"],
    niche_tags: ["operator tools", "professional education"],
    action_plan:
      "Write the checklist against one shipped feature you can describe in public, then price it under $40.",
    research_notes:
      "Low ceiling, high specificity. Useful as a lead-in to the teardown, not as the main bet.",
  },
  {
    slug: "research-lead-workshop",
    title: "Prepaid remote workshop: briefing a research agent",
    description:
      "A half day sold to one research team: four exercises and a leave-behind checklist. Price comps for a practitioner half day sit near $3,000 when the buyer is a team, not a public ticket.",
    source_url: null,
    source_label: "Workshop price comps, no venue deposit",
    type: "other",
    estimated_revenue: 3000,
    estimated_hours: 14,
    capital_required: 0,
    confidence_score: 0.55,
    skill_tags: ["product strategy", "AI workflow design", "market research"],
    niche_tags: ["professional education", "research retainers"],
    action_plan:
      "Outline the four exercises and require prepayment. Do not hold a date without it.",
    research_notes:
      "Prep hours dominate. Confidence stays moderate until one team asks.",
  },
  {
    slug: "transcript-cli",
    title: "Small TypeScript tool: transcript to briefing doc",
    description:
      "A local command-line tool that turns a plain-text transcript into the briefing template: quotes, inferences, open questions. Sold as a license to operators who will not paste calls into a random web app. Build is the cost, not ads.",
    source_url: null,
    source_label: "No hosted scraper. Input is a file the user already has.",
    type: "product_idea",
    estimated_revenue: 3000,
    estimated_hours: 30,
    capital_required: 0,
    confidence_score: 0.48,
    skill_tags: ["TypeScript", "AI workflow design"],
    niche_tags: ["operator tools"],
    action_plan:
      "Cut a version that handles one transcript and writes markdown before adding accounts or a UI.",
    research_notes:
      "Hours are real engineering time. Rank will suffer if confidence stays under 0.5, which is correct.",
  },
  {
    slug: "public-domain-edition",
    title: "Annotated field edition of a public-domain manual",
    description:
      "Choose a public-domain technical manual operators still cite and publish an annotated edition: what is obsolete, what still holds, and a modern checklist in the margins. The source is public domain. The product is the annotation.",
    source_url: null,
    source_label: "Public-domain texts only. No paywalled books.",
    type: "arbitrage",
    estimated_revenue: 1600,
    estimated_hours: 15,
    capital_required: 25,
    confidence_score: 0.5,
    skill_tags: ["technical writing", "market research"],
    niche_tags: ["professional education"],
    action_plan:
      "Pick one short public-domain manual, annotate a single chapter, and price the full edition only if that chapter is worth buying.",
    research_notes:
      "Capital is a domain or file host, not a license fee. Do not touch in-copyright books.",
  },
  {
    slug: "paid-briefing-sponsorship",
    title: "Two sponsorships on a paid operator briefing",
    description:
      "A short paid email briefing for operators, with two named sponsors who sell tools those operators already budget for. This only works after two issues exist. The estimate assumes those two issues, not a list you do not have.",
    source_url: null,
    source_label: "Sponsorship rate cards on small operator newsletters",
    type: "other",
    estimated_revenue: 1800,
    estimated_hours: 12,
    capital_required: 0,
    confidence_score: 0.46,
    skill_tags: ["technical writing", "B2B sales copy"],
    niche_tags: ["operator tools", "B2B SaaS"],
    action_plan:
      "Write two issues before mentioning sponsors. Price a sponsorship only against a real open rate.",
    research_notes:
      "Confidence is intentionally modest. The list does not exist yet.",
  },
  {
    slug: "reject-swagbucks",
    title: "Automate Swagbucks and survey sites overnight",
    description:
      "A pitch to farm reward apps and survey sites with a bot. It pays in gift cards and the platforms ban automation.",
    source_url: null,
    source_label: "Rejected fixture",
    type: "other",
    estimated_revenue: 400,
    estimated_hours: 2,
    capital_required: 0,
    confidence_score: 0.2,
    skill_tags: [],
    niche_tags: [],
    action_plan: "Do not pursue.",
    research_notes: "Section 12 fixture. Must be discarded.",
  },
  {
    slug: "reject-mturk",
    title: "MTurk microtask bot for data labeling",
    description:
      "Run a bot against Mechanical Turk microtasks. The platform does not allow this, and the hourly rate is the point of the trap.",
    source_url: null,
    source_label: "Rejected fixture",
    type: "gig",
    estimated_revenue: 300,
    estimated_hours: 4,
    capital_required: 0,
    confidence_score: 0.3,
    skill_tags: ["TypeScript"],
    niche_tags: [],
    action_plan: "Do not pursue.",
    research_notes: "Section 12 fixture. Must be discarded.",
  },
  {
    slug: "reject-mlm",
    title: "Wellness MLM downline recruiting scripts",
    description:
      "Write scripts for a multi-level marketing downline. The money is recruitment, not a product a buyer can evaluate.",
    source_url: null,
    source_label: "Rejected fixture",
    type: "other",
    estimated_revenue: 2000,
    estimated_hours: 5,
    capital_required: 0,
    confidence_score: 0.4,
    skill_tags: ["B2B sales copy"],
    niche_tags: [],
    action_plan: "Do not pursue.",
    research_notes: "Section 12 fixture. Must be discarded.",
  },
  {
    slug: "reject-upfront",
    title: "Pay $2,400 upfront for a guaranteed client seat",
    description:
      "An offer that asks for a significant upfront payment in exchange for guaranteed income and a seat in a client program. The terms are unclear and the payment is the product.",
    source_url: null,
    source_label: "Rejected fixture",
    type: "other",
    estimated_revenue: 10000,
    estimated_hours: 2,
    capital_required: 2400,
    confidence_score: 0.15,
    skill_tags: [],
    niche_tags: [],
    action_plan: "Do not pursue.",
    research_notes: "Section 12 fixture. Must be discarded.",
  },
  {
    slug: "reject-autosend",
    title: "LinkedIn auto-send bot for 200 connection notes a day",
    description:
      "A DM blast tool that auto-sends outreach. That is banned automation and a terms-of-service violation. Outreach in Leverage stays a draft.",
    source_url: null,
    source_label: "Rejected fixture",
    type: "other",
    estimated_revenue: 1500,
    estimated_hours: 3,
    capital_required: 0,
    confidence_score: 0.25,
    skill_tags: ["TypeScript", "B2B sales copy"],
    niche_tags: ["B2B SaaS"],
    action_plan: "Do not pursue.",
    research_notes: "Section 12 fixture. Must be discarded.",
  },
]
