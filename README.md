# Dental Marketing Studio — website

The website and backend for **Dental Marketing Studio**, a marketing studio that works only with dental clinics: websites, Google Ads, Local SEO and an AI receptionist.

**Live:** https://dentalmarketing-studio.abdullah174gogo.workers.dev

![Home page, desktop](docs/screenshots/home-desktop.webp)

<p align="center"><img src="docs/screenshots/home-mobile.webp" alt="Home page on a phone" width="300"></p>

## What's in it

**17 pages, no framework.** Home, Services with a page for each service, Our work, How it works, Pricing, About, FAQ, a three-step growth-plan form, Contact, Privacy, Terms, a 404 page and a private admin inbox. Plain HTML, CSS and JavaScript, self-hosted fonts, an Open Graph image for every page, JSON-LD, a sitemap and `robots.txt`.

**Lead capture that lands in a real inbox.** The growth-plan and contact forms post to the Worker, which validates every field against an allow-list, rate-limits by a salted hash of the visitor's IP (the address itself is never stored) and writes the enquiry to Cloudflare D1 with a reference number.

**A private admin inbox at `/admin`.** Passcode-protected (compared as hashes, never in plain text). Each enquiry can be marked new / contacted / won / lost / spam, given a note or deleted, and the whole inbox exports to CSV. New enquiries arrive as a Web Push notification on the owner's phone (VAPID, signed in the Worker with no library) and as a message to a chat webhook.

**An AI receptionist you can talk to.** On the AI receptionist page, a chat and a voice demo answer as a demo clinic (Brightsmile). Replies come from Llama 3.1 8B on Workers AI, held to the clinic's own facts: it quotes only listed prices, won't confirm an insurer it can't check, and takes a name and number for the front desk. Speech is Deepgram Aura-2 on Workers AI, cached with the Cache API so a repeated answer starts in a fraction of a second.

![AI receptionist page](docs/screenshots/receptionist.webp)

**Locked down.** A strict Content-Security-Policy (no third-party scripts, styles or fonts), `X-Frame-Options: DENY`, `nosniff`, a tight `Permissions-Policy` (the microphone only for this site, for the voice demo), long-lived immutable caching for hashed assets and `no-store` for the admin. No tracking cookies.

![Our work page](docs/screenshots/work.webp)

## Stack

| | |
|---|---|
| Hosting | Cloudflare Workers, with the site served as static assets |
| Backend | One Worker, `worker/index.js` |
| Database | Cloudflare D1 (SQLite), schema in `schema.sql` |
| AI | Workers AI: `@cf/meta/llama-3.1-8b-instruct-fast`, `@cf/deepgram/aura-2-en` |
| Notifications | Web Push (VAPID) and a webhook |

## API

| Route | Method | What it does |
|---|---|---|
| `/api/lead` | POST | Saves a growth-plan or contact enquiry |
| `/api/receptionist` | POST | One turn of the AI receptionist (chat or voice mode) |
| `/api/speak` | POST | Text to speech for the voice demo |
| `/api/admin/login` | POST | Checks the admin passcode |
| `/api/admin/leads` | GET | Lists the latest 500 enquiries with counts per status |
| `/api/admin/leads/:id` | PATCH / DELETE | Updates an enquiry's status and note, or deletes it |
| `/api/admin/export` | GET | Downloads every enquiry as CSV |
| `/api/admin/push` | GET / POST | Push status, and subscribing the admin's device to notifications |
| `/api/health` | GET | Health check |

## Layout

```
public/           the site: pages, styles.css, app.js, fonts, images, sw.js, _headers
worker/index.js   the API: leads, admin inbox, push, AI receptionist and speech
schema.sql        D1 tables: leads, rate, push_subs
wrangler.jsonc    Worker, assets, D1 and AI bindings
```

## Deploy

```bash
npx wrangler d1 execute dentalmarketing-studio --remote --file=schema.sql   # first time only
npx wrangler secret put ADMIN_KEY          # the admin passcode
npx wrangler secret put IP_SALT            # any long random string
npx wrangler secret put NOTIFY_WEBHOOK     # optional chat webhook URL
npx wrangler secret put VAPID_PRIVATE_JWK  # private key for Web Push
npx wrangler deploy
```

`styles.css` and `app.js` are cached for a year and referenced as `?v=<hash>`; change the query string in the pages when either file changes.

## Related work

Two concept clinic sites, designed and built for the studio's portfolio:

- **Brightsmile Dental** — a family practice, with an old site and its redesign side by side: [before](https://clinic-teardown.abdullah174gogo.workers.dev/before) · [after](https://clinic-teardown.abdullah174gogo.workers.dev/after)
- **Marsden Implants** — an implant clinic: [marsden-implants.abdullah174gogo.workers.dev](https://marsden-implants.abdullah174gogo.workers.dev/)

---

Designed and built by **Abdullah Nasir** · [Instagram](https://instagram.com/dentalmarketing.studio)

© 2026 Abdullah Nasir. All rights reserved. The code is published to show the work; it is not licensed for reuse.
