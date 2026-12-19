import { defaultPreferences } from "@/lib/agents/roster"
import type { DatabaseSnapshot } from "@/lib/types"

export const USER_ID = "7c1a9e2b-4d58-4f0a-9b31-6e0a1f2c8d44"

const OPP = {
  teardown: "a11a0001-0000-4000-8000-000000000001",
  retainer: "a11a0002-0000-4000-8000-000000000002",
  fieldGuide: "a11a0003-0000-4000-8000-000000000003",
  workshop: "a11a0004-0000-4000-8000-000000000004",
  filings: "a11a0005-0000-4000-8000-000000000005",
  prompts: "a11a0006-0000-4000-8000-000000000006",
  onboarding: "a11a0007-0000-4000-8000-000000000007",
  dismissed: "a11a0008-0000-4000-8000-000000000008",
} as const

const PRODUCT = {
  fieldGuide: "b22b0001-0000-4000-8000-000000000001",
  prompts: "b22b0002-0000-4000-8000-000000000002",
  filings: "b22b0003-0000-4000-8000-000000000003",
} as const

const CLIENT = {
  northline: "c33c0001-0000-4000-8000-000000000001",
  harbor: "c33c0002-0000-4000-8000-000000000002",
  kite: "c33c0003-0000-4000-8000-000000000003",
  fieldnote: "c33c0004-0000-4000-8000-000000000004",
  mercer: "c33c0005-0000-4000-8000-000000000005",
  pylon: "c33c0006-0000-4000-8000-000000000006",
} as const

const WORK = {
  northline: "d44d0001-0000-4000-8000-000000000001",
  harbor: "d44d0002-0000-4000-8000-000000000002",
  kite: "d44d0003-0000-4000-8000-000000000003",
  mercer: "d44d0004-0000-4000-8000-000000000004",
} as const

