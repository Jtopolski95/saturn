# Saturn

Local desk: profile, internal ledger, Scout, and Product Creator drafts. (Formerly "Leverage";
`Leverage-App.zip` is kept as an artifact of that version.)

## Two minds

| Work | Who does it |
| --- | --- |
| Every draft: products, outreach messages, deliverables, the weekly note | **Hephaestus**, the local Qwen brain on this computer (project `saturn`, key `%USERPROFILE%\Hephaestus\keys\saturn.key`) |
| Research on the live web: comparable products for Product Creator, real prospects for Outreach, current opportunities for Scout | **Claude**, through your Anthropic key, with web search |

- If Hephaestus isn't running, drafts go to Claude when a key is set, otherwise to the built-in writers.
- Without a Claude key, Outreach and Scout use their built-in lists. Hephaestus never invents prospects.
- A Hephaestus product draft that fails the checks falls back to the built-in draft, and the result says so.
- On this laptop a Hephaestus product draft takes a few minutes. Connections shows whether it's running.
- Settings: `HEPHAESTUS_URL` (default `http://127.0.0.1:8800`), `HEPHAESTUS_KEY` or `HEPHAESTUS_HOME`.
- Needs Hephaestus with the `/complete` endpoint: re-run `Setup-Hephaestus.ps1` (it keeps your settings and model).

```bash
npm run dev
```

Open http://localhost:3000 and enter the workspace as the local profile.

Scout is `POST /api/agents/scout/run`. With no `ANTHROPIC_API_KEY`, it ranks a local research set by `(estimated_revenue / estimated_hours) × confidence` and drops anything that breaks the research rules. If the key is set, Scout sends `prompts/scout.txt` to Anthropic and the server re-ranks the JSON.

Product Creator is `POST /api/agents/product-creator/run` with an `opportunity_id` of type `product_idea`. With no `ANTHROPIC_API_KEY`, a local generator writes a specific draft from that idea. If the key is set, Product Creator sends `prompts/product_creator.txt` to Anthropic and the server validates the JSON. Drafts are never published. The studio checklist is completed by hand.

Outreach is `POST /api/agents/outreach/run`. The default batch is 5 prospects and the cap is 15. With no `ANTHROPIC_API_KEY`, a local generator writes one specific draft per prospect from a public-source set. If the key is set, Outreach sends `prompts/outreach.txt` to Anthropic and the server validates the JSON. Approve marks a draft approved. Marking it sent only records that you delivered it. The desk does not email, post, or open LinkedIn.

The data file is `data/db.json`, created on first run from the seed. It is gitignored.

Producer is `POST /api/agents/producer/run` with a queued `work_item_id`. Creating a brief or moving it to queued also runs Producer. With no `ANTHROPIC_API_KEY`, a local writer stays inside the brief. If the key is set, Producer sends `prompts/producer.txt` to Anthropic. The result waits in review. `POST /api/work/[id]/complete` marks it delivered and can add an internal revenue line. No money moves.

Coordinator is `POST /api/agents/coordinator/run`. It prioritizes the queue and writes the weekly summary. Auto-mode is off until you turn it on. With auto-mode on, a high-confidence product idea or client lead can become one draft. Standing rules can narrow that drafting. They cannot publish, send, or deliver. There is no cron.

The return section on the dashboard is capital, pipeline, revenue, and net by agent, from the internal ledger.

On a Mac, put this folder at `/Users/jonathome/Desktop/Saturn App` and double-click `Start Saturn.command`. The first click installs dependencies, then the desk opens in the browser at http://127.0.0.1:3000. Close the terminal window to stop it. A second click only opens the browser while that window is still running.

On Windows, install Node.js from https://nodejs.org, open PowerShell in this folder, and run `powershell -ExecutionPolicy Bypass -File .\Start-Saturn.ps1`. The first run installs dependencies, then the desk opens in the browser. Port 3000 is used when it is free; otherwise 3210 or another free port.

Open the desktop window on this Linux machine with `npm run desktop`. It uses the app already on port 3000 and launches a Chrome app window titled from the page. A menu entry is installed as Saturn. Tools lists each agent and its latest result. Results is the full trail. Connections stores a Claude key, a Google OAuth client for Gmail drafts, a Stripe account check, and Supabase credentials. Secrets stay in `data/secrets.json`. Gmail filing creates a draft and does not send. Stripe reads the account and does not create charges. Supabase is saved for a later database switch; the desk still uses `data/db.json`.
