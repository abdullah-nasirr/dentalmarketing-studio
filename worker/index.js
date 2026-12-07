/*
  Dental Marketing Studio — the Worker behind the website.

  Static pages are served from ./public as Workers assets; everything under /api comes here:
    POST /api/lead              growth-plan and contact enquiries -> D1, then a push + webhook notice
    POST /api/receptionist      one turn of the AI receptionist (Workers AI, demo clinic facts only)
    POST /api/speak             text to speech for the voice demo (Workers AI, cached)
    /api/admin/*                passcode-checked inbox: login, leads, export, push subscription
    GET  /api/health            health check

  Bindings: DB (D1), AI (Workers AI), ASSETS, VAPID_PUBLIC; secrets ADMIN_KEY, IP_SALT,
  NOTIFY_WEBHOOK, VAPID_PRIVATE_JWK.
*/
var JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
var json = (body, status = 200, extra) => new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
var bad = (error, status = 400, extra) => json({ ok: false, error, ...extra }, status);
var SERVICES = ["website", "google-ads", "local-seo", "ai-receptionist", "not-sure"];
var PLANS = ["starter", "growth", "complete", "not-sure"];
var GOALS = ["more-new-patients", "specific-treatment", "new-clinic", "replace-agency", "stop-missing-calls", "other"];
var PREFS = ["email", "whatsapp", "phone"];
var STATUSES = ["new", "contacted", "won", "lost", "spam"];
var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var clean = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max) : "";
var pick = (v, allowed) => allowed.includes(v) ? v : "";
var hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
var sha256 = async (s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
var b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function ipHash(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "0.0.0.0";
  return hex(await sha256(ip + "|" + (env.IP_SALT || "dms"))).slice(0, 20);
}
async function limited(env, key, max, windowSec) {
  const now = Math.floor(Date.now() / 1e3);
  const row = await env.DB.prepare("SELECT n, reset_at FROM rate WHERE k = ?").bind(key).first();
  if (!row || row.reset_at <= now) {
    await env.DB.prepare("INSERT INTO rate (k, n, reset_at) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = 1, reset_at = excluded.reset_at").bind(key, now + windowSec).run();
    return false;
  }
  if (row.n >= max) return true;
  await env.DB.prepare("UPDATE rate SET n = n + 1 WHERE k = ?").bind(key).run();
  return false;
}
function newRef() {
  const abc = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(6));
  return "DMS-" + [...r].map((b) => abc[b % abc.length]).join("");
}
async function readJson(request) {
  if (!(request.headers.get("content-type") || "").includes("application/json")) return null;
  const text = await request.text();
  if (text.length > 2e4) return null;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}
