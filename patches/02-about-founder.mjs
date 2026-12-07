/*
  Patch 02 (7 Dec 2026): put Abdullah's face and name on the About page.

  A one-person studio is trusted for the person behind it, so the About page gets a
  "Who you'll work with" block in the page's own split layout, just before "Small on
  purpose". It links to the growth plan and to his GitHub profile. No claims beyond what he
  does: he designs and builds the sites, runs the ads and builds the receptionist.

    node patches/02-about-founder.mjs
*/
import fs from 'node:fs';

const F = 'public/about.html';
let s = fs.readFileSync(F, 'utf8');
if (s.includes('aria-labelledby="me-h"')) { console.log('already applied'); process.exit(0); }

// reuse the arrow icon the page's own buttons use
const say = s.slice(s.indexOf('aria-labelledby="say-h"'));
const arrow = (say.match(/<a class="btn" href="\/contact">Contact us(<svg[\s\S]*?<\/svg>)<\/a>/) || [])[1];
if (!arrow) throw new Error('could not find the button arrow');

const block = `<section class="sec" aria-labelledby="me-h">
 <div class="wrap"><div class="split">
  <div data-reveal="left"><figure class="photo photo--tall" style="max-width:460px"><img src="/img/abdullah-800.webp?v=1" srcset="/img/abdullah-480.webp?v=1 480w, /img/abdullah-800.webp?v=1 800w" sizes="(max-width:900px) 100vw, 460px" width="800" height="1000" alt="Abdullah Nasir, who runs Dental Marketing Studio" loading="lazy" decoding="async"></figure></div>
  <div data-reveal="right">
   <p class="eyebrow">Who you’ll work with</p>
   <h2 class="h2" id="me-h" style="margin-top:20px">I’m Abdullah. You’ll talk to <span class="mark">me, not a sales team.</span></h2>
   <p class="lead" style="margin-top:20px">I run the studio and I do the work: I design and build the websites, set up and run the Google Ads, and build the AI receptionist. When you send a message, I’m the one who reads it and replies.</p>
   <div class="actions" style="margin-top:28px"><a class="btn" href="/growth-plan">Get a growth plan${arrow}</a><a class="btn btn--ghost" href="https://github.com/abdullah-nasirr" target="_blank" rel="noopener">See my work on GitHub${arrow}</a></div>
  </div>
 </div></div>
</section>

`;
const at = s.indexOf('<section class="sec sec--tint" aria-labelledby="set-h"');
if (at < 0) throw new Error('could not find the "Small on purpose" section');
s = s.slice(0, at) + block + s.slice(at);
fs.writeFileSync(F, s);
console.log('added the founder block to ' + F);
