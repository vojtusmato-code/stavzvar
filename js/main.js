(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // výška okna sa na mobile zamkne: schovanie lišty prehliadača nesmie zmeniť výšku sekcií,
  // inak stránka poskočí. Prepočíta sa len pri zmene šírky (otočenie) alebo na počítači.
  const root = document.documentElement;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let lockW = 0, lockH = 0;
  const lockVh = () => {
    if (innerWidth === lockW && !mouse.matches) return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;top:0;visibility:hidden;height:100vh;height:100svh';
    document.body.append(probe);
    lockW = innerWidth;
    lockH = probe.offsetHeight || innerHeight;
    probe.remove();
    root.style.setProperty('--vh', lockH / 100 + 'px');
  };
  lockVh();
  addEventListener('resize', lockVh);

  // menu
  const burger = $('#burger'), nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Zavrieť menu' : 'Otvoriť menu');
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); burger.focus(); } });

  $('#yr').textContent = new Date().getFullYear();

  // rohové razítko: aktuálny list + zvýraznenie v menu
  const stamp = $('.stamp'), stampList = $('#stampList'), hero = $('.hero');
  const sections = $$('main [data-list]');
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => stamp.classList.toggle('on', !e.isIntersecting), { threshold: 0.35 }).observe(hero);
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const name = e.target.dataset.list;
        stampList.textContent = name;
        $$('a', nav).forEach(a => a.classList.toggle('cur', a.getAttribute('href') === '#' + e.target.id));
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    sections.forEach(s => io.observe(s));
  } else stamp.classList.add('on');

  // odhalenie + kóty sa natiahnu
  const rev = $$('.reveal, .kota');
  if ('IntersectionObserver' in window && !still) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rev.forEach(el => io.observe(el));
  } else rev.forEach(el => el.classList.add('in'));

  // scroll: parallax úvodu + rastúci dom
  const frame = $('.hero__frame');
  const build = $('#postup'), shots = $$('.build__stage img'), steps = $$('#buildList li');
  const bar = $('#buildBar'), cap = $('#buildCap');
  const N = shots.length;
  let active = -1, ticking = false;

  const onScroll = () => {
    ticking = false;
    const vh = innerHeight;
    // úvod: strecha v popredí ide rýchlejšie ako dom v pozadí
    const fr = frame.getBoundingClientRect();
    if (fr.bottom > 0 && !still) {
      const t = clamp(-fr.top / Math.max(fr.height, 1), 0, 1);
      frame.style.setProperty('--bgy', (t * 40).toFixed(1) + 'px');
      frame.style.setProperty('--fgy', (t * -110).toFixed(1) + 'px');
    }
    // postup stavby
    const r = build.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const p = clamp(-r.top / Math.max(r.height - lockH, 1));
    const s = p * N;
    shots.forEach((img, i) => {
      if (!i) return;
      // pri obmedzenom pohybe sa fotka len vymení, nerastie
      const k = still ? +(s >= i - 0.25) : clamp((s - i + 0.25) / 0.5);
      img.style.setProperty('--r', (1 - k).toFixed(4));
    });
    bar.style.setProperty('--bp', p.toFixed(4));
    const a = Math.min(N - 1, Math.floor(s + 0.25));
    if (a !== active) {
      active = a;
      steps.forEach((li, i) => { li.classList.toggle('on', i === a); li.classList.toggle('done', i < a); });
      cap.textContent = steps[a].querySelector('b').textContent;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
  // fotky postupu načítať vopred, nech pri scrolle neskáču
  if ('IntersectionObserver' in window) {
    const pre = new IntersectionObserver(([e]) => { if (e.isIntersecting) { shots.forEach(i => i.loading = 'eager'); pre.disconnect(); } }, { rootMargin: '150% 0px' });
    pre.observe(build);
  }

  // služby: náhľad fotky pri kurzore (len myš)
  const peek = $('#svcPeek');
  if (peek && matchMedia('(hover: hover) and (pointer: fine)').matches && !still) {
    peek.hidden = false;
    let px = 0, py = 0, raf = 0;
    const place = () => { raf = 0; peek.style.transform = `translate3d(${px + 24}px, ${py - 98}px, 0) rotate(-2deg)`; };
    $$('.svc__list li').forEach(li => {
      li.addEventListener('mouseenter', () => { peek.src = li.dataset.img; peek.classList.add('on'); });
      li.addEventListener('mouseleave', () => peek.classList.remove('on'));
      li.addEventListener('mousemove', e => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(place); });
    });
  }

  // galéria: šípky
  const rail = $('#rail');
  const step = () => Math.max(260, rail.clientWidth * 0.7);
  $('#railPrev').addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: still ? 'auto' : 'smooth' }));
  $('#railNext').addEventListener('click', () => rail.scrollBy({ left: step(), behavior: still ? 'auto' : 'smooth' }));

  // razítko sa skryje pri kontakte, kde je všetko na očiach
  const kon = $('#kontakt');
  if (kon && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => stamp.classList.toggle('away', e.isIntersecting), { rootMargin: '0px 0px -30% 0px' }).observe(kon);

  // pred / po: ťahanie čiary
  const ba = $('#ba');
  if (ba) {
    const rng = $('.ba__range', ba);
    const set = (x) => { x = Math.max(0, Math.min(100, x)); ba.style.setProperty('--x', x + '%'); rng.value = Math.round(x); };
    const fromEv = (e) => { const r = ba.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
    let drag = false;
    ba.addEventListener('pointerdown', (e) => { drag = true; ba.classList.remove('anim'); fromEv(e); });
    ba.addEventListener('pointermove', (e) => { if (drag) fromEv(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => ba.addEventListener(t, () => { drag = false; }));
    rng.addEventListener('input', () => { ba.classList.remove('anim'); set(+rng.value); });
    if (!still && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        io.disconnect();
        ba.classList.add('anim');
        setTimeout(() => set(22), 250);
        setTimeout(() => set(78), 1250);
        setTimeout(() => { set(50); setTimeout(() => ba.classList.remove('anim'), 950); }, 2250);
      }, { threshold: 0.6 });
      io.observe(ba);
    }
  }

  // plánovač: výkres + správa (nič sa neukladá)
  const f = $('#ponuka');
  if (f) {
    const svg = $('#planSvg'), msgEl = $('#planMsg'), err = $('#offerErr');
    const chips = $$('input[name="e"]', f);
    const radio = n => { const r = $(`input[name="${n}"]:checked`, f); return r ? r.value : ''; };
    const txt = n => f.elements[n].value.trim();
    const put = (id, v, empty) => { const d = $(id); d.textContent = v || empty; d.classList.toggle('empty', !v); };
    // tri rozsahy: holostavba, holodom, dom na kľúč (rovnaké ako v tabuľke pri službách)
    const presets = $$('[data-set]', f).map(b => ({ b, name: b.dataset.t, set: b.dataset.set.split(' ') }));
    const picked = () => {
      const on = chips.filter(c => c.checked).map(c => c.value);
      return presets.find(p => p.set.length === on.length && p.set.every(v => on.includes(v)));
    };
    const usePreset = (key) => {
      const p = presets.find(x => x.b.dataset.key === key);
      if (p) { chips.forEach(c => { c.checked = p.set.includes(c.value); }); sync(); }
    };
    const message = () => {
      const sel = chips.filter(c => c.checked).map(c => c.dataset.t);
      if (!sel.length) return '';
      const p = picked();
      const parts = ['Dobrý deň, mám záujem o ' + (p ? p.name : 'tieto práce: ' + sel.join(', ')) + '.'];
      if (txt('obec')) parts.push('Miesto stavby: ' + txt('obec') + '.');
      if (radio('projekt')) parts.push('Projekt: ' + radio('projekt') + '.');
      if (radio('kedy')) parts.push('Termín: ' + radio('kedy') + '.');
      if (txt('meno')) parts.push(txt('meno'));
      return parts.join(' ');
    };
    const sync = () => {
      chips.forEach(c => $('.g-' + c.value, svg).classList.toggle('on', c.checked));
      const sel = chips.filter(c => c.checked).map(c => c.dataset.t);
      const p = picked();
      presets.forEach(x => x.b.setAttribute('aria-pressed', String(x === p)));
      put('#tbRozsah', p ? p.b.textContent : sel.join(', '), 'zatiaľ nič nie je vybraté');
      put('#tbMeno', txt('meno'), 'nevyplnené');
      put('#tbObec', txt('obec'), 'nevyplnené');
      put('#tbProjekt', radio('projekt'), 'nevyplnené');
      put('#tbKedy', radio('kedy'), 'nevyplnené');
      const m = message();
      msgEl.textContent = m || 'Tu sa poskladá vaša správa.';
      if (m) err.hidden = true;
    };
    f.addEventListener('input', sync);
    f.addEventListener('change', sync);
    presets.forEach(p => p.b.addEventListener('click', () => {
      if (picked() === p) { chips.forEach(c => { c.checked = false; }); sync(); } else usePreset(p.b.dataset.key);
    }));
    // odkazy z tabuľky rozsahov predvyplnia plánovač
    $$('[data-pick]').forEach(a => a.addEventListener('click', () => usePreset(a.dataset.pick)));
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const m = message();
      if (!m) { err.hidden = false; return; }
      location.href = 'sms:+421949761341?&body=' + encodeURIComponent(m);
    });
    $('#planWa').addEventListener('click', () => {
      const m = message();
      if (!m) { err.hidden = false; return; }
      window.open('https://wa.me/421949761341?text=' + encodeURIComponent(m), '_blank', 'noopener');
    });
    // na počítači SMS často nejde, preto aj e-mail
    $('#planMail').addEventListener('click', () => {
      const m = message();
      if (!m) { err.hidden = false; return; }
      location.href = 'mailto:stavzvarsro@gmail.com?subject=' + encodeURIComponent('Dopyt zo stránky') + '&body=' + encodeURIComponent(m);
    });
    $('#planCopy').addEventListener('click', async () => {
      const m = message();
      if (!m) { err.hidden = false; return; }
      try { await navigator.clipboard.writeText(m); msgEl.textContent = m + '\n\nSkopírované. Vložte do SMS, WhatsAppu alebo e-mailu.'; }
      catch { msgEl.textContent = m + '\n\nOznačte text a skopírujte ho ručne.'; }
    });
    sync();
  }

  // lightbox
  const lb = $('#lb'), lbImg = $('img', lb);
  const lbName = $('.lb__cap b', lb), lbCount = $('.lb__cap span', lb), navs = $$('.lb__nav', lb);
  // šípky listujú len fotky toho istého domu (alebo len galériu, len projekt)
  const nameOf = (g) => {
    if (g.matches('.dom')) return $('.dom__no', g).textContent;
    if (g.matches('.proj27')) return 'Projekt 2027';
    if (g.matches('.rail')) return 'Zo stavieb';
    return 'Pohľad z dronu';
  };
  let items = [], idx = 0, last = null;
  const show = (i) => {
    idx = (i + items.length) % items.length;
    lbImg.src = items[idx].dataset.lb;
    lbImg.alt = $('img', items[idx]).alt;
    lbCount.textContent = items.length > 1 ? `${idx + 1} / ${items.length}` : '';
  };
  const close = () => { lb.hidden = true; document.body.style.overflow = ''; last && last.focus(); };
  $$('[data-lb]').forEach(b => b.addEventListener('click', () => {
    const g = b.closest('.dom, .mapa, .proj27, .rail');
    last = b;
    items = $$('[data-lb]', g);
    lbName.textContent = nameOf(g);
    navs.forEach(n => { n.hidden = items.length < 2; });
    show(items.indexOf(b)); lb.hidden = false; document.body.style.overflow = 'hidden';
    $('.lb__x', lb).focus();
  }));
  $('.lb__x', lb).addEventListener('click', close);
  $('.lb__prev', lb).addEventListener('click', () => show(idx - 1));
  $('.lb__next', lb).addEventListener('click', () => show(idx + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  let x0 = null;
  lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();
