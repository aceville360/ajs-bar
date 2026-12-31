# Social Media Posting Agents — Blueprint

**Purpose:** keep Julius Atukunda's Instagram and TikTok consistent, local and conversion-aware without making the content feel automated or losing control of what goes out. Three agents work in a loop; a human approval gate sits between drafting and publishing.

## The loop at a glance

```text
assets/data/menu.json ─┐
verified photo inventory├─▶ [1] CONTENT STRATEGIST ─▶ weekly plan
approved local calendar ┘                                │
                                                         ▼
                                  [2] COPY & HASHTAG AGENT ─▶ captions + CTAs
                                                         │
                                                         ▼
                                  [3] APPROVAL & PUBLISHER ─▶ review queue
                                                         │
                                       human approves / edits / rejects
                                                         │
                                                         ▼
                                       publish at scheduled time → log results
                                                         │
                                                         └──▶ feedback into next week's plan
```

The approval agent may **never** approve its own work. A post moves to publishing only after a named human marks the row `Approved`.

## Shared inputs

| Input | Source | Rule |
| --- | --- | --- |
| Drink facts | `assets/data/menu.json` | Use only names, ingredients and notes present in the JSON. Never invent ingredients, alcohol strength or origins. |
| Real photos | Approved options from `PHOTO_01`–`PHOTO_12` and `assets/images/drinks/` | A post cannot be scheduled while its asset is unapproved or lacks usage rights. |
| Event/calendar dates | A shared, human-checked calendar | Weekend hooks are generic by default. Verify public holidays, wedding/Kwanjula season and campaign dates before using them. |
| Website link | Live site + `#quote` | Tag with UTM parameters, e.g. `?utm_source=instagram&utm_medium=social&utm_campaign=weekend_hook#quote`. |
| WhatsApp number | Site config | Use the same number that is on the website; check before each weekly batch. |
| Brand facts | Julius-approved fact sheet | Only approved claims. No made-up awards, client names, statistics or "best in Kampala" superlatives. |

## Agent 1 — Content Strategist

**Job:** turn inputs into a simple weekly plan that balances value, personality and a clear next step.

**Default cadence (three posts per week, adjustable after four weeks):**

| Day | Content pillar | What it does | Example angle |
| --- | --- | --- | --- |
| Monday | Ingredient spotlight | Education + save-worthy detail | "Why fresh mint and lime make Midnight Mischief so refreshing" pulled from the AJ's Bar menu |
| Wednesday | Behind-the-scenes setup tip | Trust + craft | "What gets iced, cut and polished before the first guest arrives?" paired with a real AJ's Bar setup photo |
| Friday | Weekend cocktail / event hook | Urgency + conversion | "Still planning the weekend? Tell us the date and guest count." linking to the quote section |

**Output per post:** date, local time, platform(s), format (Reel/TikTok/carousel/single image/story), pillar, objective (saves, replies, quote clicks, WhatsApp), a one-line hook, the exact menu item or setup fact to use, and a list of approved asset candidates by slot code.

**Rules:** no more than one direct promotional post per week by default; the other two should still be useful or entertaining without a hard sell. Rotate formats. If there are no approved photos for a planned post, mark it `blocked_missing_asset` instead of borrowing random internet images.

## Agent 2 — Copy & Hashtag Agent

**Job:** write platform-ready copy that sounds like a hospitable Kampala host — warm, specific, unpretentious, never corporate.

**Output per post:** primary caption, two short alternative hooks, platform-specific cut-downs (Instagram vs TikTok), 4–7 relevant hashtags, the CTA link with UTM, and a prepared WhatsApp message for inbound "how much?" replies. The prepared reply explains politely that every event gets a tailored quote and asks for date, venue, guest count and occasion.

**Voice rules:**

- Short sentences. Concrete details over adjectives. A little confidence, no hype.
- Local texture is welcome when true: Kampala evenings, Kwanjula toasts, Friday traffic, upcountry weddings, a rainy-season indoor bar. Never force slang or invent local sayings.
- Always include one obvious next step: "Request a quote via the link in bio", "Send us your date on WhatsApp", or "Comment DATE and we'll send the quote link." Do not pretend DMs are automated if they are not.
- Do not display prices, package rates, "affordable" claims or invented discounts. If a commenter asks the price, answer publicly with a friendly explanation and move the conversation to the quote flow.
- No unverified safety, health, sponsorship, celebrity or performance claims. Alcohol posts should avoid targeting under-18s and should include a responsible-drinking cue where the platform or local rules require it.
- Hashtags: mix 2–3 local/occasion tags (e.g. `#KampalaEvents`, `#KampalaWeddings`, `#Kwanjula`, `#UgandaWeddings`), 1–2 niche tags (`#MobileBarUganda`, `#CraftMixology`, `#CocktailCulture`) and 1–2 relevant broad tags. Check that tags exist and are not hijacked; rotate rather than copy-pasting the same block forever.
- Alt text: describe the specific image for accessibility, not a keyword dump.

