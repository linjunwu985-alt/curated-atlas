(function () {
  'use strict';
  const SITES = Array.isArray(window.CURATED_SITES) ? window.CURATED_SITES : [];
  const CATS = [
    ['all', '全部'],
    ['design', '设计研究'],
    ['business', '副业与经营'],
    ['tool', '工具与图鉴'],
    ['replica', '复刻与互动'],
    ['knowledge', '知识科普'],
    ['portfolio', '作品集']
  ];
  const IS_LOCAL = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  const LOCAL_PATHS = {
    'form-design-index': '/form-design-index/docs/',
    'game-interaction-portfolio': 'http://127.0.0.1:8766/game-interaction-portfolio/',
    'ludos': '/ludos/docs/',
    'her-archive-gallery': 'http://127.0.0.1:8765/_preview-her-archive/'
  };
  const siteUrl = (s) => IS_LOCAL ? (LOCAL_PATHS[s.slug] || '/' + s.slug + '/') : s.url;
  const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const deck = $('#deck');
  const catNav = $('#catNav');
  const rail = $('#rail');
  const navCount = $('#navCount');
  const scrollHint = $('#scrollHint');
  const indexOv = $('#indexOv');
  const indexGrid = $('#indexGrid');
  const indexCount = $('#indexCount');
  const indexSearch = $('#indexSearch');

  let activeCat = 'all';
  let visible = [];
  let activeSlug = null;

  function coverHTML() {
    return `<section class="slide cover" id="cover" data-kind="cover" aria-label="封面">
      <div class="slide-inner">
        <p class="eyebrow"><i class="dot-live"></i>CURATED ATLAS · ${SITES.length} 个精品网站</p>
        <h1>用一屏，<br><span class="grad">认识一个好网站。</span></h1>
        <p class="lead">聚合 ${SITES.length} 个精品网站的真实首页截图。<br>一屏一张图，只保留最值得看的那一眼。</p>
        <div class="cover-actions">
          <button class="btn btn-main" id="startBtn" type="button">开始浏览 <span aria-hidden="true">↓</span></button>
          <button class="btn btn-ghost" id="indexBtn2" type="button">打开索引 <span aria-hidden="true">↗</span></button>
        </div>
        <p class="cover-foot"><span>${SITES.length} 个网站</span><span>·</span><span>${CATS.length - 1} 大分类</span><span>·</span><span>截图采集于 2026.12</span></p>
      </div>
    </section>`;
  }

  function slideHTML(s, i, total) {
    const url = siteUrl(s);
    return `<section class="slide site-slide" id="s-${esc(s.slug)}" data-kind="site" data-slug="${esc(s.slug)}" data-cat="${esc(s.cat)}" data-accent="${esc(s.accent)}" style="--accent:${esc(s.accent)}" aria-label="${esc(s.title)}">
      <div class="slide-inner">
        <div class="meta-row">
          <span class="cat-pill"><i style="background:${esc(s.accent)};color:${esc(s.accent)}"></i>${esc(s.catLabel)}</span>
          <span class="no">${String(i + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span>
        </div>
        <a class="visual" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="打开 ${esc(s.title)}">
          <img src="${esc(s.image)}" alt="${esc(s.title)} 首页截图" width="960" height="600" decoding="async" loading="${i < 2 ? 'eager' : 'lazy'}">
        </a>
        <h2 class="slide-title"><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a></h2>
        <p class="slide-desc">${esc(s.desc)}</p>
        <div class="slide-actions">
          <a class="btn btn-main" href="${esc(url)}" target="_blank" rel="noopener noreferrer">访问网站 <span aria-hidden="true">↗</span></a>
          <span class="slide-note">${esc(s.en || s.catLabel)}</span>
        </div>
      </div>
    </section>`;
  }

  function renderCats() {
    catNav.innerHTML = CATS.map(([id, label]) => {
      const active = id === activeCat ? ' is-active' : '';
      return `<button class="cat-btn${active}" type="button" data-cat="${id}">${label}</button>`;
    }).join('');
  }

  function renderRail() {
    rail.innerHTML = visible.map((s, i) => `<button type="button" data-slug="${esc(s.slug)}" aria-label="跳到第 ${i + 1} 个：${esc(s.title)}" title="${esc(s.title)}"></button>`).join('');
    rail.classList.toggle('rail-hide', visible.length < 2);
  }

  function setActive(slug) {
    activeSlug = slug;
    const site = visible.find((s) => s.slug === slug);
    if (site) {
      document.documentElement.style.setProperty('--active-accent', site.accent);
      document.body.dataset.view = 'site';
      const idx = visible.indexOf(site);
      navCount.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(visible.length).padStart(2, '0');
    } else {
      document.documentElement.style.setProperty('--active-accent', '#6c8bff');
      document.body.dataset.view = 'cover';
      navCount.textContent = '—';
    }
    $$('.rail button', rail).forEach((b) => b.classList.toggle('is-active', b.dataset.slug === slug));
    scrollHint.classList.toggle('is-hidden', !!slug || window.scrollY > 40);
  }

  function applyFilter(cat, opts) {
    activeCat = cat;
    visible = cat === 'all' ? SITES.slice() : SITES.filter((s) => s.cat === cat);
    renderCats();
    deck.innerHTML = coverHTML() + visible.map((s, i) => slideHTML(s, i, visible.length)).join('');
    renderRail();
    // re-bind cover buttons
    const start = $('#startBtn');
    if (start) start.addEventListener('click', () => scrollToSlide(1));
    const idx2 = $('#indexBtn2');
    if (idx2) idx2.addEventListener('click', openIndex);
    setActive(null);
    // observe slides
    observeSlides();
    if (opts && opts.scrollToFirst && visible.length) {
      requestAnimationFrame(() => scrollToSlide(1, false));
    } else {
      window.scrollTo(0, 0);
    }
  }

  function slideEls() { return $$('.slide', deck); }
  function scrollToSlide(i, smooth) {
    const slides = slideEls();
    const target = slides[Math.max(0, Math.min(slides.length - 1, i))];
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY;
    setActive(target.dataset.kind === 'site' ? target.dataset.slug : null);
    window.scrollTo({ top, behavior: 'auto' });
  }
  function currentIndex() {
    const slides = slideEls();
    const mid = window.innerHeight * 0.5;
    let best = 0, bestDist = Infinity;
    slides.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      const dist = Math.abs((r.top + r.height / 2) - mid);
      if (dist < bestDist) { bestDist = dist; best = i; }
    });
    return best;
  }

  let io = null;
  function observeSlides() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) return;
    io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && en.intersectionRatio >= 0.55) {
          const slug = en.target.dataset.slug || null;
          if (slug !== activeSlug || !slug) setActive(slug);
        }
      });
    }, { threshold: [0.55, 0.7], rootMargin: '-8% 0px -8% 0px' });
    slideEls().forEach((el) => io.observe(el));
  }

  // cat nav
  catNav.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.cat-btn');
    if (!btn) return;
    const same = btn.dataset.cat === activeCat;
    applyFilter(btn.dataset.cat, { scrollToFirst: btn.dataset.cat !== 'all' || !same });
  });

  // rail
  rail.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    const i = visible.findIndex((s) => s.slug === b.dataset.slug);
    if (i >= 0) scrollToSlide(i + 1); // +1 for cover slide
  });

  $('#brandHome').addEventListener('click', (ev) => {
    ev.preventDefault();
    window.scrollTo(0, 0);
  });

  // keyboard navigation
  document.addEventListener('keydown', (ev) => {
    if (indexOv.open) return;
    const t = ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    const k = ev.key;
    if (['ArrowDown', 'PageDown', 'ArrowRight'].includes(k)) {
      ev.preventDefault();
      scrollToSlide(currentIndex() + 1);
    } else if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(k)) {
      ev.preventDefault();
      scrollToSlide(currentIndex() - 1);
    } else if (k === 'Home') {
      ev.preventDefault(); window.scrollTo(0, 0);
    } else if (k === 'End') {
      ev.preventDefault(); scrollToSlide(slideEls().length - 1);
    } else if (k === 'i' || k === 'I') {
      openIndex();
    }
  });

  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) scrollHint.classList.add('is-hidden');
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      const el = slideEls()[currentIndex()];
      const slug = el && el.dataset.kind === 'site' ? el.dataset.slug : null;
      if (slug !== activeSlug) setActive(slug);
    });
  }, { passive: true });

  // ---------- index overlay ----------
  let indexQuery = '';
  function openIndex() {
    indexQuery = '';
    indexSearch.value = '';
    renderIndex();
    if (typeof indexOv.showModal === 'function') indexOv.showModal();
    else indexOv.setAttribute('open', '');
    setTimeout(() => indexSearch.focus(), 60);
  }
  function closeIndex() {
    if (typeof indexOv.close === 'function') indexOv.close();
    else indexOv.removeAttribute('open');
  }
  function renderIndex() {
    const q = indexQuery.trim().toLowerCase();
    const list = SITES.filter((s) => !q || [s.title, s.en, s.desc, s.catLabel].join(' ').toLowerCase().includes(q));
    indexCount.textContent = list.length + ' / ' + SITES.length + ' 个网站';
    if (!list.length) {
      indexGrid.innerHTML = '<div class="idx-empty">没有找到匹配的网站，换个关键词试试。</div>';
      return;
    }
    indexGrid.innerHTML = list.map((s) => `<button class="idx-card" type="button" data-slug="${esc(s.slug)}">
      <span class="idx-thumb"><img src="${esc(s.image)}" alt="${esc(s.title)} 首页截图" loading="lazy" decoding="async"></span>
      <span class="idx-meta"><i style="background:${esc(s.accent)}"></i>${esc(s.catLabel)}</span>
      <strong>${esc(s.title)}</strong>
    </button>`).join('');
  }
  indexGrid.addEventListener('click', (ev) => {
    const card = ev.target.closest('.idx-card');
    if (!card) return;
    const slug = card.dataset.slug;
    const s = SITES.find((x) => x.slug === slug);
    if (!s) return;
    closeIndex();
    const jump = () => {
      const idx = visible.findIndex((x) => x.slug === slug);
      if (idx >= 0) scrollToSlide(idx + 1);
    };
    if (activeCat !== 'all' && s.cat !== activeCat) {
      activeCat = s.cat;
      visible = SITES.filter((x) => x.cat === activeCat);
      renderCats();
      deck.innerHTML = coverHTML() + visible.map((x, i) => slideHTML(x, i, visible.length)).join('');
      renderRail();
      const start = $('#startBtn');
      if (start) start.addEventListener('click', () => scrollToSlide(1));
      const idx2 = $('#indexBtn2');
      if (idx2) idx2.addEventListener('click', openIndex);
      observeSlides();
      window.scrollTo(0, 0);
      requestAnimationFrame(jump);
    } else {
      window.scrollTo(0, 0);
      requestAnimationFrame(jump);
    }
  });
  indexSearch.addEventListener('input', () => { indexQuery = indexSearch.value; renderIndex(); });
  $('#indexBtn').addEventListener('click', openIndex);
  $('#indexClose').addEventListener('click', closeIndex);
  indexOv.addEventListener('click', (ev) => { if (ev.target === indexOv) closeIndex(); });

  // ---------- starfield canvas ----------
  (function initStars() {
    const canvas = $('#stars');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let stars = [];
    function resize() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.max(36, Math.round((w * h) / 24000));
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h * 0.82,
        r: Math.random() * 1.15 + .35,
        a: Math.random() * .55 + .18,
        p: Math.random() * Math.PI * 2,
        s: Math.random() * .9 + .25
      }));
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (const st of stars) {
        const tw = reduce ? 1 : (0.65 + 0.35 * Math.sin(t / 1400 * st.s + st.p));
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(196,219,255,' + (st.a * tw).toFixed(3) + ')';
        ctx.fill();
      }
      if (!reduce) requestAnimationFrame(draw);
    }
    function start() { resize(); draw(0); }
    start();
    let tm = null;
    window.addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(start, 160); });
  })();

  // initial render
  applyFilter('all');
})();
