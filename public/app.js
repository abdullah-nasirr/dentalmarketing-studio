/* dentalmarketing.studio — behaviour. No dependencies. Every block checks that its markup exists first. */
(() => {
  'use strict';
  const d = document, root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const late = performance.now() > 1100; // the CSS safety net has already shown the page; do not hide it again
  root.classList.add('js');
  // Work that has to measure the page waits for a quiet moment, so the first paint is never held up by it.
  const later = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 150));

  /* looping decorations start once the page has loaded and settled (see html.js:not(.is-live) in the stylesheet) */
  const goLive = () => setTimeout(() => root.classList.add('is-live'), 700);
  if (d.readyState === 'complete') goLive(); else addEventListener('load', goLive, { once: true });

  /* ---------- scroll reveal ---------- */
  const reveals = $$('[data-reveal]');
  if (late || reduce || !('IntersectionObserver' in window)) {
    reveals.forEach((e) => e.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && (e.intersectionRatio >= 0.1 || e.intersectionRect.height > innerHeight * 0.22)) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }
    }, { threshold: [0, 0.01, 0.03, 0.06, 0.1, 0.25], rootMargin: '0px 0px -5% 0px' });
    reveals.forEach((e) => io.observe(e));
  }
  $$('.mark').forEach((m) => { if (!m.closest('[data-reveal]')) setTimeout(() => m.classList.add('in'), 500); });

  /* ---------- header: glass once scrolled, steps aside on the way down ---------- */
  const hdr = $('#hdr');
  const dock = $('#dock');
  const ctaBlock = $('.cta'), ftr = $('.ftr');
  let lastY = -1, menuOpen = false, megaOpen = false, tick = false;
  const inView = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  const onScroll = () => {
    tick = false;
    const y = scrollY;
    if (lastY < 0) lastY = y; // first scroll after a reload part-way down the page
    if (hdr) {
      hdr.classList.toggle('is-stuck', y > 10);
      if (!menuOpen && !megaOpen) {
        if (y > 560 && y > lastY + 6) hdr.classList.add('is-hidden');
        else if (y < lastY - 6 || y <= 560) hdr.classList.remove('is-hidden');
      }
    }
    if (dock) dock.classList.toggle('is-on', y > 760 && !inView(ctaBlock) && !inView(ftr));
    lastY = y;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  // Whether the page starts scrolled (a reload, an #anchor) is learnt from an observer, so nothing here forces a layout.
  if (hdr && 'IntersectionObserver' in window) {
    const top = d.createElement('i');
    top.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:10px;pointer-events:none';
    d.body.prepend(top);
    new IntersectionObserver((es) => hdr.classList.toggle('is-stuck', !es[0].isIntersecting)).observe(top);
  }

  /* ---------- services panel ---------- */
  const svcBtn = $('#svc-btn'), mega = $('#mega');
  if (svcBtn && mega) {
    let timer;
    const setMega = (open) => {
      megaOpen = open;
      mega.classList.toggle('is-open', open);
      svcBtn.setAttribute('aria-expanded', String(open));
      hdr.classList.toggle('is-menu', open || menuOpen);
      if (open) hdr.classList.remove('is-hidden');
    };
    // With a mouse the panel is already open from hovering, so a click must never shut it; touch and keyboard toggle.
    svcBtn.addEventListener('click', (e) => { if (fine && e.detail > 0) { setMega(true); return; } setMega(!megaOpen); });
    if (fine) {
      const openSoon = () => { clearTimeout(timer); setMega(true); };
      const closeSoon = () => { clearTimeout(timer); timer = setTimeout(() => setMega(false), 220); };
      svcBtn.addEventListener('pointerenter', openSoon);
      svcBtn.addEventListener('pointerleave', closeSoon);
      mega.addEventListener('pointerenter', () => clearTimeout(timer));
      mega.addEventListener('pointerleave', closeSoon);
    }
    d.addEventListener('click', (e) => { if (megaOpen && !mega.contains(e.target) && !svcBtn.contains(e.target)) setMega(false); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && megaOpen) { setMega(false); svcBtn.focus(); } });
    mega.addEventListener('focusout', (e) => { if (megaOpen && !mega.contains(e.relatedTarget) && e.relatedTarget !== svcBtn) setMega(false); });
  }

  /* ---------- mobile menu ---------- */
  const burger = $('#burger'), mnav = $('#mnav');
  if (burger && mnav) {
    const setNav = (open) => {
      menuOpen = open;
      mnav.classList.toggle('is-open', open);
      mnav.inert = !open;
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      root.classList.toggle('nav-open', open);
      hdr.classList.toggle('is-menu', open);
      hdr.classList.remove('is-hidden');
    };
    burger.addEventListener('click', () => setNav(!menuOpen));
    mnav.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) { setNav(false); burger.focus(); } });
    matchMedia('(min-width: 1061px)').addEventListener('change', (m) => { if (m.matches && menuOpen) setNav(false); });
  }

  /* ---------- things that should only run while on screen ---------- */
  const whileVisible = (el, on, off, threshold = 0.2) => {
    if (!('IntersectionObserver' in window)) { on(); return; }
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? on() : off())), { threshold }).observe(el);
  };

  /* marquee: duplicate the strip so the loop has no seam, pause it off screen */
  $$('[data-marquee]').forEach((t) => {
    t.innerHTML += t.innerHTML;
  });

  later(() => {
  /* the search box types real searches */
  /* (each `later` block below is its own idle slice, so no single task grows long) */
  $$('[data-type]').forEach((el) => {
    let list; try { list = JSON.parse(el.dataset.type); } catch { return; }
    if (reduce || list.length < 2) return;
    let i = 0, running = false, timer;
    const wait = (ms) => new Promise((r) => { timer = setTimeout(r, ms); });
    const loop = async () => {
      while (running) {
        await wait(2400); if (!running) break;
        for (let n = el.textContent.length; n >= 0 && running; n--) { el.textContent = el.textContent.slice(0, n); await wait(24); }
        i = (i + 1) % list.length;
        for (let n = 1; n <= list[i].length && running; n++) { el.textContent = list[i].slice(0, n); await wait(52); }
      }
    };
    whileVisible(el, () => { if (!running) { running = true; loop(); } }, () => { running = false; clearTimeout(timer); el.textContent = list[i]; });
  });

  });
  later(() => {
  /* tall screenshots pan inside their frame */
  const pans = $$('[data-pan]');
  const sizePan = (f) => {
    const view = $('.browser__view, .phone__view', f), img = $('img', f);
    if (!view || !img) return;
    const vh = view.clientHeight, ih = img.clientHeight;
    f.style.setProperty('--vh', vh + 'px');
    img.style.transitionDuration = Math.max(4, (ih - vh) / 190) + 's';
  };
  pans.forEach((f) => {
    const img = $('img', f);
    const ready = () => sizePan(f);
    if (img.complete) ready(); else img.addEventListener('load', ready, { once: true });
    if (!reduce) whileVisible(f, () => f.classList.add('is-playing'), () => f.classList.remove('is-playing'), 0.6);
  });
  if (pans.length) addEventListener('resize', () => pans.forEach(sizePan), { passive: true });

  });
  later(() => {
  /* the hero composition leans a little toward the pointer */
  const tilt = $('[data-tilt]');
  if (tilt && fine && !reduce) {
    const t = $('.hero__tilt', tilt), stage = tilt.closest('.stage') || tilt;
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      t.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
      t.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
    });
    stage.addEventListener('pointerleave', () => { t.style.removeProperty('--ry'); t.style.removeProperty('--rx'); });
  }

  });
  later(() => {
  /* Anything that loops forever — floating cards, sound bars, the rings, the marquee — only runs while
     it is on screen. Found by asking the browser what is animating, so new ones are covered automatically. */
  if ('IntersectionObserver' in window && d.getAnimations) {
    const loops = new Set();
    for (const a of d.getAnimations()) { const t = a.effect && a.effect.target; if (t && a.effect.getComputedTiming().iterations === Infinity) loops.add(t); }
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-off', !e.isIntersecting)), { rootMargin: '160px 0px' });
    loops.forEach((t) => io.observe(t));
  }

  });

  /* ---------- process timeline: the line fills as you read down it ---------- */
  $$('[data-timeline]').forEach((tl) => {
    const steps = $$('.tl__s', tl);
    let queued = false;
    const upd = () => {
      queued = false;
      const r = tl.getBoundingClientRect(), mid = innerHeight * 0.58;
      const p = Math.max(0, Math.min(1, (mid - r.top - 24) / Math.max(1, r.height - 48)));
      tl.style.setProperty('--prog', p.toFixed(4));
      steps.forEach((s) => s.classList.toggle('is-on', s.getBoundingClientRect().top + 24 <= mid));
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(upd); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask, { passive: true });
    requestAnimationFrame(upd);
  });

  /* ---------- accordions ---------- */
  $$('[data-accordion]').forEach((acc) => {
    const sync = (b) => { const open = b.getAttribute('aria-expanded') === 'true', p = d.getElementById(b.getAttribute('aria-controls')), it = b.closest('.acc-item'); if (p) p.inert = !open; if (it) it.classList.toggle('is-open', open); };
    $$('.acc-q', acc).forEach(sync);
    acc.addEventListener('click', (e) => {
      const b = e.target.closest('.acc-q');
      if (!b) return;
      const open = b.getAttribute('aria-expanded') === 'true';
      if (acc.dataset.multi === undefined) $$('.acc-q[aria-expanded="true"]', acc).forEach((o) => { if (o !== b) { o.setAttribute('aria-expanded', 'false'); sync(o); } });
      b.setAttribute('aria-expanded', String(!open));
      sync(b);
    });
  });

  /* ---------- FAQ: category chips + search ---------- */
  const faq = $('[data-faq]');
  if (faq) {
    const input = $('[data-faq-search]', faq), chips = $$('[data-faq-cat]', faq), groups = $$('[data-faq-group]', faq), none = $('[data-faq-none]', faq), count = $('[data-faq-count]', faq);
    let cat = 'all';
    const apply = () => {
      const q = (input ? input.value : '').trim().toLowerCase();
      let shown = 0;
      groups.forEach((g) => {
        const catOk = cat === 'all' || g.dataset.faqGroup === cat;
        let any = false;
        $$('.acc-item', g).forEach((it) => { const ok = catOk && (!q || it.dataset.q.includes(q)); it.hidden = !ok; if (ok) { any = true; shown++; } });
        g.hidden = !any;
      });
      if (none) none.hidden = shown > 0;
      if (count) count.textContent = shown === 1 ? '1 answer' : shown + ' answers';
    };
    chips.forEach((c) => c.addEventListener('click', () => { cat = c.dataset.faqCat; chips.forEach((o) => o.setAttribute('aria-pressed', String(o === c))); apply(); }));
    if (input) input.addEventListener('input', apply);
    const reset = $('[data-faq-reset]', faq);
    if (reset) reset.addEventListener('click', () => { if (input) input.value = ''; cat = 'all'; chips.forEach((o) => o.setAttribute('aria-pressed', String(o.dataset.faqCat === 'all'))); apply(); });
    apply();
    if (location.hash) { const t = d.getElementById(location.hash.slice(1)); const b = t && $('.acc-q', t); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }
  }

  /* ---------- before / after ---------- */
  $$('[data-ba]').forEach((ba) => {
    const r = $('input[type="range"]', ba);
    if (!r) return;
    const set = () => ba.style.setProperty('--pos', r.value + '%');
    r.addEventListener('input', () => { ba.classList.add('is-touched'); set(); });
    set();
    if (!reduce) whileVisible(ba, () => { // a first nudge so people see it moves
      if (ba.classList.contains('is-touched') || ba.dataset.nudged) return;
      ba.dataset.nudged = '1';
      const seq = [50, 30, 68, 50]; let k = 0;
      const step = () => { if (ba.classList.contains('is-touched') || k >= seq.length) return; r.value = seq[k++]; ba.classList.add('is-auto'); set(); setTimeout(step, 620); };
      setTimeout(step, 500);
    }, () => {}, 0.55);
  });

  /* ---------- missed-call estimate ---------- */
  $$('[data-calc]').forEach((c) => {
    const g = (id) => $('#' + id, c);
    let cur = '$', shown = null, raf;
    const money = (n) => cur + Math.round(n).toLocaleString('en-US');
    const tween = (to) => {
      const el = g('o-total'), from = shown === null ? to : shown, t0 = performance.now(), dur = reduce ? 0 : 450;
      cancelAnimationFrame(raf);
      const f = (now) => { const p = dur ? Math.min(1, (now - t0) / dur) : 1; const e = 1 - Math.pow(1 - p, 3); shown = from + (to - from) * e; el.textContent = money(shown); if (p < 1) raf = requestAnimationFrame(f); else shown = to; };
      raf = requestAnimationFrame(f);
    };
    const upd = () => {
      const m = +g('c-missed').value, n = +g('c-new').value / 100, b = +g('c-book').value / 100, v = +g('c-value').value;
      g('o-missed').textContent = m;
      g('o-new').textContent = Math.round(n * 100) + '%';
      g('o-book').textContent = Math.round(b * 100) + '%';
      g('o-value').textContent = money(v);
      const patients = m * 4.33 * n * b;
      tween(Math.round((patients * v) / 10) * 10);
      const p = Math.round(patients);
      g('o-patients').textContent = patients < 0.75 ? 'under one new patient' : p === 1 ? '1 new patient' : p + ' new patients';
      $$('.range', c).forEach((r) => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'));
    };
    c.addEventListener('input', upd);
    $$('[data-cur]', c).forEach((bn) => bn.addEventListener('click', () => { cur = bn.dataset.cur; $$('[data-cur]', c).forEach((o) => o.setAttribute('aria-pressed', String(o === bn))); shown = null; upd(); }));
    upd();
  });

  /* ---------- website self-check ---------- */
  $$('[data-check]').forEach((box) => {
    const qs = $$('.check__q', box), score = $('[data-score]', box), verdict = $('[data-verdict]', box), ring = $('.check__ring', box), next = $('[data-next]', box);
    const upd = () => {
      let yes = 0, done = 0;
      qs.forEach((q) => { const on = $('[aria-pressed="true"]', q); if (on) { done++; if (on.dataset.v === '1') yes++; } q.classList.toggle('is-done', !!on); });
      score.textContent = yes;
      if (ring) ring.style.setProperty('--p', (yes / qs.length) * 100 + '%');
      box.classList.toggle('is-complete', done === qs.length);
      if (done < qs.length) verdict.textContent = done === 0 ? 'Answer the eight questions to see where your site stands.' : `${qs.length - done} to go.`;
      else if (yes >= 7) verdict.textContent = 'Strong foundations. Your site is doing its job — the gains are probably in traffic and follow-up, not a rebuild.';
      else if (yes >= 4) verdict.textContent = 'Good bones, but enquiries are leaking. A few targeted fixes would likely pay back quickly.';
      else verdict.textContent = 'Your site is probably costing you patients. The good news: these are all fixable, and we can show you how.';
      if (next) next.hidden = done < qs.length;
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      $$('[data-v]', b.closest('.check__q')).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
      upd();
    });
    upd();
  });

  /* ---------- the live AI receptionist demo ---------- */
  $$('[data-chat]').forEach((box) => {
    const log = $('[data-chat-log]', box), form = $('[data-chat-form]', box), input = $('input', form), send = $('button[type="submit"]', form), chips = $('[data-chat-chips]', box);
    const history = [];
    let busy = false;

    const bubble = (who, text) => {
      const el = d.createElement('div');
      el.className = 'msg msg--' + who;
      el.textContent = text;
      log.append(el);
      log.scrollTop = log.scrollHeight;
      return el;
    };
    const typing = () => {
      const el = d.createElement('div');
      el.className = 'msg msg--them msg--typing';
      el.innerHTML = '<i></i><i></i><i></i>';
      el.setAttribute('aria-label', 'Typing');
      log.append(el);
      log.scrollTop = log.scrollHeight;
      return el;
    };

    bubble('them', 'Good afternoon, Brightsmile Dental — how can I help?');

    const ask = async (text) => {
      if (busy || !text) return;
      busy = true; send.disabled = true; input.value = '';
      bubble('you', text);
      history.push({ role: 'user', content: text });
      const dots = typing();
      // the demo should never look broken, so a failure still gets a human answer
      let reply = 'Sorry — I didn’t catch that. You can always reach the practice on (555) 014-2290.';
      try {
        const res = await fetch('/api/receptionist', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history }) });
        const out = await res.json();
        if (out && out.reply) reply = out.reply;
      } catch { /* keep the fallback line */ }
      dots.remove();
      bubble('them', reply);
      history.push({ role: 'assistant', content: reply });
      busy = false; send.disabled = false;
      if (matchMedia('(hover:hover)').matches) input.focus();
    };

    form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value.trim()); });
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      ask(b.textContent.trim());
      b.remove();
      if (!chips.querySelector('button')) chips.remove();
    });
  });

  /* ---------- the voice receptionist ----------------------------------------
     Speech in, the same /api/receptionist brain, a spoken answer back. It takes
     turns on purpose: the microphone is closed while it is speaking, so it can
     never transcribe its own voice. Tap the waveform to cut it off mid-sentence.
     The bars are driven by the real microphone level, not an animation.        */
  $$('[data-voice]').forEach((box) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const tts = window.speechSynthesis;
    const log = $('[data-voice-log]', box), statusEl = $('[data-voice-status]', box);
    const startBtn = $('[data-voice-start]', box), endBtn = $('[data-voice-end]', box);
    const clock = $('[data-voice-clock]', box), wave = $('[data-voice-wave]', box);
    const partial = $('[data-voice-partial]', box);
    const bars = wave ? $$('i', wave) : [];

    // Firefox has no speech recognition; say so once and leave the chat to do the work.
    if (!SR || !tts || !navigator.mediaDevices) { box.setAttribute('data-voice', 'unsupported'); return; }

    const MAX_CALL = 180; // seconds — a demo, not a phone bill
    const history = [];
    let rec = null, stream = null, ac = null, analyser = null, freq = null, raf = 0, tick = 0;
    let state = 'idle', started = 0, wantMic = false;

    const GREETING = 'Good afternoon, Brightsmile Family Dental. How can I help?';
    const LABEL = { idle: 'Ready', listening: 'Listening…', thinking: 'One moment…', speaking: 'Speaking', ended: 'Call ended' };

    const setState = (s) => { state = s; box.setAttribute('data-state', s); if (statusEl) statusEl.textContent = LABEL[s] || ''; };
    const bubble = (who, text) => {
      const el = d.createElement('div');
      el.className = 'msg msg--' + who;
      el.textContent = text;
      log.append(el);
      log.scrollTop = log.scrollHeight;
    };
    const say = (t) => { if (partial) partial.textContent = t; };

    /* ----- the waveform, from the real microphone ----- */
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!analyser || !freq) return;
      analyser.getByteFrequencyData(freq);
      const step = Math.floor(freq.length / (bars.length || 1)) || 1;
      bars.forEach((b, i) => {
        let sum = 0;
        for (let j = i * step; j < (i + 1) * step; j++) sum += freq[j];
        const lvl = Math.min(1, sum / step / 110);
        b.style.setProperty('--h', (state === 'listening' ? 10 + lvl * 90 : 10) + '%');
      });
    };
    const openMic = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        ac = new (window.AudioContext || window.webkitAudioContext)();
        analyser = ac.createAnalyser();
        analyser.fftSize = 128;
        freq = new Uint8Array(analyser.frequencyBinCount);
        ac.createMediaStreamSource(stream).connect(analyser);
        if (!reduce) draw();
        return true;
      } catch { return false; } // no permission: the call still works, the bars just rest
    };
    const closeMic = () => {
      cancelAnimationFrame(raf); raf = 0; analyser = null; freq = null;
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      if (ac) { ac.close().catch(() => {}); ac = null; }
      bars.forEach((b) => b.style.setProperty('--h', '10%'));
    };

    /* ----- speaking ----- */
    let voice = null;
    const pickVoice = () => {
      const all = tts.getVoices().filter((v) => /^en\b|^en-/i.test(v.lang));
      const liked = ['Google UK English Female', 'Microsoft Sonia', 'Microsoft Aria', 'Samantha', 'Google US English'];
      voice = liked.map((n) => all.find((v) => v.name === n)).find(Boolean) || all[0] || null;
    };
    pickVoice();
    tts.addEventListener('voiceschanged', pickVoice);

    // the browser's own voice: always available, but it sounds like a browser
    const speakLocally = (text) => new Promise((done) => {
      const u = new SpeechSynthesisUtterance(text);
      if (voice) { u.voice = voice; u.lang = voice.lang; }
      u.rate = 1.03; u.pitch = 1;
      u.onend = u.onerror = () => done();
      tts.cancel();
      tts.speak(u);
      // some browsers never fire onend on a long utterance; do not hang the call on it
      setTimeout(done, Math.min(22000, 1400 + text.length * 80));
    });

    // the real voice, generated server-side; falls back the moment anything is off
    let player = null;
    const fetchVoice = (text) => fetch('/api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
      .then((res) => (res.ok && res.status !== 204 ? res.blob() : null))
      .then((blob) => (blob && blob.size ? blob : null))
      .catch(() => null);

    const play = (blob) => new Promise((done) => {
      const src = URL.createObjectURL(blob);
      const a = new Audio(src);
      player = a;
      const finish = (ok) => { URL.revokeObjectURL(src); if (player === a) player = null; done(ok); };
      a.onended = () => finish(true);
      a.onerror = () => finish(false);
      a.play().catch(() => finish(false));
    });

    // Split into sentences and keep one generating while the previous one plays,
    // so the caller hears the answer start instead of waiting for all of it.
    const chunks = (text) => {
      const out = [];
      let cur = '';
      for (const s of text.match(/[^.!?]+[.!?]*\s*/g) || [text]) {
        if (cur && (cur + s).length > 110) { out.push(cur.trim()); cur = s; } else cur += s;
      }
      if (cur.trim()) out.push(cur.trim());
      return out;
    };

    const speak = async (text) => {
      setState('speaking');
      const parts = chunks(text);
      let pending = fetchVoice(parts[0]);
      for (let i = 0; i < parts.length; i++) {
        const now = pending;
        pending = i + 1 < parts.length ? fetchVoice(parts[i + 1]) : null;
        const blob = await now;
        if (!wantMic) return;
        if (!blob || !(await play(blob))) { // anything missing: finish the thought in the browser's voice
          if (wantMic) await speakLocally(parts.slice(i).join(' '));
          return;
        }
        if (!wantMic) return;
      }
    };
    const hush = () => { if (player) { player.pause(); player = null; } tts.cancel(); };

    /* ----- listening ----- */
    const listen = () => {
      if (!wantMic) return;
      setState('listening'); say('');
      try { rec.start(); } catch { /* already running */ }
    };

    const answer = async (text) => {
      say('');
      bubble('you', text);
      history.push({ role: 'user', content: text });
      setState('thinking');
      let reply = 'Sorry, I didn’t catch that. You can reach the practice on five five five, oh one four, two two nine oh.';
      try {
        const res = await fetch('/api/receptionist', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history, mode: 'voice' }) });
        const out = await res.json();
        if (out && out.reply) reply = out.reply;
      } catch { /* keep the spoken fallback */ }
      if (!wantMic) return;
      bubble('them', reply);
      history.push({ role: 'assistant', content: reply });
      await speak(reply);
      if (wantMic) listen();
    };

    let errs = 0;
    const build = () => {
      rec = new SR();
      rec.lang = 'en-GB';
      rec.interimResults = true;
      rec.continuous = false;
      rec.onresult = (e) => {
        let final = '', interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) final += r[0].transcript; else interim += r[0].transcript;
        }
        if (interim) say(interim);
        if (final.trim()) { errs = 0; try { rec.stop(); } catch {} answer(final.trim()); }
      };
      rec.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          bubble('them', 'I can’t hear you — the microphone is blocked in your browser. You can type to me just below instead.');
          end(); return;
        }
        if (e.error === 'no-speech' || e.error === 'aborted') return; // normal pauses
        // anything else is the browser's speech service failing: do not spin on it
        if (++errs >= 3) {
          bubble('them', 'I’m having trouble hearing you — your browser’s speech service isn’t responding. You can type to me just below instead.');
          end();
        }
      };
      // recognition stops itself after a pause; if we are still meant to be listening, start again
      rec.onend = () => { if (wantMic && state === 'listening') setTimeout(listen, 180); };
    };

    const start = async () => {
      if (wantMic) return;
      wantMic = true; started = Date.now();
      box.setAttribute('data-live', '1');
      log.textContent = ''; history.length = 0;
      build();
      await openMic();
      clock.textContent = '0:00';
      tick = setInterval(() => {
        const s = Math.floor((Date.now() - started) / 1000);
        clock.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        if (s >= MAX_CALL) { bubble('them', 'That’s as long as the demo runs. Thanks for trying it.'); end(); }
      }, 1000);
      bubble('them', GREETING);
      history.push({ role: 'assistant', content: GREETING });
      await speak(GREETING);
      if (wantMic) listen();
    };

    const end = () => {
      wantMic = false;
      clearInterval(tick);
      hush();
      if (rec) { try { rec.abort(); } catch {} rec = null; }
      closeMic();
      box.removeAttribute('data-live');
      setState('ended');
      say('');
    };

    startBtn.addEventListener('click', start);
    endBtn.addEventListener('click', end);
    // tap the waveform to interrupt it, the way you would talk over a real receptionist
    if (wave) wave.addEventListener('click', () => { if (state === 'speaking') { hush(); listen(); } });
    addEventListener('pagehide', end);
    // a test seam: lets the checks drive a whole turn without a microphone
    box.addEventListener('verify:said', (e) => { if (wantMic && typeof e.detail === 'string') answer(e.detail); });
    setState('idle');
  });

  /* ---------- tabs ---------- */
  $$('[data-tabs]').forEach((tabs) => {
    const btns = $$('[role="tab"]', tabs), panels = btns.map((b) => d.getElementById(b.getAttribute('aria-controls')));
    const pick = (i, focus) => {
      btns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; if (panels[k]) panels[k].hidden = k !== i; });
      if (focus) btns[i].focus();
    };
    btns.forEach((b, i) => {
      b.addEventListener('click', () => pick(i));
      b.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); pick((i + 1) % btns.length, true); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); pick((i - 1 + btns.length) % btns.length, true); }
      });
    });
  });

  /* ---------- forms: steps, validation, submit ---------- */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  $$('[data-form]').forEach((form) => {
    const steps = $$('[data-step]', form), bar = $('[data-progress]', form), stepLabel = $('[data-step-label]', form), msg = $('.form-msg', form), ok = $('[data-success]', form.parentElement) || $('[data-success]'), started = Date.now();
    let at = 0;
    const fieldOf = (el) => el.closest('.field');
    const check = (el) => {
      const f = fieldOf(el); if (!f) return true;
      const v = (el.value || '').trim();
      let err = '';
      if (el.type === 'checkbox' && el.required && !el.checked) err = el.dataset.msg || 'Please tick this box to continue.';
      else if (el.required && el.type !== 'checkbox' && !v) err = el.dataset.msg || 'This one is needed.';
      else if (v && el.type === 'email' && !EMAIL.test(v)) err = 'That email address doesn’t look right.';
      else if (v && el.minLength > 0 && v.length < el.minLength) err = `A little more detail, please (at least ${el.minLength} characters).`;
      const box = $('.err', f);
      f.classList.toggle('has-error', !!err);
      if (box) box.textContent = err;
      el.setAttribute('aria-invalid', err ? 'true' : 'false');
      return !err;
    };
    const fields = (scope) => $$('input:not([type="hidden"]):not(.hp input), select, textarea', scope).filter((e) => !e.closest('.hp'));
    const validate = (scope) => { let first = null; fields(scope).forEach((el) => { if (!check(el) && !first) first = el; }); if (first) first.focus(); return !first; };
    const show = (i, focus) => {
      at = i;
      steps.forEach((s, k) => { s.hidden = k !== i; });
      if (bar) bar.style.setProperty('--p', ((i + 1) / steps.length) * 100 + '%');
      if (stepLabel) stepLabel.textContent = `Step ${i + 1} of ${steps.length}`;
      if (focus) { const h = $('[data-step-title]', steps[i]) || $('input, select, textarea', steps[i]); if (h) { h.tabIndex = h.tabIndex < 0 ? -1 : h.tabIndex; h.focus({ preventScroll: true }); } const top = form.getBoundingClientRect().top + scrollY - 110; if (scrollY > top) scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' }); }
    };
    if (steps.length) show(0);
    form.addEventListener('click', (e) => {
      if (e.target.closest('[data-next]')) { e.preventDefault(); if (validate(steps[at])) show(Math.min(at + 1, steps.length - 1), true); }
      if (e.target.closest('[data-back]')) { e.preventDefault(); show(Math.max(at - 1, 0), true); }
    });
    form.addEventListener('focusout', (e) => { const el = e.target; if (el.matches && el.matches('input, select, textarea') && fieldOf(el) && (fieldOf(el).classList.contains('has-error') || (el.value || '').trim())) check(el); });
    form.addEventListener('input', (e) => { const f = fieldOf(e.target); if (f && f.classList.contains('has-error')) check(e.target); });
    form.addEventListener('keydown', (e) => { if (e.key === 'Enter' && steps.length && at < steps.length - 1 && e.target.tagName !== 'TEXTAREA' && e.target.type !== 'submit') { e.preventDefault(); if (validate(steps[at])) show(at + 1, true); } });

    // carry ?plan= and ?service= into the form
    const qs = new URLSearchParams(location.search);
    const plan = qs.get('plan'); if (plan) { const el = form.querySelector(`[name="plan"][value="${CSS.escape(plan)}"]`); if (el) el.checked = true; }
    const svc = qs.get('service'); if (svc) { const el = form.querySelector(`[name="services"][value="${CSS.escape(svc)}"]`); if (el) el.checked = true; }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (steps.length) { for (let i = 0; i < steps.length; i++) { if (!validate(steps[i])) { show(i, false); validate(steps[i]); return; } } }
      else if (!validate(form)) return;
      const fd = new FormData(form), data = {};
      for (const [k, v] of fd.entries()) { if (k in data) data[k] = [].concat(data[k], v); else data[k] = v; }
      if (data.services !== undefined) data.services = [].concat(data.services);
      data.type = form.dataset.form;
      data.page = location.pathname;
      data.referrer = d.referrer || '';
      data.elapsed = Date.now() - started;
      const utm = {}; qs.forEach((v, k) => { if (k.startsWith('utm_')) utm[k] = v.slice(0, 80); }); if (Object.keys(utm).length) data.utm = utm;
      const btn = $('[type="submit"]', form);
      btn.classList.add('is-busy'); btn.disabled = true; if (msg) msg.classList.remove('is-on');
      try {
        const res = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.error || 'Something went wrong on our side.');
        if (ok) {
          const ref = $('[data-ref]', ok), em = $('[data-email]', ok);
          if (ref) ref.textContent = out.ref;
          if (em) em.textContent = data.email;
          form.hidden = true; ok.hidden = false;
          const h = $('h2, h3', ok); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
          const top = ok.getBoundingClientRect().top + scrollY - 120; scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
        }
      } catch (err) {
        if (msg) { msg.textContent = (err && err.message ? err.message : 'That didn’t send.') + ' Please try again in a moment — or message us on Instagram and we’ll pick it up there.'; msg.classList.add('is-on'); msg.focus && msg.focus(); }
      } finally {
        btn.classList.remove('is-busy'); btn.disabled = false;
      }
    });
  });
})();