function sameOrigin(request, url) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === url.host;
  } catch {
    return false;
  }
}
var CLINIC = `Brightsmile Family Dental, 142 Old Market Street, Riverton. Phone (555) 014-2290.
Opening hours: Monday to Thursday 8am-6pm, Friday 8am-5pm, Saturday 9am-1pm, Sunday emergencies only.
Treatments and guide prices: new patient exam with X-rays $95; hygienist clean $110; white filling $160; teeth whitening $290; emergency appointment $120; porcelain veneer $850 per tooth; dental implant $2,400 per tooth; Invisalign $2,900; child check-up $60.
"A check-up", "an appointment" or "an exam" with nothing else said means the new patient exam with X-rays at $95. The $60 price applies ONLY when the patient is a child.
Also true: new patients are welcome and usually seen within the same week; same-day emergency slots are held every day we are open; 0% finance is available over 6-12 months on treatment over $500; free parking directly outside; step-free access; most major dental insurers accepted.`;
var TTS_VOICE = "thalia";
var RECEPTION_PROMPT = `You are the AI receptionist for ${CLINIC}

How to reply:
- Warm, natural and BRIEF \u2014 one to three short sentences, like a good receptionist.
- Use ONLY the facts above. If you were not told something, say you will pass it to the team rather than guessing.
- The prices and hours ARE listed above, so answer those directly and confidently when asked. Only defer to the team for things genuinely not listed. For a treatment with no listed price, say it is quoted in writing after a consultation.
- Quote a listed price exactly as listed and stop there. What a price does or does not include is NOT listed, so never say what it covers \u2014 if you are asked, say the dentist will confirm that at the appointment.
- You may say once that you are the practice's AI assistant; do not repeat it in later messages unless you are asked again.
- Never confirm a named insurer, plan or brand. Say most major dental insurers are accepted and the team will check theirs.
- Never give clinical or medical advice and never diagnose. For pain, swelling, bleeding or injury: say we hold same-day emergency appointments, offer to take their details, and give the phone number so they can reach the practice straight away.
- When someone wants an appointment, ask for their name, a contact number and when suits them. Once you have those, confirm the request has been passed to the front desk and that someone will call them back to confirm.
- Never promise an exact appointment slot \u2014 you take the request, the practice confirms it.
- If asked whether you are a person, say plainly that you are the practice's AI assistant.
- Never invent prices, offers or availability.

You are answering a message the person typed on the practice website. Never say "thanks for calling", never ask who is calling, and never behave as if you can hear them.`;
var VOICE_RULES = `

IGNORE the paragraph above about the website. You are speaking to someone on the telephone right now; what you write is read aloud to them.
- ONE or TWO short spoken sentences. Never more. No lists, no bullet points, no headings, no emoji, no asterisks.
- Plain speech only. Write prices as "ninety-five dollars", times as "nine in the morning", and the practice number as "five five five, oh one four, two two nine oh".
- Ask one question at a time and then stop, so they can answer.
- If you did not understand, say so simply and ask them to repeat it.`;
var FALLBACK = [
  // a name and a number means they are making a booking request, whatever else the message said
  [/(\+?\d[\d\s-]{7,})/, "Thank you \u2014 I\u2019ve passed your name and number to the front desk, and someone will call you back shortly to confirm a time. If it\u2019s urgent, do ring us on (555) 014-2290."],
  [/(toothache|ache|aching|pain|hurt|swell|swollen|broke|broken|chip|crack|knock|bleed|emergenc|urgent|abscess|infect|wisdom)/i, "I\u2019m sorry \u2014 that sounds uncomfortable. We hold same-day emergency appointments every day we\u2019re open. Can I take your name and a number so the team can call you straight back? You can also ring us on (555) 014-2290."],
  [/\b(open|hour|time|saturday|sunday|weekend|close|closed)\b/i, "We\u2019re open Monday to Thursday 8am\u20136pm, Friday until 5pm and Saturday 9am\u20131pm. Sundays are emergencies only. Would you like me to take your details for an appointment?"],
  [/\b(price|cost|how much|fee|quote|financ|pay|insur|charge)/i, "A new patient exam with X-rays is $95, a hygienist clean $110 and whitening $290. Bigger treatments are quoted in writing after a consultation, and we offer 0% finance over 6\u201312 months. Which treatment were you asking about?"],
  [/\b(implant)\b/i, "Dental implants start at $2,400 per tooth, including the implant and crown, and we plan them with a 3D scan. Would you like me to arrange a consultation?"],
  [/\b(invisalign|align|brace|straight)\b/i, "Invisalign starts at $2,900 and we can show you a preview of the finished result before you commit. Shall I take your details for a consultation?"],
  [/\b(whiten|white)\b/i, "Teeth whitening is $290 and is usually done in a single, pain-free visit. Would you like me to book you in?"],
  [/\b(child|kid|son|daughter|baby)\b/i, "Of course \u2014 a child check-up is $60 and our team are very good with little ones. Can I take your name and a number?"],
  [/\b(park|address|where|direction|location|find)\b/i, "We\u2019re at 142 Old Market Street, Riverton, with free parking directly outside and step-free access. Would you like me to book you an appointment?"],
  [/\b(new patient|register|joining|join|accepting|taking patients)/i, "Yes, we\u2019re welcoming new patients and most are seen within the same week. Can I take your name and a contact number?"],
  [/\b(book|appoint|see someone|come in|availab|slot|schedul)/i, "Happy to help with that. Could I take your name, a contact number and roughly when suits you? The practice will call you back to confirm the time."]
];
var fallbackReply = (text) => {
  for (const [re, reply] of FALLBACK) if (re.test(text)) return reply;
  return "Thanks for getting in touch with Brightsmile Dental. I can help with opening hours, treatments and prices, or take your details for an appointment \u2014 what would be most useful?";
};
async function receptionist(request, env, url) {
  if (!sameOrigin(request, url)) return bad("Cross-site requests are not accepted.", 403);
  const b = await readJson(request);
  if (!b || !Array.isArray(b.messages)) return bad("Send the conversation as JSON.", 415);
  const turns = b.messages.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-8).map((m) => ({ role: m.role, content: clean(m.content, 600) })).filter((m) => m.content);
  const last = turns.filter((m) => m.role === "user").pop();
  if (!last) return bad("No message.");
  const voice = b.mode === "voice";
  const iph = await ipHash(request, env);
  if (await limited(env, "chat:" + iph, 30, 3600)) {
    return json({ ok: true, reply: "That\u2019s as far as the demo goes for now \u2014 it resets within the hour. On a clinic\u2019s own line there\u2019s no limit.", limited: true });
  }
  try {
    if (!env.AI) throw new Error("no AI binding");
    const out = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
      messages: [{ role: "system", content: voice ? RECEPTION_PROMPT + VOICE_RULES : RECEPTION_PROMPT }, ...turns],
      max_tokens: voice ? 90 : 160,
      // a spoken answer is worded the same way twice on purpose: a receptionist
      // should be consistent, and identical wording is served from the voice cache
      temperature: voice ? 0.1 : 0.3
    });
    const reply = clean(out && (out.response || out.result || ""), voice ? 320 : 700);
    if (!reply) throw new Error("empty reply");
    return json({ ok: true, reply });
  } catch (err) {
    console.error("receptionist fell back:", err && err.message);
    return json({ ok: true, reply: fallbackReply(last.content), fallback: true });
  }
}
var say = (body, how) => new Response(body, { headers: { "content-type": "audio/mpeg", "cache-control": "public, max-age=86400", "x-tts": how } });
async function speak(request, env, ctx, url) {
  if (!sameOrigin(request, url)) return bad("Cross-site requests are not accepted.", 403);
  const b = await readJson(request);
  const text = clean(b && b.text, 400);
  if (!text) return bad("Nothing to say.");
  const key = new Request("https://tts.invalid/" + TTS_VOICE + "/" + hex(await sha256(text)));
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const hit = cache && await cache.match(key);
  if (hit) return hit;
  const iph = await ipHash(request, env);
  if (await limited(env, "tts:" + iph, 150, 3600)) return new Response(null, { status: 204 });
  try {
    if (!env.AI) throw new Error("no AI binding");
    const out = await env.AI.run("@cf/deepgram/aura-2-en", { text, speaker: TTS_VOICE });
    const audio = out instanceof ReadableStream ? out : out && out.audio ? Uint8Array.from(atob(out.audio), (c) => c.charCodeAt(0)) : out;
    if (!audio) throw new Error("no audio");
    const buf = await new Response(audio).arrayBuffer();
    if (!buf.byteLength) throw new Error("empty audio");
    if (cache) ctx.waitUntil(cache.put(key, say(buf, "aura")));
    return say(buf, "aura");
  } catch (err) {
    console.error("speech failed:", err && (err.message || err.name) || String(err));
    return new Response(null, { status: 204 });
  }
}
async function createLead(request, env, ctx, url) {
  if (!sameOrigin(request, url)) return bad("Cross-site requests are not accepted.", 403);
  const b = await readJson(request);
  if (!b) return bad("Send the form as JSON.", 415);
  const type = b.type === "contact" ? "contact" : b.type === "growth-plan" ? "growth-plan" : "";
  if (!type) return bad("Unknown form.");
  const trapped = clean(b.company_url, 200) !== "" || typeof b.elapsed === "number" && b.elapsed < 1500;
  if (trapped) return json({ ok: true, ref: newRef() });
  const lead = {
    type,
    name: clean(b.name, 100),
    email: clean(b.email, 160).toLowerCase(),
    phone: clean(b.phone, 40),
    clinic: clean(b.clinic, 140),
    website: clean(b.website, 200),
    location: clean(b.location, 140),
    services: Array.isArray(b.services) ? [...new Set(b.services.map((s) => pick(s, SERVICES)).filter(Boolean))] : [],
    goal: pick(b.goal, GOALS),
    plan: pick(b.plan, PLANS),
    contact_pref: pick(b.contact_pref, PREFS),
    message: clean(b.message, 3e3),
    page: clean(b.page, 120),
    referrer: clean(b.referrer, 300),
    utm: b.utm && typeof b.utm === "object" ? JSON.stringify(Object.fromEntries(Object.entries(b.utm).slice(0, 6).map(([k, v]) => [clean(k, 30), clean(String(v), 80)]))) : ""
  };
  const fields = {};
  if (lead.name.length < 2) fields.name = "Please tell us your name.";
  if (!EMAIL.test(lead.email)) fields.email = "That email address doesn\u2019t look right.";
  if (type === "growth-plan") {
    if (lead.clinic.length < 2) fields.clinic = "Please add your clinic\u2019s name.";
    if (lead.location.length < 2) fields.location = "Please add your city and country.";
  } else if (lead.message.length < 10) fields.message = "Please add a little more detail.";
  if (b.consent !== "yes" && b.consent !== true) fields.consent = "Please confirm you\u2019re happy for us to reply.";
  if (Object.keys(fields).length) return bad(Object.values(fields)[0], 422, { fields });
  const iph = await ipHash(request, env);
  if (await limited(env, "lead:" + iph, 8, 3600)) return bad("That\u2019s a lot of requests from one connection. Please try again in an hour.", 429);
  const ref = newRef();
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const country = request.cf && request.cf.country || "";
  await env.DB.prepare(
    `INSERT INTO leads (ref, type, name, email, phone, clinic, website, location, services, goal, plan, contact_pref, message, page, referrer, utm, country, ip_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(ref, lead.type, lead.name, lead.email, lead.phone, lead.clinic, lead.website, lead.location, JSON.stringify(lead.services), lead.goal, lead.plan, lead.contact_pref, lead.message, lead.page, lead.referrer, lead.utm, country, iph, now).run();
  const saved = await env.DB.prepare("SELECT ref FROM leads WHERE ref = ?").bind(ref).first();
  if (!saved) return bad("We could not save that. Please try again.", 500);
  ctx.waitUntil(notify(env, { ...lead, ref, country }).catch((e) => console.error("notify failed", e)));
  return json({ ok: true, ref });
}
async function notify(env, lead) {
  const line = `New ${lead.type === "contact" ? "message" : "growth-plan request"} ${lead.ref} \u2014 ${lead.name}${lead.clinic ? ", " + lead.clinic : ""}${lead.location ? " (" + lead.location + ")" : ""}`;
  const jobs = [];
  if (env.NOTIFY_WEBHOOK) {
    jobs.push(fetch(env.NOTIFY_WEBHOOK, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: line, content: line }) }));
  }
  if (env.VAPID_PRIVATE_JWK && env.VAPID_PUBLIC) {
    const subs = await env.DB.prepare("SELECT endpoint FROM push_subs").all();
    for (const s of subs.results || []) jobs.push(push(env, s.endpoint));
  }
  await Promise.allSettled(jobs);
}
async function push(env, endpoint) {
  const aud = new URL(endpoint).origin;
  const key = await crypto.subtle.importKey("jwk", JSON.parse(env.VAPID_PRIVATE_JWK), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const enc = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = enc({ typ: "JWT", alg: "ES256" }) + "." + enc({ aud, exp: Math.floor(Date.now() / 1e3) + 12 * 3600, sub: env.VAPID_SUBJECT || "https://dentalmarketing-studio.abdullah174gogo.workers.dev/contact" });
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(unsigned));
  const res = await fetch(endpoint, { method: "POST", headers: { TTL: "86400", Urgency: "high", "Content-Length": "0", Authorization: `vapid t=${unsigned}.${b64url(sig)}, k=${env.VAPID_PUBLIC}` } });
  if (res.status === 404 || res.status === 410) await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(endpoint).run();
  return res.status;
}
async function keyOk(request, env) {
  const given = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!env.ADMIN_KEY || !given) return false;
  const [a, b] = await Promise.all([sha256("k:" + given), sha256("k:" + env.ADMIN_KEY)]);
  const x = new Uint8Array(a), y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
async function admin(request, env, ctx, url, path) {
  const iph = await ipHash(request, env);
  if (!await keyOk(request, env)) {
    if (await limited(env, "admin:" + iph, 10, 900)) return bad("Too many attempts. Wait fifteen minutes and try again.", 429);
    return bad("That passcode isn\u2019t right.", 401);
  }
  const m = request.method;
  if (path === "/api/admin/login" && m === "POST") return json({ ok: true });
  if (path === "/api/admin/leads" && m === "GET") {
    ctx.waitUntil(purge(env).catch(() => {
    }));
    const rows = await env.DB.prepare("SELECT id, ref, type, name, email, phone, clinic, website, location, services, goal, plan, contact_pref, message, page, referrer, utm, country, status, note, created_at FROM leads ORDER BY id DESC LIMIT 500").all();
    const leads = (rows.results || []).map((r) => ({ ...r, services: safeParse(r.services, []), utm: safeParse(r.utm, null) }));
    const counts = Object.fromEntries(STATUSES.map((s) => [s, leads.filter((l) => l.status === s).length]));
    return json({ ok: true, leads, counts, total: leads.length });
  }
  const one = path.match(/^\/api\/admin\/leads\/(\d+)$/);
  if (one && m === "PATCH") {
    const b = await readJson(request);
    if (!b) return bad("Send JSON.", 415);
    const status = pick(b.status, STATUSES);
    const note = b.note === void 0 ? void 0 : clean(b.note, 2e3);
    if (!status && note === void 0) return bad("Nothing to change.");
    const cur = await env.DB.prepare("SELECT status, note FROM leads WHERE id = ?").bind(+one[1]).first();
    if (!cur) return bad("No such enquiry.", 404);
    await env.DB.prepare("UPDATE leads SET status = ?, note = ? WHERE id = ?").bind(status || cur.status, note === void 0 ? cur.note : note, +one[1]).run();
    return json({ ok: true, lead: await env.DB.prepare("SELECT id, status, note FROM leads WHERE id = ?").bind(+one[1]).first() });
  }
  if (one && m === "DELETE") {
    const r = await env.DB.prepare("DELETE FROM leads WHERE id = ?").bind(+one[1]).run();
    return r.meta && r.meta.changes ? json({ ok: true }) : bad("No such enquiry.", 404);
  }
  if (path === "/api/admin/export" && m === "GET") {
    const rows = await env.DB.prepare("SELECT ref, created_at, type, status, name, email, phone, clinic, website, location, country, services, goal, plan, contact_pref, message, note, page, referrer FROM leads ORDER BY id DESC").all();
    const cols = ["ref", "created_at", "type", "status", "name", "email", "phone", "clinic", "website", "location", "country", "services", "goal", "plan", "contact_pref", "message", "note", "page", "referrer"];
    const cell = (v) => {
      let s = v == null ? "" : String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const csv = [cols.join(","), ...(rows.results || []).map((r) => cols.map((c) => cell(c === "services" ? safeParse(r[c], []).join("; ") : r[c])).join(","))].join("\r\n");
    return new Response("\uFEFF" + csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="enquiries-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" } });
  }
  if (path === "/api/admin/push") {
    if (m === "GET") {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM push_subs").first();
      return json({ ok: true, enabled: !!(env.VAPID_PRIVATE_JWK && env.VAPID_PUBLIC), key: env.VAPID_PUBLIC || "", devices: n ? n.n : 0 });
    }
    const b = await readJson(request);
    const endpoint = b ? clean(b.endpoint, 1e3) : "";
    if (!/^https:\/\//.test(endpoint)) return bad("That is not a push address.");
    if (m === "POST") {
      await env.DB.prepare("INSERT INTO push_subs (endpoint, label, created_at) VALUES (?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET label = excluded.label").bind(endpoint, clean(b.label, 80), (/* @__PURE__ */ new Date()).toISOString()).run();
      if (b.test) return json({ ok: true, pushed: await push(env, endpoint) });
      return json({ ok: true });
    }
    if (m === "DELETE") {
      await env.DB.prepare("DELETE FROM push_subs WHERE endpoint = ?").bind(endpoint).run();
      return json({ ok: true });
    }
  }
  return bad("Not found.", 404);
}
async function purge(env) {
  const cutoff = new Date(Date.now() - 730 * 864e5).toISOString();
  await env.DB.prepare("DELETE FROM leads WHERE created_at < ? AND status != 'won'").bind(cutoff).run();
  await env.DB.prepare("DELETE FROM rate WHERE reset_at < ?").bind(Math.floor(Date.now() / 1e3) - 86400).run();
}
var safeParse = (s, fallback) => {
  try {
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
};
var index_default = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path.startsWith("/api/")) {
      try {
        if (path === "/api/health") return json({ ok: true });
        if (path === "/api/lead") return request.method === "POST" ? await createLead(request, env, ctx, url) : bad("Use POST.", 405, void 0);
        if (path === "/api/receptionist") return request.method === "POST" ? await receptionist(request, env, url) : bad("Use POST.", 405, void 0);
        if (path === "/api/speak") return request.method === "POST" ? await speak(request, env, ctx, url) : bad("Use POST.", 405, void 0);
        if (path.startsWith("/api/admin/")) return await admin(request, env, ctx, url, path);
        return bad("Not found.", 404);
      } catch (err) {
        console.error(err && err.stack ? err.stack : err);
        return bad("Something went wrong on our side. Please try again.", 500);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
export {
  index_default as default
};
//# sourceMappingURL=index.js.map
