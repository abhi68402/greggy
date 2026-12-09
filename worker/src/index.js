// Greggy AI: a small Cloudflare Worker that keeps the Anthropic API key off the
// public site and asks Claude (Sonnet 5.5) for training plans.
//   POST /v1/plan    { profile, library }                          -> { plan }
//   POST /v1/adjust  { profile, library, plan, message, insights }  -> { reply, plan|null }
//   POST /v1/ping    {}                                             -> { ok } (checks the access code)
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM, GROUPS, planSchema, adjustSchema } from './prompt.js';

const MODEL = 'claude-sonnet-5-5';
const MAX_BODY = 48_000; // bytes

export default {
  async fetch(req, env) {
    const cors = corsFor(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors || {} });
    if (!cors) return json({ error: 'origin not allowed' }, 403);
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/health') return json({ ok: true, mock: env.MOCK === '1' }, 200, cors);
    if (req.method !== 'POST' || !['/v1/plan', '/v1/adjust', '/v1/ping'].includes(url.pathname)) return json({ error: 'not found' }, 404, cors);

    if (!sameCode(req.headers.get('x-greggy-code') || '', env.ACCESS_CODE || '')) return json({ error: 'bad access code' }, 401, cors);
    if (url.pathname === '/v1/ping') return json({ ok: true }, 200, cors);
    if (env.LIMITER) {
      const ip = req.headers.get('cf-connecting-ip') || 'anon';
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return json({ error: 'slow down, try again in a minute' }, 429, cors);
    }

    let body;
    try {
      const raw = await req.text();
      if (raw.length > MAX_BODY) return json({ error: 'request too large' }, 413, cors);
      body = JSON.parse(raw);
    } catch { return json({ error: 'bad json' }, 400, cors); }

    const lib = cleanLibrary(body.library);
    if (lib.length < 5) return json({ error: 'library missing' }, 400, cors);
    const names = lib.map((e) => e.n);
    const profile = clip(body.profile, 4000);

    try {
      if (url.pathname === '/v1/plan') {
        if (env.MOCK === '1') return json({ plan: mockPlan(lib, body.profile) }, 200, cors);
        const out = await ask(env, planSchema(names), [
          `Exercise library (name | muscle | equipment | type):\n${libText(lib)}`,
          `User profile:\n${profile}`,
          'Design this user\'s weekly plan.',
        ]);
        if (out.error) return json(out, 502, cors);
        return json({ plan: fixPlan(out.data, names) }, 200, cors);
      }
      // /v1/adjust
      const message = String(body.message || '').slice(0, 1500).trim();
      if (!message) return json({ error: 'message missing' }, 400, cors);
      if (env.MOCK === '1') return json({ reply: 'Mock mode: here is a placeholder plan so you can test applying it.', plan: mockPlan(lib, body.profile) }, 200, cors);
      const out = await ask(env, adjustSchema(names), [
        `Exercise library (name | muscle | equipment | type):\n${libText(lib)}`,
        `User profile:\n${profile}`,
        `Current plan:\n${clip(body.plan, 12000)}`,
        `What the app's coach sees in their training data:\n${clip(body.insights, 4000)}`,
        `User says: ${message}`,
        'Answer the user. If they ask for a change, return the whole updated plan; if not, return plan as null.',
      ]);
      if (out.error) return json(out, 502, cors);
      return json({ reply: out.data.reply, plan: out.data.plan ? fixPlan(out.data.plan, names) : null }, 200, cors);
    } catch (err) {
      return json(apiError(err), 502, cors);
    }
  },
};

async function ask(env, schema, parts) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Greg's rulebook and the exercise library rarely change, so both are cached.
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: [
      { type: 'text', text: parts[0], cache_control: { type: 'ephemeral' } },
      { type: 'text', text: parts.slice(1).join('\n\n') },
    ] }],
  });
  if (res.stop_reason === 'refusal') return { error: 'Greg could not help with that request.' };
  if (res.stop_reason === 'max_tokens') return { error: 'The plan came out too long. Try fewer days or less time.' };
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try { return { data: JSON.parse(text) }; } catch { return { error: 'Greg sent back something unreadable. Try again.' }; }
}