export function createSeed(): DatabaseSnapshot {
  return {
    profiles: [
      {
        id: USER_ID,
        full_name: "Jon Topolski",
        skills: [
          "technical writing",
          "market research",
          "TypeScript",
          "product strategy",
          "AI workflow design",
          "B2B sales copy",
        ],
        target_niches: [
          "operator tools",
          "B2B SaaS",
          "professional education",
          "research retainers",
        ],
        created_at: "2026-09-01T15:00:00.000Z",
      },
    ],
    opportunities: [
      {
        id: OPP.teardown,
        user_id: USER_ID,
        title: "Productized AI-ops teardown for Series A SaaS teams",
        description:
          "A fixed-scope review of how a 15 to 40 person software team briefs, reviews, and ships work with AI tools. Public founder posts and two comparable retainers sit between $3,500 and $5,000 for a one-week teardown plus a readout.",
        source_url: null,
        type: "client_lead",
        estimated_revenue: 4200,
        estimated_hours: 10,
        capital_required: 0,
        confidence_score: 0.78,
        status: "new",
        raw_data: {
          scout_slug: "seed-ai-ops-teardown",
          source_label: "Founder posts and public retainer pages, reviewed 12 Nov 2026",
          research_notes:
            "Buyers are heads of operations or the first product ops hire. They already pay for Notion, Linear, and a model API. The offer is a written teardown and a 45 minute readout, not a staff-augmentation pitch.",
          action_plan:
            "Write a one-page scope with three deliverables and send it to two operators who posted about AI process debt this month.",
        },
        created_at: "2026-11-12T14:05:00.000Z",
        updated_at: "2026-11-12T14:05:00.000Z",
      },
      {
        id: OPP.retainer,
        user_id: USER_ID,
        title: "Weekly research memo for a devtools company",
        description:
          "A four-memo trial: competitive moves, changelog diffs, and one customer-language quote per week. Devtools content leads routinely buy this from a solo researcher when the in-house team is shipping.",
        source_url: null,
        type: "gig",
        estimated_revenue: 2800,
        estimated_hours: 8,
        capital_required: 0,
        confidence_score: 0.71,
        status: "saved",
        raw_data: {
          scout_slug: "seed-devtools-memo",
          source_label: "Public content-lead job posts, reviewed 12 Nov 2026",
          research_notes:
            "Scope is one company and three named competitors. Price the trial at $2,800 for four memos, then a monthly retainer if they keep it.",
          action_plan:
            "Pick one devtools company with a public changelog and draft the first memo before asking for the trial.",
        },
        created_at: "2026-11-12T14:06:00.000Z",
        updated_at: "2026-11-12T18:20:00.000Z",
      },
      {
        id: OPP.fieldGuide,
        user_id: USER_ID,
        title: "Field guide: how operators brief AI agents",
        description:
          "A short paid guide for operators who already use agents and keep getting vague output. The differentiation is the briefing checklist and the before/after examples, not another prompt dump.",
        source_url: "https://gumroad.com/",
        type: "product_idea",
        estimated_revenue: 3600,
        estimated_hours: 22,
        capital_required: 0,
        confidence_score: 0.66,
        status: "in_progress",
        raw_data: {
          scout_slug: "seed-briefing-field-guide",
          source_label: "Gumroad discovery and operator newsletters, reviewed 2 Nov 2026",
          research_notes:
            "Similar short guides cluster at $29 to $79. A $49 price with a worked example from a real brief is the gap. First 90 day estimate assumes a small launch list, not ads.",
          action_plan:
            "Finish the worked example in the studio draft, then write the launch checklist before setting a date.",
        },
        created_at: "2026-11-02T16:00:00.000Z",
        updated_at: "2026-11-13T15:10:00.000Z",
      },
      {
        id: OPP.workshop,
        user_id: USER_ID,
        title: "Remote half-day workshop for research leads",
        description:
          "A prepaid remote workshop: how a research lead briefs an agent, reviews the output, and files the decision. Sold to one team, not a public ticketed event.",
        source_url: null,
        type: "other",
        estimated_revenue: 3500,
        estimated_hours: 18,
        capital_required: 0,
        confidence_score: 0.52,
        status: "new",
        raw_data: {
          scout_slug: "seed-research-workshop",
          source_label: "Conference workshop listings used only as price comps, reviewed 11 Nov 2026",
          research_notes:
            "Public workshop prices for a half day with a practitioner land around $3,000 to $5,000. Prep is the expensive part. Do not front venue costs.",
          action_plan:
            "Outline four exercises and a leave-behind checklist, then offer it to one research lead already in the pipeline.",
        },
        created_at: "2026-11-11T19:12:00.000Z",
        updated_at: "2026-11-11T19:12:00.000Z",
      },
      {
        id: OPP.filings,
        user_id: USER_ID,
        title: "Annotated public-filing memo for indie fund operators",
        description:
          "Package a public filing into a two-page operator memo: what changed, what it costs, and what to ignore. The source material is public. The product is the annotation.",
        source_url: "https://www.sec.gov/edgar/search/",
        type: "arbitrage",
        estimated_revenue: 1800,
        estimated_hours: 12,
        capital_required: 0,
        confidence_score: 0.57,
        status: "new",
        raw_data: {
          scout_slug: "seed-filing-memo",
          source_label: "EDGAR search, public filings only",
          research_notes:
            "This is packaging, not a data scrape of a gated platform. One memo template is already drafted in Products. The revenue estimate is a small direct sale, not a subscription promise.",
          action_plan:
            "Publish the template that is already marked ready, then write one fresh memo as the sample.",
        },
        created_at: "2026-10-20T17:40:00.000Z",
        updated_at: "2026-10-28T15:00:00.000Z",
      },
      {
        id: OPP.prompts,
        user_id: USER_ID,
        title: "Customer-interview prompt pack for product managers",
        description:
          "A narrow pack: interview plan, note template, and synthesis prompts aimed at B2B product managers who run their own calls. Not a general prompt library.",
        source_url: "https://gumroad.com/",
        type: "product_idea",
        estimated_revenue: 1400,
        estimated_hours: 16,
        capital_required: 0,
        confidence_score: 0.6,
        status: "saved",
        raw_data: {
          scout_slug: "seed-interview-prompts",
          source_label: "Public productized-service pages, reviewed 18 Oct 2026",
          research_notes:
            "Broad prompt packs are crowded. A pack tied to one job (customer interviews) with a filled example can sit at $29.",
          action_plan:
            "Use the studio draft as the v1 and add one fully filled example before calling it ready.",
        },
        created_at: "2026-10-18T13:00:00.000Z",
        updated_at: "2026-11-01T13:00:00.000Z",
      },
      {
        id: OPP.onboarding,
        user_id: USER_ID,
        title: "Onboarding guide for Mercer Draft",
        description:
          "A finished writing gig: a customer onboarding guide for Mercer Draft's studio clients. Delivered in October.",
        source_url: null,
        type: "gig",
        estimated_revenue: 900,
        estimated_hours: 6,
        capital_required: 0,
        confidence_score: 0.9,
        status: "completed",
        raw_data: {
          scout_slug: "seed-mercer-onboarding",
          source_label: "Direct brief from Mercer Draft",
          research_notes: "Closed. Kept in the feed so completed work still has a record.",
          action_plan: "No further action. The guide is in Work, marked delivered.",
        },
        created_at: "2026-10-01T15:00:00.000Z",
        updated_at: "2026-10-03T20:00:00.000Z",
      },
      {
        id: OPP.dismissed,
        user_id: USER_ID,
        title: "Fifty generic product descriptions at five dollars each",
        description:
          "A marketplace post asking for fifty product descriptions with no samples, no brand notes, and a hard cap of $250. Legal, and a poor use of the same hours as a research memo.",
        source_url: null,
        type: "gig",
        estimated_revenue: 250,
        estimated_hours: 15,
        capital_required: 0,
        confidence_score: 0.4,
        status: "dismissed",
        raw_data: {
          scout_slug: "seed-low-ev-descriptions",
          source_label: "Public marketplace post, reviewed 9 Nov 2026",
          research_notes:
            "Dismissed on expected value, not because it breaks a rule. Kept so the dismissed filter has a real row.",
          action_plan: "Leave it dismissed.",
        },
        created_at: "2026-11-09T12:00:00.000Z",
        updated_at: "2026-11-09T12:30:00.000Z",
      },
    ],
    products: [
      {
        id: PRODUCT.fieldGuide,
        user_id: USER_ID,
        opportunity_id: OPP.fieldGuide,
        title: "Briefing Agents",
        description:
          "A 28-page field guide for operators who assign work to AI agents and need a brief the agent can actually follow.",
        sales_copy:
          "Most agent output is vague because the brief was vague. Briefing Agents is the checklist, the examples, and the review pass Jon uses before any agent touches a client deliverable.\n\nYou get:\n- A one-page brief template with the fields that change the output\n- Three before/after examples from research, writing, and a small code task\n- A review pass that catches invented requirements\n\nFor operators and research leads. Not a prompt dump.",
        price: 49,
        files: [
          {
            name: "01-brief-template.md",
            kind: "markdown",
            content:
              "# Agent brief\n\n## Outcome\nWhat does done look like, in one paragraph the client could accept?\n\n## Sources\nList only materials the agent may use. If it is not listed, it is out of bounds.\n\n## Non-goals\nWrite the requirements you do not want invented.\n\n## Checks\nThree yes/no checks a reviewer can run without redoing the work.",
          },
          {
            name: "02-worked-example.md",
            kind: "markdown",
            content:
              "# Worked example: competitive memo\n\nBefore: \"Research the competitors and write something useful.\"\n\nAfter: \"Write a 700 word memo on three named competitors. For each, cover pricing page changes in the last 90 days, one customer phrase from a public review, and one thing we should not copy. Do not recommend a roadmap.\"",
          },
        ],
        status: "draft",
        platform: "gumroad",
        launch_checklist: [
          {
            id: "example",
            label: "Walk the competitive-memo example with three real competitors",
            done: false,
          },
          {
            id: "copy",
            label: "Read the Briefing Agents sales copy aloud and cut one sentence",
            done: false,
          },
          {
            id: "price",
            label: "Confirm $49 on Gumroad is the price you will charge",
            done: false,
          },
          {
            id: "assets",
            label: "Open both files and keep the non-goals section",
            done: false,
          },
          {
            id: "hold",
            label: "Leave the status as draft until you choose to publish",
            done: false,
          },
        ],
        created_at: "2026-11-03T18:00:00.000Z",
      },
      {
        id: PRODUCT.prompts,
        user_id: USER_ID,
        opportunity_id: OPP.prompts,
        title: "Interview desk",
        description:
          "A prompt and template pack for B2B product managers who run their own customer interviews.",
        sales_copy:
          "Interview desk is a small pack for the hour after a customer call, when the notes are still messy.\n\nYou get:\n- A 25-minute interview plan with the questions that produce decisions\n- A note template that separates quote, inference, and action\n- Synthesis prompts that refuse to invent a persona the calls did not support\n\nPrice is $29. One filled example is still missing before this should be called ready.",
        price: 29,
        files: [
          {
            name: "interview-plan.md",
            kind: "markdown",
            content:
              "# 25-minute customer interview\n\n1. What were you trying to finish the last time this problem showed up?\n2. What did you try before this?\n3. Where did that break?\n4. Who else felt it?\n5. What would have to be true for you to change tools this quarter?\n\nStop at five. Do not pitch.",
          },
        ],
        status: "draft",
        platform: "gumroad",
        launch_checklist: [
          {
            id: "example",
            label: "Run the five interview questions on one real call",
            done: false,
          },
          {
            id: "copy",
            label: "Read the Interview desk sales copy and remove the line about the missing example once you add one",
            done: false,
          },
          {
            id: "price",
            label: "Confirm $29 on Gumroad is the price you will charge",
            done: false,
          },
          {
            id: "assets",
            label: "Add one filled note beside the interview plan before calling it ready",
            done: false,
          },
          {
            id: "hold",
            label: "Leave the status as draft until you choose to publish",
            done: false,
          },
        ],
        created_at: "2026-10-22T16:30:00.000Z",
      },
      {
        id: PRODUCT.filings,
        user_id: USER_ID,
        opportunity_id: OPP.filings,
        title: "Filing memo template",
        description:
          "A two-page template that turns a public filing into an operator memo. Already sold as a small direct offer.",
        sales_copy:
          "A filing is not a memo. This template forces four boxes: what changed, what it costs, what is noise, and what you would do on Monday.\n\nIncludes the template and one annotated sample built only from public sources.",
        price: 39,
        files: [
          {
            name: "filing-memo-template.md",
            kind: "markdown",
            content:
              "# Filing memo\n\nSource (public URL):\nFiling date:\n\n## What changed\n\n## What it costs\n\n## What to ignore\n\n## Monday move\nOne action. If there is no action, write \"no action.\"",
          },
          {
            name: "sample-memo.md",
            kind: "markdown",
            content:
              "# Sample: public filing, annotated\n\nWhat changed: the company described a new services line in the latest quarterly filing.\nWhat it costs: no new capital figure was stated. Do not invent one.\nWhat to ignore: the boilerplate risk factors that also appeared last quarter.\nMonday move: no action until a primary customer mention shows up outside the filing.",
          },
        ],
        status: "published",
        platform: "own_site",
        launch_checklist: [
          {
            id: "example",
            label: "Compare the sample memo to one new public filing",
            done: true,
          },
          {
            id: "copy",
            label: "Confirm the sales copy still matches what you sold",
            done: true,
          },
          {
            id: "price",
            label: "Confirm $39 on your own site is still the price",
            done: true,
          },
          {
            id: "assets",
            label: "Reread the Monday-move line and keep it to one action",
            done: false,
          },
          {
            id: "hold",
            label: "Checking items does not change the published record",
            done: false,
          },
        ],
        created_at: "2026-10-08T14:00:00.000Z",
      },
    ],
    clients: [
      {
        id: CLIENT.northline,
        user_id: USER_ID,
        name: "Priya Shah",
        company: "Northline Analytics",
        email: "priya.shah@northline.example",
        linkedin_url: null,
        notes:
          "Runs the research desk. Posted last month that the team spends Fridays rewriting agent output. Good fit for the teardown, not a cold logo pitch.",
        status: "lead",
        created_at: "2026-11-08T15:00:00.000Z",
      },
      {
        id: CLIENT.harbor,
        user_id: USER_ID,
        name: "Ellis Ward",
        company: "Harbor & Co",
        email: "ellis.ward@harborandco.example",
        linkedin_url: null,
        notes:
          "Independent publisher. Paid for a discovery workshop in October. Current work is positioning notes for the spring list.",
        status: "contacted",
        created_at: "2026-09-20T15:00:00.000Z",
      },
      {
        id: CLIENT.kite,
        user_id: USER_ID,
        name: "Maya Chen",
        company: "Kite Studio",
        email: "maya.chen@kitestudio.example",
        linkedin_url: null,
        notes:
          "Replied to the interview-synthesis note and sent three call recordings. The synthesis is in review.",
        status: "replied",
        created_at: "2026-10-12T15:00:00.000Z",
      },
      {
        id: CLIENT.fieldnote,
        user_id: USER_ID,
        name: "Andre Voss",
        company: "Fieldnote Labs",
        email: "andre.voss@fieldnotelabs.example",
        linkedin_url: null,
        notes:
          "Wants a monthly competitive brief. Negotiating scope: three competitors, not the whole category.",
        status: "negotiating",
        created_at: "2026-10-28T15:00:00.000Z",
      },
      {
        id: CLIENT.mercer,
        user_id: USER_ID,
        name: "Lila Cho",
        company: "Mercer Draft",
        email: "lila.cho@mercerdraft.example",
        linkedin_url: null,
        notes:
          "Won. Onboarding guide delivered and paid. Possible follow-on is a help-center pass, not started.",
        status: "won",
        created_at: "2026-09-14T15:00:00.000Z",
      },
      {
        id: CLIENT.pylon,
        user_id: USER_ID,
        name: "Chris Adel",
        company: "Pylon Goods",
        email: "chris.adel@pylongoods.example",
        linkedin_url: null,
        notes:
          "Asked for a catalog rewrite at a rate below the research work. Closed lost rather than discount the practice.",
        status: "lost",
        created_at: "2026-09-28T15:00:00.000Z",
      },
    ],
    outreach_messages: [
      {
        id: "e55e0001-0000-4000-8000-000000000001",
        client_id: CLIENT.northline,
        user_id: USER_ID,
        subject: "Friday rewrite problem",
        body:
          "Priya, your note about Fridays disappearing into agent rewrites is the same failure mode I keep seeing: the brief does not name sources or non-goals, so the draft looks finished and isn't. I can do a one-week teardown of Northline's research desk and leave you a brief template plus three corrected examples. I have not attached a deck. If the scope is wrong, tell me what the desk actually ships.",
        channel: "email",
        status: "draft",
        sent_at: null,
        created_at: "2026-11-08T16:00:00.000Z",
      },
      {
        id: "e55e0002-0000-4000-8000-000000000002",
        client_id: CLIENT.harbor,
        user_id: USER_ID,
        subject: "Spring list positioning",
        body:
          "Ellis, the discovery workshop settled the audience (buyers for the studio, not browsers). I can turn that into positioning notes for the spring list: one paragraph per title, the reader it is for, and the sentence it should not try to win. Draft is in progress on my side.",
        channel: "email",
        status: "sent",
        sent_at: "2026-10-15T18:10:00.000Z",
        created_at: "2026-10-14T15:00:00.000Z",
      },
      {
        id: "e55e0003-0000-4000-8000-000000000003",
        client_id: CLIENT.kite,
        user_id: USER_ID,
        subject: "Three calls, not a persona",
        body:
          "Maya, I listened for decisions in the three Kite calls, not a composite persona. The synthesis separates quotes from the studio managers versus the two artists who will not be the buyer. It is ready for your review whenever you want the redlines.",
        channel: "email",
        status: "replied",
        sent_at: "2026-11-04T17:00:00.000Z",
        created_at: "2026-11-02T15:00:00.000Z",
      },
      {
        id: "e55e0004-0000-4000-8000-000000000004",
        client_id: CLIENT.fieldnote,
        user_id: USER_ID,
        subject: "Three competitors, monthly",
        body:
          "Andre, I can cover Fieldnote against the three tools you named, once a month, in under 800 words. I will not take the whole category. The open point is whether the memo includes pricing-page diffs or stops at product changes. I left that as a choice rather than a bundled extra.",
        channel: "email",
        status: "approved",
        sent_at: null,
        created_at: "2026-11-06T15:00:00.000Z",
      },
      {
        id: "e55e0005-0000-4000-8000-000000000005",
        client_id: CLIENT.mercer,
        user_id: USER_ID,
        subject: "Onboarding guide is in",
        body:
          "Lila, the Mercer Draft onboarding guide is delivered: first session, the files a studio client must send, and the one email that goes out if they stall. I kept your voice from the about page rather than smoothing it into generic SaaS.",
        channel: "email",
        status: "replied",
        sent_at: "2026-10-03T19:00:00.000Z",
        created_at: "2026-10-03T18:40:00.000Z",
      },
      {
        id: "e55e0006-0000-4000-8000-000000000006",
        client_id: CLIENT.pylon,
        user_id: USER_ID,
        subject: "Catalog notes, and a no",
        body:
          "Chris, I looked at the Pylon fall catalog. The outdoor line is doing the explaining and the home line is borrowing its adjectives. I am not the right person for fifty SKUs at that rate, so I will leave it here rather than send a discounted outline.",
        channel: "email",
        status: "sent",
        sent_at: "2026-09-29T16:00:00.000Z",
        created_at: "2026-09-29T15:20:00.000Z",
      },
    ],
    work_items: [
      {
        id: WORK.northline,
        user_id: USER_ID,
        client_id: CLIENT.northline,
        title: "Competitive scan for the Northline research desk",
        brief:
          "Map three research-ops tools Northline could be compared against. For each: who it is for, the pricing page, and one limit a research lead would hit. Do not recommend a purchase. Two pages.",
        deliverable: null,
        status: "queued",
        agent_notes: "Queued. Producer has not written the deliverable yet.",
        created_at: "2026-11-10T16:00:00.000Z",
      },
      {
        id: WORK.harbor,
        user_id: USER_ID,
        client_id: CLIENT.harbor,
        title: "Positioning notes for Harbor's spring list",
        brief:
          "Six titles. For each, name the reader, the job the book does, and the sentence the jacket should not attempt. Use Ellis's workshop notes as the only source of audience claims.",
        deliverable:
          "Draft in progress. Titles 1 to 3 have a reader and a job. Titles 4 to 6 still use jacket copy as if it were evidence.",
        status: "in_progress",
        agent_notes:
          "Assumption: the workshop note that buyers are studio leads still holds. Do not widen the audience to general readers.",
        created_at: "2026-11-01T15:00:00.000Z",
      },
      {
        id: WORK.kite,
        user_id: USER_ID,
        client_id: CLIENT.kite,
        title: "Interview synthesis for Kite Studio",
        brief:
          "Synthesize three customer calls. Separate quotes from inferences. Do not build a persona the calls do not support. End with what Kite should stop saying.",
        deliverable:
          "Kite's buyers in these calls are studio managers, not the artists on the account. Two artists described the tool as something their manager asked them to try. The managers asked about handoff and review, not about new brushes.\n\nStop saying \"built for working artists.\" The calls support \"built for the person who reviews the work.\"\n\nQuote worth keeping, Maya's customer, a studio manager: \"I need to see what changed since yesterday without opening the file.\"\n\nInference, labeled as such: a review view would matter more than another export format. The calls did not test that.",
        status: "review",
        agent_notes:
          "Used only the three recordings named in the brief. Did not pull claims from Kite's marketing site.",
        created_at: "2026-11-05T15:00:00.000Z",
      },
      {
        id: WORK.mercer,
        user_id: USER_ID,
        client_id: CLIENT.mercer,
        title: "Onboarding guide for Mercer Draft",
        brief:
          "Write the guide a new studio client receives: what happens in week one, which files to send, and the email if they go quiet. Match Lila's about-page voice. No SaaS filler.",
        deliverable:
          "Week one is a working session, not a setup wizard. The client sends three files before the call: a recent project, the note they wish they had sent, and the name of the person who approves the work.\n\nIf they go quiet, the email is four lines: the date of the session, the files still missing, a single question, and a time Lila is actually free. It does not apologize twice.",
        status: "delivered",
        agent_notes: "Delivered 3 Oct 2026. Lila approved without a rewrite.",
        created_at: "2026-09-30T15:00:00.000Z",
      },
    ],
    transactions: [
      {
        id: "f66f0001-0000-4000-8000-000000000001",
        user_id: USER_ID,
        type: "deposit",
        amount: 2500,
        description: "Opening capital",
        related_id: null,
        created_at: "2026-09-02T15:00:00.000Z",
      },
      {
        id: "f66f0002-0000-4000-8000-000000000002",
        user_id: USER_ID,
        type: "expense",
        amount: 64,
        description: "Domain and store setup for the filing memo",
        related_id: PRODUCT.filings,
        created_at: "2026-09-18T15:00:00.000Z",
      },
      {
        id: "f66f0003-0000-4000-8000-000000000003",
        user_id: USER_ID,
        type: "revenue",
        amount: 900,
        description: "Mercer Draft onboarding guide",
        related_id: WORK.mercer,
        created_at: "2026-10-03T21:00:00.000Z",
      },
      {
        id: "f66f0004-0000-4000-8000-000000000004",
        user_id: USER_ID,
        type: "revenue",
        amount: 390,
        description: "Filing memo template, ten copies at $39",
        related_id: PRODUCT.filings,
        created_at: "2026-10-11T15:00:00.000Z",
      },
      {
        id: "f66f0005-0000-4000-8000-000000000005",
        user_id: USER_ID,
        type: "expense",
        amount: 85,
        description: "Transcript cleanup for the Kite calls",
        related_id: WORK.kite,
        created_at: "2026-10-20T15:00:00.000Z",
      },
      {
        id: "f66f0006-0000-4000-8000-000000000006",
        user_id: USER_ID,
        type: "revenue",
        amount: 1500,
        description: "Harbor & Co discovery workshop",
        related_id: null,
        created_at: "2026-10-28T15:00:00.000Z",
      },
      {
        id: "f66f0007-0000-4000-8000-000000000007",
        user_id: USER_ID,
        type: "withdrawal",
        amount: 600,
        description: "Transfer to personal account",
        related_id: null,
        created_at: "2026-11-04T15:00:00.000Z",
      },
    ],
    agent_runs: [
      {
        id: "077a0001-0000-4000-8000-000000000001",
        user_id: USER_ID,
        agent_name: "coordinator",
        input: { kind: "weekly_note", week_of: "2026-11-09" },
        output: {
          summary:
            "Three open opportunities clear $100 per hour expected value. No auto-actions. Schedules are not running.",
        },
        status: "completed",
        created_at: "2026-11-10T13:00:00.000Z",
      },
      {
        id: "077a0002-0000-4000-8000-000000000002",
        user_id: USER_ID,
        agent_name: "scout",
        input: {
          skills: ["technical writing", "market research", "TypeScript"],
          niches: ["B2B SaaS", "research retainers"],
          prompt_file: "prompts/scout.txt",
        },
        output: {
          summary: "Ranked the open set. Teardown leads on expected value.",
          inserted: ["Productized AI-ops teardown for Series A SaaS teams"],
        },
        status: "completed",
        created_at: "2026-11-12T14:04:00.000Z",
      },
      {
        id: "077a0003-0000-4000-8000-000000000003",
        user_id: USER_ID,
        agent_name: "tracker",
        input: { kind: "ledger_check" },
        output: {
          summary:
            "Internal balance is $4,541 after the Harbor workshop revenue and the November transfer.",
        },
        status: "completed",
        created_at: "2026-11-13T12:15:00.000Z",
      },
      {
        id: "077a0004-0000-4000-8000-000000000004",
        user_id: USER_ID,
        agent_name: "scout",
        input: {
          skills: ["technical writing", "market research", "AI workflow design"],
          niches: ["operator tools", "B2B SaaS"],
          prompt_file: "prompts/scout.txt",
        },
        output: {
          summary: "Evening pass. No new rows. Dismissed the low-rate description gig.",
        },
        status: "completed",
        created_at: "2026-11-13T18:02:00.000Z",
      },
    ],
    preferences: defaultPreferences(),
  }
}
