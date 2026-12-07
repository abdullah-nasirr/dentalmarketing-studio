/*
  Patch 04 (7 Dec 2026): a page for dentists opening a new practice, /new-practice.

  Built from how-it-works.html (same head, header, footer and CSS classes), with the 90-day
  marketing launch plan from the 1 Dec blueprint carousel, the plan as a downloadable PDF,
  and the site's own closing CTA. Also: a footer link on every page, a sitemap entry, and
  an Open Graph image cut from the blueprint.

    node patches/04-new-practice-page.mjs

  No statistics and no promises; the Google features named are real (a future opening date
  in Google Business Profile, Google's own review link).
*/
import fs from 'node:fs';
import { createRequire } from 'node:module';
const sharp = createRequire('C:/Users/Techiezoid/Downloads/Abdullah-Upwork-System/tools/')('sharp');

const P = 'public/';
const BASE = 'https://dentalmarketing-studio.abdullah174gogo.workers.dev';
const BP = '../content-posts/launch-blueprint/';

/* ---- assets: the plan PDF, the blueprint picture, an OG image ---- */
fs.mkdirSync(P + 'media', { recursive: true });
fs.copyFileSync(BP + 'launch-plan.pdf', P + 'media/launch-plan.pdf');
await sharp(BP + 'panorama.png').extract({ left: 0, top: 0, width: 2160, height: 1350 }).resize(1600, 1000).webp({ quality: 84 }).toFile(P + 'img/new-practice-1600.webp');
await sharp(BP + 'panorama.png').extract({ left: 0, top: 0, width: 2160, height: 1350 }).resize(900, 563).webp({ quality: 82 }).toFile(P + 'img/new-practice-900.webp');
await sharp(BP + 'panorama.png').extract({ left: 1080, top: 0, width: 4320, height: 1350 }).resize(2400, 750).webp({ quality: 84 }).toFile(P + 'img/new-practice-plan.webp');
await sharp(BP + 'panorama.png').extract({ left: 0, top: 0, width: 2571, height: 1350 }).resize(1200, 630).png({ compressionLevel: 9 }).toFile(P + 'og/new-practice.png');

/* ---- the page ---- */
const tpl = fs.readFileSync(P + 'how-it-works.html', 'utf8');
const svgs = [...tpl.matchAll(/<svg[\s\S]*?<\/svg>/g)].map((m) => m[0]);
const tick = (tpl.match(/<ul class="ticks"><li>(<svg[\s\S]*?<\/svg>)/) || [])[1];
const crumbSep = (tpl.match(/<nav class="crumbs"[^>]*><a href="\/">Home<\/a>(<svg[\s\S]*?<\/svg>)/) || [])[1];
const arrow = (tpl.match(/<a class="btn" href="\/growth-plan">Start with a free growth plan(<svg[\s\S]*?<\/svg>)<\/a>/) || [])[1];
if (!tick || !crumbSep || !arrow) throw new Error('template icons not found');
const work = fs.readFileSync(P + 'work.html', 'utf8');
let cta = work.slice(work.indexOf('<section class="cta"'), work.indexOf('</section>', work.indexOf('<section class="cta"')) + 10);
cta = cta.replace('<p class="eyebrow">Your clinic next</p>', '<p class="eyebrow">Opening soon?</p>')
  .replace(/<h2 id="cta-h">[\s\S]*?<\/h2>/, '<h2 id="cta-h">Want this done <span class="mark">before day one?</span></h2>')
  .replace(/<p class="fin__p">[\s\S]*?<\/p>/, '<p class="fin__p">Ask for a free growth plan and tell us when you open. We’ll send back what we’d set up, in what order, and exactly what it costs.</p>')
  .replace('href="/growth-plan?service=website"', 'href="/growth-plan?goal=new-clinic"');
if (!cta.includes('before day one')) throw new Error('CTA not adapted');

const PLAN = [
  ['90 days out', 'Get found', ['Claim your Google Business Profile and start verification now, it can take a while.', 'Set your opening date in the profile, and choose “Dentist” (or your specialty) as the main category.', 'Register your domain and a practice email that uses it.', 'Write down one name, address and phone number, and use them exactly the same way everywhere.']],
  ['60 days out', 'Get booked', ['Website live: services, new-patient prices if you publish them, insurance you take, parking and directions.', 'A “book your first visit” form, so patients can book before you open.', 'Connect Google Search Console, and link the website from your Google profile.']],
  ['30 days out', 'Get answered', ['Decide who answers at lunch, after 5pm and on Saturdays: a person, an answering service or an AI receptionist.', 'Set up a text-back for missed calls.', 'Build a Google Ads campaign around your opening area, ready to switch on.']],
  ['7 days out', 'Get ready', ['Call your own number and book through your own form. Fix whatever breaks.', 'Add real photos of the finished office and the team to the website and the Google profile.']],
  ['Opening week', 'Get reviewed', ['Send every patient your direct Google review link the same day.', 'Reply to every review, good or bad.', 'Post an update on your Google profile that you are open.']],
];
const cards = PLAN.map(([when, title, items], i) => `   <article class="card card--hover" data-reveal style="--d:${i * 0.06}s"><p class="eyebrow">${when}</p><h3 style="margin-top:14px">${title}</h3><ul class="ticks" style="margin:18px 0 0">${items.map((t) => `<li>${tick}<span>${t}</span></li>`).join('')}</ul></article>`).join('\n');

