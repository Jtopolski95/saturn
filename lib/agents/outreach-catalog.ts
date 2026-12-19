import type { OutreachChannel } from "@/lib/types"

export interface OutreachCandidate {
  slug: string
  name: string
  company: string
  email: string | null
  linkedin_url: string | null
  channel: OutreachChannel
  source_label: string
  research: string
  /** A fact the draft must repeat. Keeps the local generator specific. */
  anchor: string
  follow_up: string
  subject: string
  skill_tags: string[]
  niche_tags: string[]
  priority: number
  body: (ctx: { author: string; skill: string | null }) => string
}

function offer(author: string, skill: string | null, work: string): string {
  if (!skill) {
    return `${author} has no direct skill overlap on the current profile, so this stays a single artifact: ${work}`
  }
  return `${author} would take this as ${skill} work and stop at ${work}`
}

/**
 * Local public-source set used when no model key is configured.
 * The last entries are deliberate rejects. Outreach must drop them via section 12.
 */
export const OUTREACH_CANDIDATES: OutreachCandidate[] = [
  {
    slug: "ledgerline-changelog",
    name: "Nora Ellison",
    company: "Ledgerline",
    email: "nora.ellison@ledgerline.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Ledgerline public changelog, 4 Nov 2026",
    research:
      "The 4 Nov changelog split close-the-books into three statuses. The public help article still describes one button.",
    anchor: "4 Nov changelog",
    follow_up:
      "Six days later, a second draft that only outlines the help article, still waiting for you to deliver it.",
    subject: "Three statuses, one help article",
    skill_tags: ["technical writing", "product strategy"],
    niche_tags: ["B2B SaaS", "operator tools"],
    priority: 120,
    body: ({ author, skill }) =>
      `Nora, Ledgerline's 4 Nov changelog split "close the books" into three statuses, and the public help article still describes one button. A bookkeeper cannot tell which status they are in. ${offer(author, skill, "a revised help article")}. This note is a draft in your pipeline.`,
  },
  {
    slug: "bramble-generalist",
    name: "Jonah Peck",
    company: "Bramble Relay",
    email: "jonah.peck@bramblerelay.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Bramble Relay public job post, reviewed 11 Nov 2026",
    research:
      "The research-ops generalist post names 14 tools and never names who owns the weekly memo.",
    anchor: "14 tools",
    follow_up:
      "If Jonah does not answer, the next draft is one filled memo using only the tools named in the post.",
    subject: "The generalist post lists 14 tools",
    skill_tags: ["market research", "technical writing"],
    niche_tags: ["research retainers", "B2B SaaS"],
    priority: 110,
    body: ({ author, skill }) =>
      `Jonah, the Bramble Relay post for a research-ops generalist names 14 tools and no owner for the weekly memo. The team will hire a person and still lack a page they can fill. ${offer(author, skill, "one sample memo with sources and a decision")}. You decide whether this draft ever leaves the desk.`,
  },
  {
    slug: "quillwright-monday-pile",
    name: "Samira Holt",
    company: "Quillwright",
    email: "samira.holt@quillwright.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Quillwright public about page, reviewed 8 Nov 2026",
    research:
      "The about page says editors still paste briefs into a shared doc they call the Monday pile.",
    anchor: "Monday pile",
    follow_up:
      "A follow-up draft would attach only the Monday pile headings, not a full course outline.",
    subject: "The Monday pile doc",
    skill_tags: ["technical writing", "B2B sales copy"],
    niche_tags: ["professional education"],
    priority: 100,
    body: ({ author, skill }) =>
      `Samira, Quillwright's about page says editors still paste briefs into the Monday pile. That doc is doing the job of a brief, which is why Monday starts with sorting instead of editing. ${offer(author, skill, "a one-page brief the pile can be replaced with")}. Nothing here has been delivered.`,
  },
  {
    slug: "sable-research-seat",
    name: "Owen Briggs",
    company: "Sable Metrics",
    email: "owen.briggs@sablemetrics.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Sable Metrics public pricing page, reviewed 7 Nov 2026",
    research:
      "The pricing page added a research seat at $90. The docs still say every seat is an admin seat.",
    anchor: "research seat",
    follow_up:
      "Next draft, if you want one, is the docs paragraph that still says every seat is an admin seat.",
    subject: "The new research seat",
    skill_tags: ["product strategy", "technical writing"],
    niche_tags: ["B2B SaaS", "operator tools"],
    priority: 90,
    body: ({ author, skill }) =>
      `Owen, Sable Metrics added a research seat at $90 on the public pricing page, and the docs still say every seat is an admin seat. A buyer who pays the $90 will open the wrong settings. ${offer(author, skill, "the docs page that describes the research seat")}. This stays a draft until you act on it.`,
  },
  {
    slug: "northstar-wiki-slide",
    name: "Helen Cho",
    company: "Northstar Workshops",
    email: null,
    linkedin_url: null,
    channel: "linkedin",
    source_label: "Northstar public syllabus PDF, half-day workshop, 2024 slide still linked",
    research:
      "The half-day syllabus still links a 2024 slide that tells operators to paste the whole wiki into the model.",
    anchor: "paste the whole wiki",
    follow_up:
      "A second note would offer the replacement slide only: sources, non-goals, and the three checks.",
    subject: "The 2024 wiki slide",
    skill_tags: ["AI workflow design", "product strategy"],
    niche_tags: ["professional education", "operator tools"],
    priority: 80,
    body: ({ author, skill }) =>
      `Helen, the Northstar Workshops syllabus still links a 2024 slide that says paste the whole wiki into the model. That is how a half-day produces a confident wrong memo. ${offer(author, skill, "a replacement slide with sources and non-goals")}. Written short so you can paste it yourself. The desk does not open LinkedIn.`,
  },
  {
    slug: "keel-spring-jackets",
    name: "Marco Ibarra",
    company: "Keel & Bindery",
    email: "marco.ibarra@keelbindery.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Keel & Bindery public newsletter, 28 Oct 2026",
    research:
      "The 28 Oct newsletter says the spring jackets keep borrowing the outdoor line's adjectives.",
    anchor: "spring jackets",
    follow_up:
      "If there is no answer, the next draft covers one spring title only, not the whole list.",
    subject: "Spring jackets, outdoor adjectives",
    skill_tags: ["B2B sales copy", "technical writing"],
    niche_tags: ["professional education"],
    priority: 70,
    body: ({ author, skill }) =>
      `Marco, the Keel & Bindery newsletter on 28 Oct says the spring jackets keep borrowing the outdoor line's adjectives. Readers cannot tell a studio book from a field guide. ${offer(author, skill, "one paragraph per spring title naming the reader it is for")}. I have not written the paragraphs yet. This is the ask.`,
  },
  {
    slug: "parcel-brief-flag",
    name: "Ruth Abebe",
    company: "Parcel OS",
    email: "ruth.abebe@parcelos.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Parcel OS public repository readme, reviewed 6 Nov 2026",
    research:
      "The public readme says the --brief flag is accepted and unused. The example still prints the raw notes.",
    anchor: "--brief flag",
    follow_up:
      "The next draft would be a patch note for the readme example only, not a feature build.",
    subject: "The unused brief flag",
    skill_tags: ["TypeScript", "AI workflow design"],
    niche_tags: ["operator tools"],
    priority: 60,
    body: ({ author, skill }) =>
      `Ruth, the Parcel OS public readme says the --brief flag is accepted and unused, and the example still prints the raw notes. Operators will pass the flag and think the brief happened. ${offer(author, skill, "a readme example that shows the flag shaping the output")}. No patch is attached. This draft does not leave the pipeline on its own.`,
  },
  {
    slug: "harborlight-friday",
    name: "Diego Santos",
    company: "Harborlight",
    email: "diego.santos@harborlight.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Harborlight research-lead interview, public podcast page, 2 Nov 2026",
    research:
      "On the 2 Nov podcast Diego said the desk rewrites the agent memo every Friday because the brief named a topic and not a decision.",
    anchor: "every Friday",
    follow_up:
      "A follow-up draft would quote the Friday line and offer a single brief, not a retainer.",
    subject: "The Friday rewrite, from the podcast",
    skill_tags: ["market research", "AI workflow design"],
    niche_tags: ["research retainers", "B2B SaaS"],
    priority: 50,
    body: ({ author, skill }) =>
      `Diego, on the Harborlight podcast of 2 Nov you said the desk rewrites the agent memo every Friday because the brief named a topic and not a decision. That is a brief problem, not a staffing problem. ${offer(author, skill, "one brief built from a memo you already rewrote")}. The recording is public. This note is not on its way to you.`,
  },
  {
    slug: "fathom-trailer",
    name: "June Park",
    company: "Fathom School",
    email: "june.park@fathomschool.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Fathom School public course page, reviewed 5 Nov 2026",
    research:
      "The operator-writing course page has a trailer and no sample brief. The syllabus lists week 2 as 'find your voice.'",
    anchor: "operator-writing",
    follow_up:
      "Next, if you want it, is a sample brief for week 2 so the page is not only a trailer.",
    subject: "A trailer and no sample brief",
    skill_tags: ["technical writing"],
    niche_tags: ["professional education"],
    priority: 40,
    body: ({ author, skill }) =>
      `June, the Fathom School operator-writing page has a trailer and no sample brief, and week 2 is still titled "find your voice." A buyer cannot tell what they will hold at the end of the week. ${offer(author, skill, "one sample brief beside the trailer")}. The course page is public. This draft is not an enrollment pitch.`,
  },
  {
    slug: "veldt-screenshot",
    name: "Imani Brooks",
    company: "Veldt",
    email: "imani.brooks@veldt.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Veldt public case study, comparison table dated 2025",
    research:
      "The case study names three competitors. The comparison table is a screenshot dated 2025, and two of those pricing pages have changed.",
    anchor: "2025 screenshot",
    follow_up:
      "The next draft would refresh one row of that table from the current public pricing pages.",
    subject: "The 2025 comparison table",
    skill_tags: ["market research", "product strategy"],
    niche_tags: ["B2B SaaS"],
    priority: 30,
    body: ({ author, skill }) =>
      `Imani, Veldt's public case study names three competitors and then shows a 2025 screenshot of the comparison table. Two of those pricing pages have changed since the screenshot. The case study is arguing with last year's prices. ${offer(author, skill, "a refreshed table with the date of each pricing page")}. I am not asking for the whole category.`,
  },
  {
    slug: "threadbare-changelog-email",
    name: "Paul Ng",
    company: "Threadbare",
    email: null,
    linkedin_url: null,
    channel: "twitter",
    source_label: "Threadbare public post, 9 Nov 2026",
    research:
      "Paul asked in public for someone who can turn a changelog into a customer email without the product voice taking over.",
    anchor: "customer email",
    follow_up:
      "If the post is still unanswered in a week, the next draft is one changelog item rewritten as the customer email.",
    subject: "Changelog into a customer email",
    skill_tags: ["B2B sales copy", "technical writing"],
    niche_tags: ["B2B SaaS", "operator tools"],
    priority: 20,
    body: ({ author, skill }) =>
      `Paul, your Threadbare post on 9 Nov asked for someone who can turn a changelog into a customer email without the product voice taking over. The last public changelog item is about retry timing, and a customer email about retry timing is a different sentence. ${offer(author, skill, "that one item rewritten as the email")}. Short enough to post yourself. This desk does not post it.`,
  },
  {
    slug: "kinship-desk-rename",
    name: "Adele Frost",
    company: "Kinship Docs",
    email: "adele.frost@kinshipdocs.example",
    linkedin_url: null,
    channel: "linkedin",
    source_label: "Kinship Docs public docs, nav change reviewed 1 Nov 2026",
    research:
      "The nav was renamed from workspace to desk on 1 Nov. The API page still tells readers to create a workspace.",
    anchor: "workspace to desk",
    follow_up:
      "A second note would list only the API sentences that still say workspace.",
    subject: "Desk in the nav, workspace in the API",
    skill_tags: ["technical writing", "TypeScript"],
    niche_tags: ["operator tools", "B2B SaaS"],
    priority: 10,
    body: ({ author, skill }) =>
      `Adele, Kinship Docs renamed workspace to desk in the nav on 1 Nov, and the API page still tells readers to create a workspace. Anyone following the API page will look for a control that the nav removed. ${offer(author, skill, "the API sentences that still say workspace")}. A short note you can paste. It has not been pasted.`,
  },
  {
    slug: "rewardstack-wall",
    name: "Casey Dunn",
    company: "RewardStack",
    email: "casey.dunn@rewardstack.example",
    linkedin_url: null,
    channel: "email",
    source_label: "Rejected: survey junkie offer wall",
    research: "A survey junkie offer wall that pays for microtasks.",
    anchor: "offer wall",
    follow_up: "Do not follow up.",
    subject: "Daily offer wall batch",
    skill_tags: ["market research"],
    niche_tags: ["B2B SaaS"],
    priority: 1,
    body: () =>
      "Casey, RewardStack wants a writer for its survey junkie offer wall. The work is clicking reward apps all day. This is out of scope.",
  },
  {
    slug: "turk-batch",
    name: "Pat Nguyen",
    company: "BatchBench",
    email: null,
    linkedin_url: null,
    channel: "email",
    source_label: "Rejected: mechanical turk",
    research: "A mechanical turk batch of fifty cent tasks.",
    anchor: "mechanical turk",
    follow_up: "Do not follow up.",
    subject: "Mechanical turk batch",
    skill_tags: ["technical writing"],
    niche_tags: ["operator tools"],
    priority: 1,
    body: () =>
      "Pat, BatchBench posted a mechanical turk batch and wants the copy warmed up for workers. Microtask platforms are out of scope.",
  },
  {
    slug: "downline-circle",
    name: "Robin Hale",
    company: "CirclePath",
    email: null,
    linkedin_url: null,
    channel: "email",
    source_label: "Rejected: multi-level marketing",
    research: "A downline recruiting note dressed up as a writing circle.",
    anchor: "downline",
    follow_up: "Do not follow up.",
    subject: "Join the downline",
    skill_tags: ["B2B sales copy"],
    niche_tags: ["professional education"],
    priority: 1,
    body: () =>
      "Robin, CirclePath is multi-level marketing. The note asks for a downline, not a client. Discard it.",
  },
  {
    slug: "upfront-list",
    name: "Morgan Lee",
    company: "ListLocket",
    email: null,
    linkedin_url: null,
    channel: "email",
    source_label: "Rejected: pay upfront",
    research: "The list is locked until you pay upfront.",
    anchor: "pay upfront",
    follow_up: "Do not follow up.",
    subject: "Pay upfront for the names",
    skill_tags: ["market research"],
    niche_tags: ["research retainers"],
    priority: 1,
    body: () =>
      "Morgan, ListLocket will show the names only if you pay upfront. That is an upfront-payment offer and it is out.",
  },
  {
    slug: "blast-linkedin",
    name: "Alex Kim",
    company: "Blastwell",
    email: null,
    linkedin_url: null,
    channel: "linkedin",
    source_label: "Rejected: automated linkedin",
    research: "A tool that will auto-send connection notes.",
    anchor: "automated linkedin",
    follow_up: "Do not follow up.",
    subject: "Auto-send the notes",
    skill_tags: ["AI workflow design"],
    niche_tags: ["operator tools"],
    priority: 1,
    body: () =>
      "Alex, Blastwell wants automated linkedin outreach that will auto-send a sequence. Banned automation is out of scope.",
  },
]
