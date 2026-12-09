# Greggy AI server

This is a small Cloudflare Worker. Greggy sends it requests, it asks Claude (Sonnet 5.5) for a training plan, and it sends the plan back. The Anthropic API key stays on Cloudflare and never appears in the public app.

| Endpoint | Body | Returns |
|---|---|---|
| `POST /v1/plan` | `{ profile, library }` | `{ plan }` |
| `POST /v1/adjust` | `{ profile, library, plan, message, insights }` | `{ reply, plan \| null }` |
| `GET /health` | | `{ ok, mock }` |

`library` is the app's exercise list, `[{ n, m, eq, t }]`. Claude can only choose names from this list.

`plan` comes back as `{ name, why, days: [{ name, weekday (0 = Sun), focus, exercises: [{ n, sets, reps_low, reps_high, rest, note }] }] }`.

## Protection
- **Origins:** requests are accepted only from `ALLOWED_ORIGINS`.
- **Access code:** every request needs the `x-greggy-code` header. You enter the code once in the app.
- **Rate limit:** 6 requests per minute per IP.
- **Spending:** set a monthly spend limit in the Anthropic Console as a hard cap.
- **Refusals:** server-side fallbacks are on (`fallbacks: "default"`). If Sonnet declines a request, a fallback model answers it.

## One-time setup
1. Create an API key at https://platform.claude.com and set a spend limit.
2. Create a free Cloudflare account, then log in:
   ```bash
   cd worker && npx wrangler login
   ```
3. Store the secrets. Each command prompts you to paste the value:
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY
   ```
   ```bash
   npx wrangler secret put ACCESS_CODE
   ```
4. Deploy:
   ```bash
   npx wrangler deploy
   ```
   This prints a URL like `https://greggy-ai.<you>.workers.dev`. Put that URL in the app.

## Local testing
Create `worker/.dev.vars` (it is git-ignored) with `ACCESS_CODE`, `ANTHROPIC_API_KEY` and `MOCK=1`. Then run `npm run dev`. Mock mode returns a placeholder plan and never calls Claude.

## Coaching knowledge
Claude isn't retrained. Greg's expertise comes from the coaching rulebook in `src/prompt.js` (`SYSTEM`), which goes with every request. It covers:
- volume per level
- reps, effort and rest
- split choice
- exercise selection
- fitting the session to the user's time
- progression and deloads
- recovery and nutrition basics
- pain and injury swaps
- health red flags

The rulebook and the exercise library are prompt-cached, so repeat requests pay a fraction of the price for them. Edit the rulebook to change how Greg coaches.

## Cost
At Sonnet 5.5 prices ($2 in / $10 out per million tokens):
- A plan costs about $0.05.
- An Ask Greg message costs about $0.03–0.05.
- A typical month (1 plan and 30 questions) is about $1.50, so $5 of credit lasts around 3 months.
