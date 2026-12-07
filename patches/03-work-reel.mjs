/*
  Patch 03 (7 Dec 2026): the 30-second portfolio video at the top of the Work page.

  A web copy of the ad (720x1280, ~3 MB, faststart) is self-hosted at /media/portfolio.mp4,
  so the page's CSP (media-src 'self') allows it. It never autoplays: preload="none" with a
  poster, so the page costs nothing until someone presses play.

    node patches/03-work-reel.mjs
*/
import fs from 'node:fs';

const F = 'public/work.html';
let s = fs.readFileSync(F, 'utf8');
if (s.includes('aria-labelledby="reel-h"')) { console.log('already applied'); process.exit(0); }

const block = `<section class="sec sec--top0" aria-labelledby="reel-h">
 <div class="wrap"><div class="split">
  <div data-reveal="left"><figure class="photo" style="max-width:340px;aspect-ratio:9/16;margin:0 auto;background:#061412"><video controls playsinline preload="none" poster="/img/portfolio-poster.webp?v=1" width="720" height="1280" style="width:100%;height:100%;object-fit:cover;display:block" aria-label="Thirty seconds of the studio's work"><source src="/media/portfolio.mp4?v=1" type="video/mp4"></video></figure></div>
  <div data-reveal="right">
   <p class="eyebrow">The work, in 30 seconds</p>
   <h2 class="h2" id="reel-h" style="margin-top:20px">Watch it first, <span class="mark">read it after.</span></h2>
   <p class="lead" style="margin-top:20px">An old dental site rebuilt, an implant clinic site, a dental client’s Google Ads account, and the AI receptionist answering a patient out loud. Turn the sound on for the receptionist.</p>
  </div>
 </div></div>
</section>

`;
const at = s.indexOf('<section class="sec sec--top0" aria-labelledby="case-h"');
if (at < 0) throw new Error('could not find the first case section');
s = s.slice(0, at) + block + s.slice(at);
fs.writeFileSync(F, s);
console.log('added the reel to ' + F);