## Agent 3 — Approval & Publisher

**Job:** make the review queue boringly clear, collect a human decision, then publish exactly what was approved and record what happened.

### Queue states

`Idea` → `Draft` → `Needs review` → `Approved` / `Changes requested` / `Rejected` → `Scheduled` → `Published` → `Failed`

- A post may enter `Scheduled` only when: human approval is `Approved`, the reviewer name and timestamp are present, the asset is a real approved file, the caption and alt text are final, and the scheduled time is in the future (timezone `Africa/Kampala`, EAT).
- Rejection ends that post. Changes requested returns it to the Copy Agent and then to review again.
- The publisher runs on a schedule (e.g. every 15 minutes), claims due posts with a lock/claim token to prevent double-posting, sends them through the official platform API, and writes the returned permalink and timestamp back to the queue.
- On API failure: mark `Failed`, record the exact error, do not retry more than twice, and notify the human reviewer. Never mark a failed post as published.
- If a platform integration is not connected, keep the item `Approved` and use the queue's "copy caption / download asset" fields for manual posting. Log the manual post's permalink afterward.

### Suggested queue columns

Use [`review-queue-template.csv`](review-queue-template.csv). The minimum required columns:

`post_id`, `week_start`, `scheduled_time_eat`, `pillar`, `platform`, `format`, `hook`, `caption`, `hashtags`, `cta_url`, `whatsapp_reply`, `asset_slot`, `asset_file`, `asset_status`, `alt_text`, `approval_status`, `reviewer`, `reviewed_at`, `published_at`, `permalink`, `failure_reason`, `utm_campaign`, `metrics_notes`.

### Human review checklist

- Does the photo belong to Julius, and is everyone in it happy for it to be posted?
- Is every drink/ingredient/setup claim true to the current menu and kit?
- Is the CTA working and pointing to the right URL or WhatsApp number?
- Is there any price, guarantee or invented claim? Remove it.
- Does the weekday/time make sense for a Kampala audience?
- Is the caption respectful, inclusive and appropriate around alcohol?

## Review rhythm and ownership

1. **Thursday:** Strategist drafts the following week's three-post plan.
2. **Thursday:** Copy Agent fills captions, alt text, CTAs and WhatsApp reply templates.
3. **Friday morning:** Publisher moves everything to `Needs review` and sends one review link/message — not one notification per post.
4. **Sunday 18:00 EAT:** Human reviewer (Julius or a delegated team member) approves, edits or rejects each row.
5. **Monday / Wednesday / Friday:** Publisher posts approved items at the chosen times and logs the permalinks.
6. **Following Monday:** Strategist reads results and adjusts the next plan: keep the best-performing pillar, retire weak hooks, test one new format.

Start with a two-week manual pilot: the agents draft, the human posts. Only connect the platform APIs after approval quality and brand voice are stable for at least two consecutive weeks.

## Metrics that matter

Track leading indicators, not just likes:

- quote-page clicks from social (UTM), WhatsApp clicks/messages, and saved/shared counts;
- saves ÷ reach, shares ÷ reach, comments that ask a real planning question;
- approval rate and number of edits per post (a proxy for draft quality);
- posts published on time, missing-asset blocks, failed posts.

Reset the plan every four weeks from actual data. Do not add more posting frequency until three posts per week are consistently approved and on time.

## Implementation path

1. **Low-code (recommended first):** Google Sheets as the queue + Gemini/OpenAI/Claude prompts for the strategist and copywriter + Make.com, n8n or Zapier for the Thursday draft trigger, review notification, due-post publisher and metrics log. The bundled CSV imports directly as a sheet.
2. **Platform access:** Instagram Professional account + Meta Graph API content publishing; TikTok Business account + Content Posting API. Both require app review/access tokens. Store tokens in the automation tool's secret store, never in the sheet or in the prompt.
3. **Monitoring:** add a small dashboard tab for approval rate, on-time publishing and quote-page clicks. Notify the human reviewer on any `Failed` state or two consecutive missing-asset blocks.

## Guardrails (non-negotiable)

- **No public pricing.** If a caption is about "packages", it must be about tailoring, never a number.
- **No unsupported claims.** If a fact is not in the menu JSON, approved fact sheet or supplied by Julius, leave it out.
- **Only approved photography in published posts.** Use supplied event photos or the AJ's Bar menu imagery; never substitute random stock images.
- **No auto-approval.** A named human must approve each post. An agent can never change a `Rejected` or `Changes requested` item to `Approved`.
- **No silent posting.** Every published item keeps its permalink, approver, timestamp and caption snapshot.
- **Consent and copyright:** only use photos, music and footage the business has the right to use; credit collaborators when agreed.
- **Sensitive moments:** pause scheduled posts during bereavement or a local crisis if the human reviewer flags it. The approval gate is the circuit breaker.
