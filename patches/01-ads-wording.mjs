/*
  Patch 01 (7 Dec 2026): the Google Ads proof says only what the screenshots show.

  "United States", "a call or a form", "per enquiry", "shared on their terms", "one general
  and one running higher-value treatment campaigns" and "paying clients" were written by
  Claude, not told by Abdullah. All he said is that these are two dental clients' accounts.
  This keeps the numbers exactly as the Google Ads overviews print them.

    node patches/01-ads-wording.mjs
*/
import fs from 'node:fs';

const FILES = ['public/work.html', 'public/services/google-ads.html'];
const SWAPS = [
  ['Two ad accounts, and what an enquiry <span class="mark">actually cost.</span>', 'Two ad accounts, and what a conversion <span class="mark">actually cost.</span>'],
  ['Two dental practices in the United States, one general and one running higher-value treatment campaigns. We can’t name them — the figures belong to the clients and are shared on their terms — so these are their own Google Ads overviews, with the identifying details left out of frame.',
    'Two dental clients’ Google Ads accounts. We don’t name the clients, so these are their own Google Ads overviews with the identifying details left out of frame.'],
  ['Conversions for the first practice, over five and a half months', 'Conversions in the first account, Nov 2025 – Apr 2026'],
  ['What each of those enquiries cost in ad spend', 'Cost per conversion in that account'],
  ['Conversions for the second practice, over three years', 'Conversions in the second account, Feb 2023 – Apr 2026'],
  ['Its conversion rate, at $78.41 an enquiry', 'Its conversion rate, at $78.41 per conversion'],
  ['November 2025 to April 2026. 457 enquiries at $13.75 each, on $6,280 of spend.', 'Nov 4, 2025 – Apr 13, 2026: 457 conversions at $13.75 each, on $6.28K of spend.'],
  ['February 2023 to April 2026. A higher cost per enquiry, on treatments worth far more per patient.', 'Feb 14, 2023 – Apr 12, 2026: 156 conversions at $78.41 each, a 13.95% conversion rate.'],
  ['A conversion here is a tracked enquiry — a call or a form — not a booked patient. What an enquiry costs depends on the treatment and the area: $13.75 and $78.41 are two real accounts, not a range we can promise you. Figures are read straight from the clients’ own Google Ads accounts.',
    'A conversion is the action each account was set up to count; it is not a booked patient. What a conversion costs depends on the treatment and the area: $13.75 and $78.41 are two accounts, not a range we can promise you. Figures are read straight from the accounts’ own Google Ads overviews.'],
];
const WORK_ONLY = [
  ['The first two are paying clients’ results,', 'The first two are clients’ results,'],
  ['What an enquiry actually cost', 'What a conversion actually cost'],
];

for (const f of FILES) {
  let s = fs.readFileSync(f, 'utf8');
  const list = f.endsWith('work.html') ? [...SWAPS, ...WORK_ONLY] : SWAPS;
  for (const [a, b] of list) {
    if (!s.includes(a)) { if (list === SWAPS || !WORK_ONLY.some(([w]) => w === a)) throw new Error(f + ': not found: ' + a.slice(0, 70)); console.log(f + ': (skipped, not present) ' + a.slice(0, 40)); continue; }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(f, s);
  console.log('patched ' + f);
}
for (const f of FILES) {
  const s = fs.readFileSync(f, 'utf8');
  const left = ['United States', 'shared on their terms', 'a call or a form', 'five and a half', 'paying clients', 'enquiries at $13.75'].filter((w) => s.includes(w));
  if (left.length) throw new Error(f + ' still says: ' + left.join(', '));
}
console.log('clean');