const TITLE = 'Marketing for a new dental practice — Dental Marketing Studio';
const DESC = 'Opening a dental practice? The marketing to have live in the 90 days before your first patient: Google listing, website booking, calls answered, reviews from week one. Free one-page plan.';
const main = `<main id="main">

<section class="phead" aria-labelledby="ph">
 <div class="wrap"><div class="phead__in">
  <div class="phead__copy">
   <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a>${crumbSep}<span aria-current="page">New practices</span></nav>
   <p class="eyebrow">For new practices</p>
   <h1 class="h1" id="ph">Opening a dental practice? Open your marketing <span class="mark">first.</span></h1>
   <p class="lead">Patients look you up before they ever call. This is what to have live in the 90 days before your first patient walks in, and the whole plan fits on one page you can keep.</p>
   <div class="actions"><a class="btn" href="/media/launch-plan.pdf" download>Download the 90-day plan${arrow}</a><a class="btn btn--ghost" href="/growth-plan?goal=new-clinic">Get a free growth plan</a></div>
  </div>
  <div class="phead__vis"><figure class="photo photo--wide"><img src="/img/new-practice-1600.webp?v=1" srcset="/img/new-practice-900.webp?v=1 900w, /img/new-practice-1600.webp?v=1 1600w" sizes="(max-width:900px) 100vw, 560px" width="1600" height="1000" alt="The marketing launch plan drawn as a dental practice blueprint" fetchpriority="high"></figure></div>
 </div></div>
</section>

<section class="sec sec--top0" aria-labelledby="plan-h">
 <div class="wrap">
  <div class="shead shead--split" data-reveal><div><p class="eyebrow">The 90-day plan</p><h2 class="h2" id="plan-h">Five stages, <span class="mark">90 days to opening week.</span></h2></div><p class="lead">Start at the top. Each stage leans on the one before it: a listing patients can find, a site they can book from, a phone that gets answered, and reviews from the first week.</p></div>
  <div class="grid g3">
${cards}
  </div>
 </div>
</section>

<section class="sec sec--tint" aria-labelledby="bp-h">
 <div class="wrap">
  <div class="shead" data-reveal><p class="eyebrow">The same plan, as a blueprint</p><h2 class="h2" id="bp-h">Every step has a place <span class="mark">in the practice.</span></h2></div>
  <figure class="photo" data-reveal style="margin-top:32px"><img src="/img/new-practice-plan.webp?v=1" width="2400" height="750" alt="Floor plan of a dental practice with four numbered marketing steps along a 90-day countdown" loading="lazy" decoding="async"></figure>
  <div class="actions" style="margin-top:28px" data-reveal><a class="btn" href="/media/launch-plan.pdf" download>Download the checklist (PDF)${arrow}</a></div>
 </div>
</section>

${cta}

</main>`;

let html = tpl.slice(0, tpl.indexOf('<main')) + main + tpl.slice(tpl.indexOf('</main>') + 7);
const rep = (a, b) => { if (!html.includes(a)) throw new Error('template text not found: ' + a.slice(0, 60)); html = html.split(a).join(b); };
const oldDesc = (tpl.match(/<meta name="description" content="([^"]+)"/) || [])[1];
rep('How it works — Dental Marketing Studio', TITLE);
rep(oldDesc, DESC);
rep(`${BASE}/how-it-works"`, `${BASE}/new-practice"`);
rep(`${BASE}/og/how-it-works.png`, `${BASE}/og/new-practice.png`);
html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: BASE + '/' }, { '@type': 'ListItem', position: 2, name: 'New practices', item: BASE + '/new-practice' }] })}</script>`);
fs.writeFileSync(P + 'new-practice.html', html);
console.log('wrote public/new-practice.html');

/* ---- footer link on every page, and the sitemap ---- */
const pages = [];
const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = d + f.name; if (f.isDirectory()) walk(p + '/'); else if (p.endsWith('.html')) pages.push(p); } };
walk(P);
const anchor = '<li><a href="/growth-plan">Get a free growth plan</a></li>';
let n = 0;
for (const f of pages) {
  let s = fs.readFileSync(f, 'utf8');
  if (!s.includes(anchor) || s.includes('href="/new-practice">')) continue;
  s = s.replace(anchor, () => anchor + '<li><a href="/new-practice">Opening a new practice</a></li>');
  fs.writeFileSync(f, s); n++;
}
console.log('footer link added on ' + n + ' pages');
let sm = fs.readFileSync(P + 'sitemap.xml', 'utf8');
if (!sm.includes('/new-practice<')) {
  sm = sm.replace('</urlset>', () => `  <url><loc>${BASE}/new-practice</loc><lastmod>2026-12-07</lastmod></url>\n</urlset>`);
  fs.writeFileSync(P + 'sitemap.xml', sm);
  console.log('sitemap updated');
}