function apiError(err) {
  if (err instanceof Anthropic.AuthenticationError) return { error: 'server key is invalid' };
  if (err instanceof Anthropic.RateLimitError) return { error: 'AI is busy, try again shortly' };
  if (err instanceof Anthropic.BadRequestError) return { error: 'request rejected', detail: err.message };
  if (err instanceof Anthropic.APIError) return { error: `AI error ${err.status}` };
  return { error: 'server error' };
}

// ---- validation -----------------------------------------------------------
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };

function cleanLibrary(lib) {
  if (!Array.isArray(lib)) return [];
  const seen = new Set();
  return lib.slice(0, 400).flatMap((e) => {
    const n = String(e && e.n || '').slice(0, 80).trim();
    if (!n || seen.has(n)) return [];
    seen.add(n);
    return [{ n, m: String(e.m || '').slice(0, 30), eq: String(e.eq || '').slice(0, 40), t: ['w', 'bw', 'time'].includes(e.t) ? e.t : 'w' }];
  });
}
const libText = (lib) => lib.map((e) => `${e.n} | ${e.m || '?'} | ${e.eq || '?'} | ${e.t}`).join('\n');
const clip = (v, max) => { const s = typeof v === 'string' ? v : JSON.stringify(v ?? null); return s.length > max ? s.slice(0, max) + '…' : s; };

export function fixPlan(p, names) {
  const ok = new Set(names), used = new Set();
  const days = (Array.isArray(p.days) ? p.days : []).flatMap((d) => {
    const wd = int(d.weekday, 0, 6, 1);
    if (used.has(wd)) return [];
    used.add(wd);
    const exercises = (d.exercises || []).filter((e) => ok.has(e.n)).slice(0, 12).map((e) => {
      const lo = int(e.reps_low, 1, 120, 8), hi = int(e.reps_high, lo, 120, Math.max(lo, 12));
      return { n: e.n, sets: int(e.sets, 1, 6, 2), reps_low: lo, reps_high: hi, rest: int(e.rest, 20, 300, 90), note: String(e.note || '').slice(0, 140) };
    });
    return exercises.length ? [{ name: String(d.name || 'Workout').slice(0, 40), weekday: wd, focus: String(d.focus || '').slice(0, 80), exercises }] : [];
  }).sort((a, b) => ((a.weekday + 6) % 7) - ((b.weekday + 6) % 7));
  const seen = new Set(), targets = (Array.isArray(p.targets) ? p.targets : []).flatMap((t) => {
    if (!GROUPS.includes(t.group) || seen.has(t.group)) return [];
    seen.add(t.group);
    const low = int(t.low, 0, 30, 6);
    return [{ group: t.group, low, high: int(t.high, low, 30, low + 6) }];
  });
  return { name: String(p.name || 'Your plan').slice(0, 60), why: String(p.why || '').slice(0, 400), days, targets };
}

// ---- mock (no API key needed) ---------------------------------------------
function mockPlan(lib, profile) {
  const nd = int(profile && profile.days, 2, 6, 3);
  const wds = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] }[nd];
  const ws = lib.filter((e) => e.t !== 'time');
  return {
    name: `Mock ${nd}-day plan`,
    targets: GROUPS.map((group) => ({ group, low: 7, high: 13 })),
    why: 'Mock mode is on, so this is a placeholder plan for testing.',
    days: wds.map((wd, i) => ({ name: `Day ${i + 1}`, weekday: wd, focus: 'Full body',
      exercises: ws.slice((i * 5) % ws.length).concat(ws).slice(0, 5).map((e) => ({ n: e.n, sets: 2, reps_low: 8, reps_high: 12, rest: 90, note: '' })) })),
  };
}

// ---- http helpers ---------------------------------------------------------
function corsFor(req, env) {
  const origin = req.headers.get('origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return null;
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-greggy-code',
    'access-control-max-age': '86400',
    vary: 'origin',
  };
}
function sameCode(a, b) {
  if (!b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...extra } });
