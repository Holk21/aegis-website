/* AEGIS EPIC LAYER — progress bar, starfield, terminal, count-up, glow cards, magnetic buttons */
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r=document) => r.querySelector(s);

  // Scroll progress + back to top
  const bar = Object.assign(document.createElement('div'), {className:'epic-progress'});
  const top = Object.assign(document.createElement('button'), {className:'epic-top', title:'Back to top', innerHTML:'<i class="fa-solid fa-arrow-up"></i>'});
  top.onclick = () => scrollTo({top:0, behavior:'smooth'});
  document.body.append(bar, top);
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    top.classList.toggle('show', scrollY > 700);
  };
  addEventListener('scroll', onScroll, {passive:true}); onScroll();

  // Starfield with connecting lines in the hero
  const hero = $('#home');
  const cv = $('.epic-stars');
  if (hero && cv && !reduce) {
    const ctx = cv.getContext('2d'); let w, h, pts = [], mouse = {x:-999, y:-999}, raf;
    const size = () => { w = cv.width = hero.clientWidth; h = cv.height = hero.clientHeight;
      pts = Array.from({length: Math.min(70, Math.floor(w / 22))}, () => ({x:Math.random()*w, y:Math.random()*h, vx:(Math.random()-.5)*.3, vy:(Math.random()-.5)*.3})); };
    size(); addEventListener('resize', size);
    hero.addEventListener('mousemove', e => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    const draw = () => {
      ctx.clearRect(0,0,w,h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x<0||p.x>w) p.vx*=-1; if (p.y<0||p.y>h) p.vy*=-1;
        ctx.fillStyle = 'rgba(180,220,255,.7)'; ctx.beginPath(); ctx.arc(p.x,p.y,1.3,0,7); ctx.fill();
      }
      for (let i=0;i<pts.length;i++) for (let j=i+1;j<pts.length;j++) {
        const d = Math.hypot(pts[i].x-pts[j].x, pts[i].y-pts[j].y);
        if (d < 110) { ctx.strokeStyle = `rgba(56,189,248,${.16*(1-d/110)})`; ctx.beginPath(); ctx.moveTo(pts[i].x,pts[i].y); ctx.lineTo(pts[j].x,pts[j].y); ctx.stroke(); }
      }
      for (const p of pts) { const d = Math.hypot(p.x-mouse.x, p.y-mouse.y);
        if (d < 150) { ctx.strokeStyle = `rgba(167,139,250,${.4*(1-d/150)})`; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(mouse.x,mouse.y); ctx.stroke(); } }
      raf = requestAnimationFrame(draw);
    };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) draw(); }).observe(hero);
  }

  // Typing terminal
  const term = $('#epicTerm');
  if (term) {
    const lines = [
      ['<span class="dim">$</span> ensure aegis_script', 0],
      ['<span class="acc">[aegis]</span> framework detected: <span class="ok">QBCore</span>', 450],
      ['<span class="acc">[aegis]</span> config loaded · translations ready', 450],
      ['<span class="acc">[aegis]</span> resmon idle: <span class="ok">0.00 ms</span>', 450],
      ['<span class="ok">✔ Started resource aegis_script</span>', 600],
    ];
    let started = false;
    const run = async () => {
      if (started) return; started = true;
      const out = $('.epic-term-body', term);
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      while (true) {
        out.innerHTML = '';
        for (const [html, wait] of lines) {
          await sleep(reduce ? 0 : wait);
          out.innerHTML += html + '\n';
        }
        out.innerHTML += '<span class="epic-caret"></span>';
        if (reduce) return;
        await sleep(4500);
      }
    };
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { run(); io.disconnect(); } }).observe(term);
  }

  // Count-up stats
  document.querySelectorAll('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const set = v => el.textContent = pre + v.toFixed(dec) + suf;
    if (reduce) return set(to);
    set(0);
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), dur = 1600;
      const tick = t => { const p = Math.min(1, (t - t0) / dur); set(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, {threshold:.6}).observe(el);
  });

  // Spotlight glow follows the mouse on cards (delegated, works for dynamic product cards)
  if (fine) {
    document.addEventListener('mousemove', e => {
      const c = e.target.closest && e.target.closest('.product-card,.why-card,.step,.partner-card');
      if (!c) return; const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, {passive:true});
    // Magnetic buttons
    document.addEventListener('mousemove', e => {
      document.querySelectorAll('.btn-lg:hover').forEach(b => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX-r.left-r.width/2)*.12}px,${(e.clientY-r.top-r.height/2)*.2}px)`;
      });
    }, {passive:true});
    document.addEventListener('mouseout', e => { const b = e.target.closest && e.target.closest('.btn-lg'); if (b) b.style.transform = ''; });
  }

  // Staggered reveal delays for grouped items
  document.querySelectorAll('.why-grid,.steps,.partners-grid,.products-grid').forEach(g =>
    [...g.children].forEach((c, i) => c.style.setProperty('--d', (i % 6) * 0.08 + 's')));
})();

/* ===== INTRO skip + BESTSELLERS ===== */
(function(){
  // ---- Intro: show once per browser session; click Skip to dismiss ----
  const intro = document.getElementById('epicIntro');
  if (intro) {
    let seen = false; try { seen = sessionStorage.getItem('aegisIntro') === '1'; sessionStorage.setItem('aegisIntro', '1'); } catch (e) {}
    if (seen) intro.classList.add('skip');
    const kill = () => intro.classList.add('skip');
    intro.querySelector('.epic-intro-skip')?.addEventListener('click', kill);
    setTimeout(kill, 4800); // failsafe (synced with ultra-epic intro)
  }

  // ---- Bestsellers ----
  // Pick your bestsellers: put Tebex package IDs here, in order (e.g. [1234567, 2345678]).
  // Leave empty to auto-pick: featured package first, then most-rated, then discounted.
  const BESTSELLER_IDS = [];
  const MAX = 6;

  const sec = document.getElementById('bestsellers');
  const track = document.getElementById('bsTrack');
  if (!sec || !track) return;
  const dots = document.getElementById('bsDots');

  const pick = () => {
    const all = (typeof allPackages !== 'undefined' && allPackages) || [];
    if (!all.length) return [];
    if (BESTSELLER_IDS.length) return BESTSELLER_IDS.map(id => all.find(p => Number(p.id) === Number(id))).filter(Boolean);
    const feat = Number((typeof siteSettings !== 'undefined' && siteSettings.featuredPackageId) || 0);
    const score = p => (Number(p.id) === feat ? 1e6 : 0)
      + ((typeof getPackageRating === 'function' ? getPackageRating(p.id).count : 0) || 0) * 100
      + (p.discount > 0 && p.total_price > 0 ? 10 : 0);
    return [...all].filter(p => p.total_price > 0).sort((a, b) => score(b) - score(a)).slice(0, MAX);
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  let sig = '';
  const render = () => {
    const list = pick();
    const key = list.map(p => p.id).join(',');
    if (!list.length || key === sig) return;
    sig = key;
    track.innerHTML = list.map((p, i) => {
      const img = p.image || (p.media && p.media[0] && p.media[0].url);
      const sale = p.discount > 0 && p.total_price > 0;
      const desc = esc((p.description || '').replace(/<[^>]*>/g, '').slice(0, 95)) || 'Premium FiveM resource';
      return `<article class="bs-card" data-id="${p.id}">
        <div class="bs-img"><span class="bs-rank">${String(i + 1).padStart(2, '0')}</span><span class="bs-flame">🔥 BESTSELLER</span>
          ${img ? `<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">` : '<div class="bs-ph"><i class="fa-solid fa-code"></i></div>'}</div>
        <div class="bs-body"><div class="bs-cat">${esc((p.category && p.category.name) || 'Script')}</div><h3>${esc(p.name)}</h3><p>${desc}</p>
          <div class="bs-foot"><span class="bs-price">${sale ? `<s>${formatPrice(p.total_price + p.discount)}</s>` : ''}${formatPrice(p.total_price)}</span>
          <button class="btn btn-primary btn-buy" data-add="${p.id}"><i class="fa-solid fa-cart-plus"></i> Add</button></div></div></article>`;
    }).join('');
    dots.innerHTML = list.map((_, i) => `<i data-i="${i}"></i>`).join('');
    sec.hidden = false; sync();
  };

  const step = () => (track.querySelector('.bs-card')?.offsetWidth || 340) + 22;
  const sync = () => { const i = Math.round(track.scrollLeft / step()); dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('on', n === i)); };
  track.addEventListener('scroll', sync, {passive:true});
  document.getElementById('bsPrev').onclick = () => track.scrollBy({left: -step(), behavior:'smooth'});
  document.getElementById('bsNext').onclick = () => track.scrollBy({left: step(), behavior:'smooth'});
  dots.addEventListener('click', e => { const i = e.target.dataset.i; if (i != null) track.scrollTo({left: i * step(), behavior:'smooth'}); });

  // drag to scroll, click to open (ignores drags)
  let down = false, sx = 0, sl = 0, moved = 0;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.target.closest('button')) return; down = true; sx = e.clientX; sl = track.scrollLeft; moved = 0; });
  addEventListener('pointermove', e => { if (!down) return; moved = Math.abs(e.clientX - sx); if (moved > 5) track.classList.add('drag'); track.scrollLeft = sl - (e.clientX - sx); });
  addEventListener('pointerup', () => { down = false; setTimeout(() => track.classList.remove('drag'), 0); });
  track.addEventListener('click', e => {
    if (moved > 5) return;
    const add = e.target.closest('[data-add]');
    if (add) { addToCart(Number(add.dataset.add)); return; }
    const card = e.target.closest('.bs-card'); if (card) openProductDetail(Number(card.dataset.id));
  });
  track.addEventListener('mousemove', e => { const c = e.target.closest('.bs-card'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', e.clientX - r.left + 'px'); c.style.setProperty('--my', e.clientY - r.top + 'px'); });

  // autoplay (pauses on hover/touch, off for reduced motion)
  let hover = false;
  sec.addEventListener('mouseenter', () => hover = true); sec.addEventListener('mouseleave', () => hover = false);
  sec.addEventListener('touchstart', () => hover = true, {passive:true});
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
    if (hover || sec.hidden) return;
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    track.scrollTo({left: end ? 0 : track.scrollLeft + step(), behavior:'smooth'});
  }, 4500);

  // wait for store packages to load, then render
  let tries = 0; const t = setInterval(() => { render(); if (sig || ++tries > 60) clearInterval(t); }, 500);
})();

/* ===== ROUND 3: WOW (cursor glow, parallax, scramble, confetti, Ctrl+K palette) ===== */
(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r=document) => r.querySelector(s);

  // Hero entrance waits for the loading intro
  const intro = $('#epicIntro');
  const introOn = intro && !intro.classList.contains('skip') && !reduce;
  document.documentElement.style.setProperty('--hd', introOn ? '2.9s' : '.1s');
  if (introOn) $('.epic-intro-skip')?.addEventListener('click', () => document.documentElement.style.setProperty('--hd', '.1s'));

  // Cursor glow (smoothed) + hero parallax
  if (fine && !reduce) {
    const g = Object.assign(document.createElement('div'), {className:'epic-glow'}); document.body.appendChild(g);
    let tx = innerWidth/2, ty = innerHeight/3, x = tx, y = ty;
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, {passive:true});
    (function loop(){ x += (tx-x)*.12; y += (ty-y)*.12; g.style.transform = `translate(${x}px,${y}px)`; requestAnimationFrame(loop); })();
    const hero = $('#home'), term = $('#epicTerm'), aur = $('.epic-aurora');
    hero?.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect(), px = (e.clientX-r.left)/r.width-.5, py = (e.clientY-r.top)/r.height-.5;
      if (aur) aur.style.transform = `translate(${px*-40}px,${py*-30}px)`;
      if (term) { term.style.setProperty('--ry', px*8+'deg'); term.style.setProperty('--rx', py*-6+'deg'); }
    });
    hero?.addEventListener('mouseleave', () => { term?.style.setProperty('--ry','0deg'); term?.style.setProperty('--rx','0deg'); if (aur) aur.style.transform = ''; });
  }

  // Text-scramble on section tags when they scroll in
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&';
  if (!reduce) document.querySelectorAll('.section-tag').forEach(el => {
    const final = el.textContent;
    new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); let f = 0;
      const t = setInterval(() => { f++;
        el.textContent = [...final].map((c, i) => c === ' ' || i < f/2 ? c : chars[Math.random()*chars.length|0]).join('');
        if (f/2 >= final.length) { el.textContent = final; clearInterval(t); } }, 32); }, {threshold:.8}).observe(el);
  });

  // Confetti burst when adding to cart
  const cv = Object.assign(document.createElement('canvas'), {className:'epic-confetti'}); document.body.appendChild(cv);
  const cx = cv.getContext('2d'); let parts = [], running = false;
  const fit = () => { cv.width = innerWidth; cv.height = innerHeight; }; fit(); addEventListener('resize', fit);
  const burst = (x, y) => {
    const cols = ['#38bdf8','#a78bfa','#f472b6','#fbbf24','#4ade80'];
    for (let i = 0; i < 46; i++) { const a = Math.random()*Math.PI*2, s = 3 + Math.random()*7;
      parts.push({x, y, vx:Math.cos(a)*s, vy:Math.sin(a)*s - 4, r:3+Math.random()*4, c:cols[i%5], life:1, rot:Math.random()*6, vr:(Math.random()-.5)*.4}); }
    if (!running) { running = true; requestAnimationFrame(tick); }
  };
  const tick = () => {
    cx.clearRect(0,0,cv.width,cv.height);
    parts = parts.filter(p => p.life > 0);
    for (const p of parts) { p.vy += .28; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= .014;
      cx.save(); cx.globalAlpha = Math.max(p.life,0); cx.translate(p.x,p.y); cx.rotate(p.rot); cx.fillStyle = p.c; cx.fillRect(-p.r, -p.r/2, p.r*2, p.r); cx.restore(); }
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0,0,cv.width,cv.height); }
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn-buy,[data-add]'); if (!b || reduce) return;
    burst(e.clientX, e.clientY);
    const cb = $('#cartBtn'); if (cb) { cb.classList.remove('pop'); void cb.offsetWidth; cb.classList.add('pop'); }
  }, true);

  // Ctrl/Cmd+K command palette: jump to sections or open any script
  const pal = document.createElement('div'); pal.className = 'epic-pal';
  pal.innerHTML = '<div class="epic-pal-box"><input type="text" placeholder="Search scripts or jump to a section…" aria-label="Search"><div class="epic-pal-list"></div><div class="epic-pal-foot">↑↓ to move · Enter to open · Esc to close</div></div>';
  document.body.appendChild(pal);
  const inp = $('input', pal), list = $('.epic-pal-list', pal); let items = [], sel = 0;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const sections = [['Home','#home','house'],['Store','#store','bag-shopping'],['Bestsellers','#bestsellers','fire'],['Features','#features','bolt'],['Partners','#partners','handshake'],['Support & FAQ','#support','circle-question'],['Tickets','#tickets','ticket']];
  const build = () => {
    const q = inp.value.trim().toLowerCase();
    const pk = ((typeof allPackages !== 'undefined' && allPackages) || []).filter(p => !q || p.name.toLowerCase().includes(q)).slice(0, 8);
    const sc = sections.filter(s => !q || s[0].toLowerCase().includes(q));
    items = [...sc.map(s => ({t:s[0], i:s[2], hint:'Go to section', go:() => { const el = $(s[1]); el && el.scrollIntoView({behavior:'smooth'}); }})),
             ...pk.map(p => ({t:p.name, i:'code', hint: typeof formatPrice === 'function' ? formatPrice(p.total_price) : '', go:() => openProductDetail(Number(p.id))}))];
    sel = Math.min(sel, Math.max(items.length-1, 0));
    list.innerHTML = items.length ? items.map((it, n) => `${n === 0 && sc.length ? '<h6>Jump to</h6>' : ''}${n === sc.length && pk.length ? '<h6>Scripts</h6>' : ''}<div class="epic-pal-item${n === sel ? ' on' : ''}" data-n="${n}"><i class="fa-solid fa-${it.i}"></i>${esc(it.t)}<em>${esc(it.hint)}</em></div>`).join('') : '<div class="epic-pal-item">No matches</div>';
    $('.on', list)?.scrollIntoView({block:'nearest'});
  };
  const open = () => { pal.classList.add('open'); inp.value = ''; sel = 0; build(); setTimeout(() => inp.focus(), 30); };
  const close = () => pal.classList.remove('open');
  const run = n => { const it = items[n]; if (it) { close(); setTimeout(it.go, 120); } };
  inp.addEventListener('input', () => { sel = 0; build(); });
  list.addEventListener('click', e => { const el = e.target.closest('.epic-pal-item[data-n]'); if (el) run(+el.dataset.n); });
  pal.addEventListener('mousedown', e => { if (e.target === pal) close(); });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.classList.contains('open') ? close() : open(); return; }
    if (!pal.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel+1) % Math.max(items.length,1); build(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel-1+items.length) % Math.max(items.length,1); build(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  const kb = Object.assign(document.createElement('button'), {className:'epic-kbd', type:'button', title:'Search (Ctrl+K)', innerHTML:'<i class="fa-solid fa-magnifying-glass"></i><kbd>Ctrl K</kbd>'});
  kb.onclick = open;
  const na = $('.nav-actions'); if (na) na.prepend(kb);
  // Move Discord out of nav-links into actions so it never collides with Home/logo
  const discord = document.querySelector('.nav-links a.discord-btn, .nav-links a[href*="discord"]');
  if (discord && na) {
    discord.classList.add('nav-action-discord');
    discord.setAttribute('title', discord.getAttribute('title') || 'Discord');
    // Keep icon only for compact bar
    const icon = discord.querySelector('i') || Object.assign(document.createElement('i'), {className:'fa-brands fa-discord'});
    discord.textContent = '';
    discord.appendChild(icon);
    na.insertBefore(discord, kb.nextSibling);
  }
})();

/* ===== CATEGORIES 2.0: icons, counts, sort, sale/free toggles, result count ===== */
(function(){
  const tabs = document.getElementById('categoryTabs'), bar = document.getElementById('epicFilterbar');
  if (!tabs || !bar || typeof filterProducts !== 'function') return;
  const $ = id => document.getElementById(id);
  const state = {sale:false, free:false, sort:'featured'};
  const ICONS = [[/police|law|leo|sheriff/,'shield-halved'],[/ems|ambulance|medic|hospital|nhs/,'truck-medical'],[/fire/,'fire-extinguisher'],[/job|career|work/,'briefcase'],[/vehicle|car|garage|dealer|rental|transport|tow/,'car'],[/shop|store|market|econom|business|supermarket/,'store'],[/phone|mobile/,'mobile-screen'],[/hud|ui|interface|menu|inventory/,'table-columns'],[/mlo|map|interior|building/,'building'],[/bot|discord/,'robot'],[/free/,'gift'],[/admin|staff|tool|util/,'screwdriver-wrench'],[/bundle|pack/,'boxes-stacked'],[/crime|gang|drug|rob/,'mask'],[/sound|audio|music/,'music'],[/weather|event|season|christmas|new ?year/,'snowflake']];
  const iconFor = c => { const k = c.toLowerCase(); const m = ICONS.find(i => i[0].test(k)); return m ? m[1] : 'layer-group'; };
  const pk = () => (typeof allPackages !== 'undefined' && allPackages) || [];

  // Decorate tab buttons (icon + live count) whenever script.js rebuilds them
  const decorate = () => {
    const all = pk();
    tabs.querySelectorAll('.filter-btn').forEach(b => {
      const cat = b.dataset.category;
      const label = cat === 'all' ? 'All' : cat;
      const n = cat === 'all' ? all.length : all.filter(p => p.category && p.category.name === cat).length;
      const sig = label + '|' + n;
      if (b.dataset.epic === sig) return;
      b.dataset.epic = sig; b.textContent = '';
      const i = document.createElement('i'); i.className = 'fa-solid fa-' + (cat === 'all' ? 'table-cells-large' : iconFor(cat));
      const t = document.createElement('span'); t.textContent = label;
      b.append(i, t);
      if (all.length) { const c = document.createElement('span'); c.className = 'epic-n'; c.textContent = n; b.append(c); }
    });
  };
  new MutationObserver(decorate).observe(tabs, {childList:true});
  decorate();

  // Replace filterProducts with a richer version (script.js looks it up by name at call time)
  const price = p => p.total_price || 0;
  const pct = p => (p.discount > 0 && p.total_price > 0) ? p.discount / (p.total_price + p.discount) : 0;
  window.filterProducts = function(category, search){
    category = category || 'all';
    const input = $('searchInput');
    if (search === undefined) search = input ? input.value : '';
    tabs.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.category === category));
    let list = pk().slice();
    if (category !== 'all') list = list.filter(p => p.category && p.category.name === category);
    const q = (search || '').trim().toLowerCase();
    if (q) list = list.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
    if (state.sale) list = list.filter(p => pct(p) > 0);
    if (state.free) list = list.filter(p => price(p) === 0);
    const feat = Number((typeof siteSettings !== 'undefined' && siteSettings.featuredPackageId) || 0);
    if (state.sort === 'low') list.sort((a, b) => price(a) - price(b));
    else if (state.sort === 'high') list.sort((a, b) => price(b) - price(a));
    else if (state.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (state.sort === 'sale') list.sort((a, b) => pct(b) - pct(a));
    else if (feat) list.sort((a, b) => (Number(b.id) === feat) - (Number(a.id) === feat));
    renderProducts(list);
    const grid = $('productsGrid');
    if (grid) {
      grid.classList.remove('epic-swap'); void grid.offsetWidth; grid.classList.add('epic-swap');
      if (!list.length) grid.innerHTML = '<div class="epic-empty"><i class="fa-regular fa-face-frown"></i>No scripts match those filters.<br><button type="button" class="btn btn-secondary" data-epic-reset>Clear filters</button></div>';
    }
    const filtered = category !== 'all' || q || state.sale || state.free || state.sort !== 'featured';
    $('epicCount').innerHTML = pk().length ? `Showing <b>${list.length}</b> of ${pk().length} scripts` : '';
    $('epicClear').hidden = !(category !== 'all' || q || state.sale || state.free);
    bar.dataset.filtered = filtered ? '1' : '';
  };

  const cur = () => (tabs.querySelector('.filter-btn.active') || {dataset:{}}).dataset.category || 'all';
  const rerun = () => filterProducts(cur());
  $('epicSale').onclick = e => { state.sale = !state.sale; e.currentTarget.classList.toggle('on', state.sale); rerun(); };
  $('epicFree').onclick = e => { state.free = !state.free; e.currentTarget.classList.toggle('on', state.free); rerun(); };
  $('epicSort').onchange = e => { state.sort = e.target.value; rerun(); };
  const reset = () => { state.sale = state.free = false; state.sort = 'featured'; $('epicSale').classList.remove('on'); $('epicFree').classList.remove('on'); $('epicSort').value = 'featured'; const si = $('searchInput'); if (si) si.value = ''; filterProducts('all', ''); };
  $('epicClear').onclick = reset;
  document.addEventListener('click', e => { if (e.target.closest('[data-epic-reset]')) reset(); });
})();

/* ============================================================
   AEGIS ULTRA EPIC JS — cinematic upgrades
   ============================================================ */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer:fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---- Intro status messages + particles ---- */
  const intro = $('#epicIntro');
  if (intro && !intro.classList.contains('skip')) {
    const status = $('#epicIntroStatus');
    const msgs = [
      'INITIALIZING SYSTEMS…',
      'LOADING FRAMEWORK BRIDGES…',
      'SYNCING KEYMASTER…',
      'CALIBRATING RESMON…',
      'AEGIS ONLINE'
    ];
    if (status && !reduce) {
      let i = 0;
      const tick = () => {
        if (i < msgs.length) {
          status.textContent = msgs[i++];
          setTimeout(tick, i === msgs.length ? 600 : 480);
        }
      };
      setTimeout(tick, 400);
    }

    // Particle burst on intro canvas
    const cv = $('#epicIntroParticles');
    if (cv && !reduce) {
      const ctx = cv.getContext('2d');
      const fit = () => { cv.width = innerWidth; cv.height = innerHeight; };
      fit();
      const parts = Array.from({ length: 60 }, () => ({
        x: innerWidth / 2, y: innerHeight / 2,
        vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6,
        r: 1 + Math.random() * 2.5,
        life: .5 + Math.random() * .5,
        c: ['#38bdf8', '#a78bfa', '#f472b6', '#22d3ee'][Math.random() * 4 | 0]
      }));
      let t0 = performance.now();
      const draw = (t) => {
        const elapsed = (t - t0) / 1000;
        if (elapsed > 3.5 || intro.classList.contains('skip')) return;
        ctx.clearRect(0, 0, cv.width, cv.height);
        for (const p of parts) {
          p.x += p.vx; p.y += p.vy; p.vx *= .99; p.vy *= .99; p.life -= .006;
          if (p.life <= 0) continue;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.c;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
      addEventListener('resize', fit, { passive: true });
    }

    // Extend failsafe slightly for longer intro
    setTimeout(() => intro.classList.add('skip'), 4800);
  }

  /* ---- 3D card tilt + holo layer ---- */
  if (fine && !reduce) {
    const attachTilt = (card) => {
      if (card.dataset.epicTilt) return;
      card.dataset.epicTilt = '1';
      if (!$('.epic-holo', card)) {
        const h = document.createElement('div');
        h.className = 'epic-holo';
        card.appendChild(h);
      }
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rx = (py - .5) * -14;
        const ry = (px - .5) * 16;
        card.classList.add('epic-tilting');
        card.style.transform = `perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.02,1.02,1.02)`;
        card.style.setProperty('--mx', (px * 100) + '%');
        card.style.setProperty('--my', (py * 100) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('epic-tilting');
        card.style.transform = '';
      });
    };

    // Existing + future product cards
    document.querySelectorAll('.product-card').forEach(attachTilt);
    const obs = new MutationObserver((muts) => {
      muts.forEach(m => m.addedNodes.forEach(n => {
        if (n.nodeType !== 1) return;
        if (n.classList?.contains('product-card')) attachTilt(n);
        n.querySelectorAll?.('.product-card').forEach(attachTilt);
      }));
    });
    const grid = $('#productsGrid') || document.body;
    obs.observe(grid, { childList: true, subtree: true });
  }

  /* ---- Stronger magnetic buttons ---- */
  if (fine && !reduce) {
    document.querySelectorAll('.epic-magnetic,.btn-lg').forEach(btn => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * .18}px,${y * .22}px)`;
      }, { passive: true });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---- Button ripples ---- */
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.btn-primary,.btn-lg');
    if (!btn || reduce) return;
    const r = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'epic-ripple';
    const size = Math.max(r.width, r.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
    btn.style.position = btn.style.position || 'relative';
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  });

  /* ---- Cursor trail ---- */
  if (fine && !reduce) {
    const trails = Array.from({ length: 8 }, () => {
      const d = document.createElement('div');
      d.className = 'epic-cursor-trail';
      document.body.appendChild(d);
      return d;
    });
    let mx = 0, my = 0, pts = trails.map(() => ({ x: 0, y: 0 }));
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    (function loop() {
      let x = mx, y = my;
      pts.forEach((p, i) => {
        p.x += (x - p.x) * (.35 - i * .03);
        p.y += (y - p.y) * (.35 - i * .03);
        const t = trails[i];
        t.style.transform = `translate(${p.x - 4}px,${p.y - 4}px)`;
        t.style.opacity = String(.5 - i * .05);
        t.style.width = t.style.height = (8 - i * .6) + 'px';
        x = p.x; y = p.y;
      });
      requestAnimationFrame(loop);
    })();
  }

  /* ---- Boot toast ---- */
  if (!reduce) {
    const boot = Object.assign(document.createElement('div'), {
      className: 'epic-boot',
      innerHTML: '<b>AEGIS</b> systems online · scripts ready'
    });
    document.body.appendChild(boot);
    setTimeout(() => boot.classList.add('show'), 3600);
    setTimeout(() => boot.classList.remove('show'), 6200);
  }

  /* ---- Section header glow on enter ---- */
  document.querySelectorAll('.section-header').forEach(h => {
    new IntersectionObserver(([e], io) => {
      if (e.isIntersecting) { h.classList.add('epic-in'); io.disconnect(); }
    }, { threshold: .5 }).observe(h);
  });

  /* ---- Type "AEGIS" secret ---- */
  let buffer = '';
  addEventListener('keydown', (e) => {
    if (e.target.matches?.('input,textarea,[contenteditable]')) return;
    buffer = (buffer + e.key.toUpperCase()).slice(-5);
    if (buffer === 'AEGIS') {
      document.body.classList.add('epic-aegis-mode');
      setTimeout(() => document.body.classList.remove('epic-aegis-mode'), 900);
      // confetti from center if available
      const evt = new CustomEvent('aegis-secret');
      document.dispatchEvent(evt);
      buffer = '';
    }
  });

  /* ---- Enhanced stars density if canvas exists ---- */
  // (existing stars handler in epic.js already covers this)

  console.log('%c⚡ AEGIS ULTRA EPIC LAYER ACTIVE', 'color:#38bdf8;font-weight:bold;font-size:12px');
})();

/* ============================================================
   CUSTOM TEBEX LOADING · 3D SHELF · NEW YEAR BURST
   ============================================================ */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ========== CUSTOM TEBEX LOADING ========== */
  const loadMsgs = [
    'Connecting to package API…',
    'Authenticating store token…',
    'Fetching package catalogue…',
    'Resolving categories & pricing…',
    'Building product cards…',
    'Almost ready…'
  ];
  let loadTimer = null;
  const startLoadAnim = () => {
    const status = $('#epicLoadStatus');
    if (!status) return;
    let i = 0;
    status.textContent = loadMsgs[0];
    clearInterval(loadTimer);
    loadTimer = setInterval(() => {
      i = Math.min(i + 1, loadMsgs.length - 1);
      status.textContent = loadMsgs[i];
      if (i >= loadMsgs.length - 1) clearInterval(loadTimer);
    }, 700);
  };
  const stopLoadAnim = () => {
    clearInterval(loadTimer);
    const status = $('#epicLoadStatus');
    if (status) status.textContent = 'Catalogue locked in.';
  };

  const loadingEl = $('#productsLoading');
  const gridEl = $('#productsGrid');
  if (loadingEl) {
    const mo = new MutationObserver(() => {
      const shown = loadingEl.style.display !== 'none' && getComputedStyle(loadingEl).display !== 'none';
      if (shown) startLoadAnim();
      else stopLoadAnim();
    });
    mo.observe(loadingEl, { attributes: true, attributeFilter: ['style', 'class'] });
    // Also kick if already visible on boot
    if (loadingEl.style.display !== 'none') startLoadAnim();
  }

  // When grid becomes visible, stagger entrance
  if (gridEl) {
    const gridMo = new MutationObserver(() => {
      if (gridEl.style.display === 'none') return;
      gridEl.classList.remove('epic-enter');
      void gridEl.offsetWidth;
      const cards = $$('.product-card', gridEl);
      cards.forEach((c, i) => c.style.setProperty('--d', Math.min(i * 0.06, 0.55) + 's'));
      gridEl.classList.add('epic-enter');
    });
    gridMo.observe(gridEl, { attributes: true, attributeFilter: ['style'], childList: true });
  }

  /* ========== 3D SHELF VIEW ========== */
  const viewToggle = $('#epicViewToggle');
  const applyView = (view) => {
    if (!gridEl) return;
    gridEl.classList.toggle('epic-shelf', view === 'shelf');
    $$('.epic-view-btn', viewToggle).forEach(b => b.classList.toggle('active', b.dataset.view === view));
    try { localStorage.setItem('aegis-store-view', view); } catch (e) {}
  };
  if (viewToggle) {
    let saved = 'grid';
    try { saved = localStorage.getItem('aegis-store-view') || 'grid'; } catch (e) {}
    applyView(saved);
    viewToggle.addEventListener('click', (e) => {
      const btn = e.target.closest('.epic-view-btn');
      if (!btn) return;
      applyView(btn.dataset.view);
    });
  }

  /* ========== NEW YEAR BURST ========== */
  const NY = {
    overlay: null,
    canvas: null,
    ctx: null,
    toast: null,
    countdown: null,
    raf: 0,
    parts: [],
    running: false
  };

  const ensureNyUI = () => {
    if (NY.overlay) return;
    NY.overlay = Object.assign(document.createElement('div'), { className: 'epic-ny-overlay' });
    NY.canvas = Object.assign(document.createElement('canvas'), { className: 'epic-ny-canvas' });
    NY.toast = Object.assign(document.createElement('div'), {
      className: 'epic-ny-toast',
      innerHTML: 'HAPPY NEW YEAR<span></span><small>AEGIS · 2027</small>'
    });
    NY.countdown = Object.assign(document.createElement('div'), { className: 'epic-ny-countdown' });
    document.body.append(NY.overlay, NY.canvas, NY.toast, NY.countdown);
    NY.ctx = NY.canvas.getContext('2d');
    const fit = () => { NY.canvas.width = innerWidth; NY.canvas.height = innerHeight; };
    fit();
    addEventListener('resize', fit, { passive: true });
  };

  const fireworkBurst = (x, y, count = 55) => {
    const cols = ['#facc15', '#e5e7eb', '#fbbf24', '#38bdf8', '#f472b6', '#fff', '#a78bfa'];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const s = 2.5 + Math.random() * 7;
      NY.parts.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1,
        life: 1, decay: 0.012 + Math.random() * 0.015,
        r: 1.5 + Math.random() * 2.5,
        c: cols[i % cols.length],
        g: 0.06 + Math.random() * 0.04
      });
    }
  };

  const sparkleRain = (n = 30) => {
    for (let i = 0; i < n; i++) {
      NY.parts.push({
        x: Math.random() * innerWidth,
        y: -10 - Math.random() * 80,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1.5 + Math.random() * 3,
        life: 1, decay: 0.004 + Math.random() * 0.006,
        r: 1 + Math.random() * 2,
        c: Math.random() > 0.5 ? '#facc15' : '#e5e7eb',
        g: 0.02
      });
    }
  };

  const tickNy = () => {
    const { ctx, canvas } = NY;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    NY.parts = NY.parts.filter(p => p.life > 0);
    for (const p of NY.parts) {
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      // glow
      ctx.globalAlpha = Math.max(0, p.life * 0.35);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (NY.parts.length) NY.raf = requestAnimationFrame(tickNy);
    else { NY.running = false; NY.overlay.classList.remove('show'); }
  };

  const runFireworks = (intense = false) => {
    if (reduce) return;
    ensureNyUI();
    NY.overlay.classList.add('show');
    const w = innerWidth, h = innerHeight;
    const bursts = intense ? 7 : 4;
    for (let i = 0; i < bursts; i++) {
      setTimeout(() => {
        fireworkBurst(w * (0.15 + Math.random() * 0.7), h * (0.2 + Math.random() * 0.35), intense ? 70 : 50);
        if (i % 2 === 0) sparkleRain(20);
        if (!NY.running) { NY.running = true; NY.raf = requestAnimationFrame(tickNy); }
      }, i * 280);
    }
    // late center burst
    setTimeout(() => {
      fireworkBurst(w / 2, h * 0.32, 90);
      sparkleRain(40);
    }, bursts * 280 + 100);
  };

  const showNyToast = () => {
    ensureNyUI();
    const year = new Date().getFullYear() + (new Date().getMonth() === 0 && new Date().getDate() <= 3 ? 0 : 1);
    NY.toast.innerHTML = `HAPPY NEW YEAR<small>AEGIS · ${year}</small>`;
    NY.toast.classList.add('show');
    setTimeout(() => NY.toast.classList.remove('show'), 4200);
  };

  window.aegisNewYearBurst = () => {
    showNyToast();
    runFireworks(true);
  };

  // Countdown widget (visible Dec 20 – Jan 3)
  const updateCountdown = () => {
    ensureNyUI();
    const now = new Date();
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const inWindow = (month === 12 && day >= 20) || (month === 1 && day <= 3);
    if (!inWindow) { NY.countdown.classList.remove('show'); return; }

    const target = month === 1
      ? new Date(now.getFullYear(), 0, 1) // already past — show "celebrate"
      : new Date(now.getFullYear() + 1, 0, 1);

    const theme = document.documentElement.getAttribute('data-theme');
    const isNy = theme === 'newyear';

    if (month === 1 && day <= 3) {
      NY.countdown.innerHTML = `<b>🎉 2027 is live</b><br>Celebrate with Aegis<button type="button" id="epicNyBurstBtn">Launch fireworks</button>`;
    } else {
      const diff = target - now;
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      NY.countdown.innerHTML = `<b>New Year in</b><br>${d}d ${h}h ${m}m ${s}s<button type="button" id="epicNyBurstBtn">${isNy ? 'Fireworks!' : 'Preview burst'}</button>`;
    }
    NY.countdown.classList.add('show');
    $('#epicNyBurstBtn', NY.countdown)?.addEventListener('click', () => window.aegisNewYearBurst(), { once: true });
  };

  // Auto-burst when switching to newyear theme
  const themeObs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.attributeName === 'data-theme') {
        const t = document.documentElement.getAttribute('data-theme');
        if (t === 'newyear') {
          // mild auto burst once per session
          let done = false;
          try { done = sessionStorage.getItem('aegisNyBurst') === '1'; } catch (e) {}
          if (!done) {
            try { sessionStorage.setItem('aegisNyBurst', '1'); } catch (e) {}
            setTimeout(() => window.aegisNewYearBurst(), 600);
          }
        }
        updateCountdown();
      }
    }
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Init countdown + tick every second near NY
  updateCountdown();
  setInterval(updateCountdown, 1000);

  // If already on newyear (e.g. user clicked theme), mild burst after intro
  setTimeout(() => {
    if (document.documentElement.getAttribute('data-theme') === 'newyear') {
      let done = false;
      try { done = sessionStorage.getItem('aegisNyBurst') === '1'; } catch (e) {}
      if (!done) {
        try { sessionStorage.setItem('aegisNyBurst', '1'); } catch (e) {}
        window.aegisNewYearBurst();
      }
    }
  }, 5000);

  console.log('%c🎆 New Year + Store shelf + Tebex loader ready', 'color:#facc15;font-weight:bold');
})();

/* ============================================================
   AEGIS GOD-TIER EPIC JS — cinematic interactions
   ============================================================ */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  if (reduce) return;

  /* ---- Ambient mouse light ---- */
  if (fine) {
    const amb = Object.assign(document.createElement('div'), { className: 'epic-ambient' });
    document.body.appendChild(amb);
    let ax = innerWidth / 2, ay = innerHeight / 3, tx = ax, ty = ay;
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() {
      ax += (tx - ax) * .08;
      ay += (ty - ay) * .08;
      amb.style.left = ax + 'px';
      amb.style.top = ay + 'px';
      requestAnimationFrame(loop);
    })();
  }

  /* ---- Energy cursor trail ---- */
  if (fine) {
    const trails = [];
    const max = 12;
    for (let i = 0; i < max; i++) {
      const t = Object.assign(document.createElement('div'), { className: 'epic-trail' });
      document.body.appendChild(t);
      trails.push({ el: t, x: 0, y: 0 });
    }
    let mx = -999, my = -999, active = false;
    addEventListener('mousemove', e => {
      mx = e.clientX; my = e.clientY; active = true;
    }, { passive: true });
    addEventListener('mouseleave', () => { active = false; });
    let idx = 0;
    (function trailLoop() {
      if (active) {
        const t = trails[idx % max];
        t.x = mx; t.y = my;
        t.el.style.left = mx + 'px';
        t.el.style.top = my + 'px';
        t.el.style.opacity = '0.7';
        t.el.style.transform = 'translate(-50%,-50%) scale(1)';
        setTimeout(() => {
          t.el.style.opacity = '0';
          t.el.style.transform = 'translate(-50%,-50%) scale(0)';
        }, 80);
        idx++;
      }
      requestAnimationFrame(trailLoop);
    })();
  }

  /* ---- True 3D tilt + glare on cards ---- */
  if (fine) {
    const applyTilt = (card) => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = '1';
      card.classList.add('epic-tilt');
      const glare = Object.assign(document.createElement('div'), { className: 'epic-glare' });
      card.style.position = card.style.position || 'relative';
      card.appendChild(glare);

      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        const rx = (0.5 - y) * 14;
        const ry = (x - 0.5) * 18;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) scale3d(1.03,1.03,1.03)`;
        glare.style.setProperty('--gx', (x * 100) + '%');
        glare.style.setProperty('--gy', (y * 100) + '%');
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    };

    // Initial + live products
    const bindTilt = () => {
      $$('.product-card, .why-card, .partner-card, .bs-card, .step').forEach(applyTilt);
    };
    bindTilt();
    // Re-bind when products load/filter
    const grid = $('#productsGrid');
    if (grid) {
      new MutationObserver(() => bindTilt()).observe(grid, { childList: true, subtree: true });
    }
    const bs = $('#bestsellers');
    if (bs) {
      new MutationObserver(() => bindTilt()).observe(bs, { childList: true, subtree: true });
    }
  }

  /* ---- Click ripple on interactive elements ---- */
  document.addEventListener('click', e => {
    const target = e.target.closest('.btn, .product-card, .filter-btn, .theme-btn, .cart-btn, .wishlist-btn, .cfx-login-btn');
    if (!target) return;
    const r = target.getBoundingClientRect();
    const ripple = Object.assign(document.createElement('span'), { className: 'epic-ripple' });
    const size = Math.max(r.width, r.height);
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (e.clientX - r.left - size / 2) + 'px';
    ripple.style.top = (e.clientY - r.top - size / 2) + 'px';
    target.style.position = target.style.position || 'relative';
    target.style.overflow = 'hidden';
    target.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  });

  /* ---- Staggered section reveals ---- */
  $$('.section, .bs-section, .cta-banner, .trust-strip').forEach(sec => {
    sec.classList.add('epic-reveal');
    // Tag children that should stagger
    const kids = sec.querySelectorAll('.section-header, .why-card, .partner-card, .step, .faq-item, .product-card, .trust-item, .community-card, .hero-content > *');
    kids.forEach(k => k.setAttribute('data-reveal', ''));
    new IntersectionObserver(([e], io) => {
      if (e.isIntersecting) {
        sec.classList.add('epic-in');
        io.disconnect();
      }
    }, { threshold: 0.12 }).observe(sec);
  });

  /* ---- Enhanced intro status + extra punch ---- */
  const intro = $('#epicIntro');
  if (intro && !intro.classList.contains('skip')) {
    const status = $('#epicIntroStatus');
    const msgs = [
      'BOOTING AEGIS CORE…',
      'LINKING FRAMEWORK BRIDGES…',
      'SYNCING KEYMASTER PIPELINE…',
      'CALIBRATING RESMON…',
      'LOADING PREMIUM ASSETS…',
      'AEGIS ONLINE — SYSTEMS NOMINAL'
    ];
    if (status) {
      let i = 0;
      const tick = () => {
        if (i < msgs.length) {
          status.textContent = msgs[i++];
          status.style.opacity = '0';
          requestAnimationFrame(() => {
            status.style.transition = 'opacity .25s';
            status.style.opacity = '1';
          });
          setTimeout(tick, i === msgs.length ? 700 : 420);
        }
      };
      setTimeout(tick, 350);
    }

    // Extra particle density on intro canvas
    const cv = $('#epicIntroParticles');
    if (cv) {
      const ctx = cv.getContext('2d');
      let w, h, particles = [];
      const resize = () => {
        w = cv.width = innerWidth;
        h = cv.height = innerHeight;
      };
      resize();
      addEventListener('resize', resize);
      for (let i = 0; i < 90; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 2.2 + 0.4,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          a: Math.random() * 0.5 + 0.2
        });
      }
      let frames = 0;
      const draw = () => {
        if (!document.body.contains(intro) || intro.classList.contains('done') || intro.style.display === 'none') return;
        frames++;
        ctx.clearRect(0, 0, w, h);
        for (const p of particles) {
          p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(56,189,248,${p.a * (0.6 + 0.4 * Math.sin(frames * 0.03 + p.x))})`;
          ctx.fill();
        }
        // occasional connections
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const a = particles[i], b = particles[j];
            const d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 110) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = `rgba(167,139,250,${(1 - d / 110) * 0.12})`;
              ctx.stroke();
            }
          }
        }
        requestAnimationFrame(draw);
      };
      draw();
    }
  }

  /* ---- Hero title letter polish (subtle) ---- */
  const title = $('.hero-title');
  if (title && fine) {
    title.style.transition = 'transform .4s ease-out';
    const hero = $('#home');
    hero?.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      title.style.transform = `perspective(800px) rotateY(${px * 4}deg) rotateX(${py * -3}deg)`;
    });
    hero?.addEventListener('mouseleave', () => { title.style.transform = ''; });
  }

  /* ---- Stronger magnetic on large buttons ---- */
  if (fine) {
    document.addEventListener('mousemove', e => {
      $$('.btn-lg.epic-magnetic').forEach(b => {
        if (!b.matches(':hover')) return;
        const r = b.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        b.style.transform = `translate(${dx * 0.18}px, ${dy * 0.22}px) scale(1.03)`;
      });
    }, { passive: true });
    document.addEventListener('mouseout', e => {
      if (e.target.classList?.contains('epic-magnetic')) {
        e.target.style.transform = '';
      }
    });
  }

  console.log('%c⚡ AEGIS GOD-TIER LAYER ONLINE', 'color:#38bdf8;font-weight:bold;font-size:13px');
})();

/* ============================================================
   SEASONAL TAKEOVER · EASTER EGGS · SOUND DESIGN
   ============================================================ */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ========== SOUND ENGINE (Web Audio, no files) ========== */
  const Sound = (() => {
    let ctx = null;
    let enabled = false;
    try { enabled = localStorage.getItem('aegis-sound') === '1'; } catch (e) {}

    const ensure = () => {
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { return null; }
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    };

    const tone = (freq, dur, type = 'sine', vol = 0.08, slide = 0) => {
      if (!enabled) return;
      const c = ensure();
      if (!c) return;
      const t0 = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    const noise = (dur = 0.08, vol = 0.04) => {
      if (!enabled) return;
      const c = ensure();
      if (!c) return;
      const len = c.sampleRate * dur;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      const src = c.createBufferSource();
      const gain = c.createGain();
      src.buffer = buf;
      gain.gain.value = vol;
      src.connect(gain);
      gain.connect(c.destination);
      src.start();
    };

    return {
      get enabled() { return enabled; },
      set enabled(v) {
        enabled = !!v;
        try { localStorage.setItem('aegis-sound', enabled ? '1' : '0'); } catch (e) {}
        if (enabled) ensure();
      },
      tick: () => tone(880, 0.04, 'sine', 0.035),
      click: () => { tone(420, 0.06, 'triangle', 0.06, -180); noise(0.04, 0.025); },
      whoosh: () => { tone(220, 0.18, 'sine', 0.05, 400); noise(0.12, 0.02); },
      success: () => {
        tone(523, 0.08, 'sine', 0.07);
        setTimeout(() => tone(659, 0.08, 'sine', 0.07), 70);
        setTimeout(() => tone(784, 0.14, 'sine', 0.08), 140);
      },
      boot: (i = 0) => tone(300 + i * 80, 0.07, 'square', 0.04),
      pop: () => { tone(180 + Math.random() * 120, 0.12, 'triangle', 0.06, 200); noise(0.06, 0.03); },
      secret: () => {
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'sine', 0.09), i * 90));
      },
      gift: () => { tone(660, 0.1, 'sine', 0.07); setTimeout(() => tone(990, 0.15, 'sine', 0.08), 80); }
    };
  })();

  // Sound toggle button
  const soundBtn = Object.assign(document.createElement('button'), {
    className: 'epic-sound-toggle' + (Sound.enabled ? ' on' : ''),
    type: 'button',
    title: Sound.enabled ? 'Mute UI sounds' : 'Enable UI sounds',
    innerHTML: `<i class="fa-solid ${Sound.enabled ? 'fa-volume-high' : 'fa-volume-xmark'}"></i>`
  });
  document.body.appendChild(soundBtn);
  soundBtn.addEventListener('click', () => {
    Sound.enabled = !Sound.enabled;
    soundBtn.classList.toggle('on', Sound.enabled);
    soundBtn.title = Sound.enabled ? 'Mute UI sounds' : 'Enable UI sounds';
    soundBtn.innerHTML = `<i class="fa-solid ${Sound.enabled ? 'fa-volume-high' : 'fa-volume-xmark'}"></i>`;
    if (Sound.enabled) Sound.tick();
  });

  // Wire subtle sounds to UI
  document.addEventListener('mouseover', e => {
    if (!Sound.enabled) return;
    const t = e.target.closest('.btn, .filter-btn, .theme-btn, .product-card, .cfx-login-btn, .cart-btn, .wishlist-btn');
    if (t && !t._epicSoundHover) {
      t._epicSoundHover = true;
      Sound.tick();
      setTimeout(() => { t._epicSoundHover = false; }, 120);
    }
  }, { passive: true });

  document.addEventListener('click', e => {
    if (!Sound.enabled) return;
    if (e.target.closest('.btn-primary, [data-add], .cart-btn, .filter-btn')) {
      Sound.click();
    } else if (e.target.closest('.btn, .theme-btn, .product-card')) {
      Sound.whoosh();
    }
  });

  // Cart add success (hook if global exists)
  const origConfetti = window.aegisConfetti || null;
  // Listen for custom success moments
  document.addEventListener('aegis:cart-add', () => Sound.success());
  document.addEventListener('aegis:secret', () => Sound.secret());

  /* ========== STRONGER CHRISTMAS TAKEOVER ========== */
  const Xmas = {
    lights: null,
    blizzard: null,
    active: false
  };

  const buildXmasLights = () => {
    if (Xmas.lights) return;
    Xmas.lights = Object.assign(document.createElement('div'), { className: 'epic-xmas-lights', 'aria-hidden': 'true' });
    const n = Math.min(40, Math.max(18, Math.floor(innerWidth / 36)));
    for (let i = 0; i < n; i++) Xmas.lights.appendChild(document.createElement('i'));
    document.body.appendChild(Xmas.lights);
  };

  const buildBlizzard = () => {
    if (Xmas.blizzard || reduce) return;
    Xmas.blizzard = Object.assign(document.createElement('div'), { className: 'epic-xmas-blizzard', 'aria-hidden': 'true' });
    const count = fine ? 55 : 28;
    const flakes = ['❄', '❅', '❆', '✦'];
    for (let i = 0; i < count; i++) {
      const s = document.createElement('span');
      s.textContent = flakes[i % flakes.length];
      s.style.left = Math.random() * 100 + 'vw';
      s.style.fontSize = (7 + Math.random() * 16) + 'px';
      s.style.animationDuration = (7 + Math.random() * 14) + 's';
      s.style.animationDelay = (-Math.random() * 16) + 's';
      s.style.opacity = String(0.25 + Math.random() * 0.55);
      Xmas.blizzard.appendChild(s);
    }
    document.body.appendChild(Xmas.blizzard);
  };

  const giftBurst = (x, y) => {
    const gifts = ['🎁', '🎄', '⭐', '🔔', '❄', '🦌'];
    for (let i = 0; i < 12; i++) {
      const el = Object.assign(document.createElement('div'), { className: 'epic-gift', textContent: gifts[i % gifts.length] });
      const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      const dist = 60 + Math.random() * 100;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.setProperty('--gx', Math.cos(ang) * dist + 'px');
      el.style.setProperty('--gy', Math.sin(ang) * dist - 40 + 'px');
      el.style.setProperty('--gr', (Math.random() * 120 - 60) + 'deg');
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 950);
    }
    Sound.gift();
  };

  const activateXmas = (on) => {
    Xmas.active = on;
    if (on) {
      buildXmasLights();
      buildBlizzard();
      // Make Santa interactive
      const santa = $('#xmasSanta');
      if (santa && !santa.dataset.epicBound) {
        santa.dataset.epicBound = '1';
        santa.classList.add('epic-santa-active');
        let clicks = 0;
        const img = santa.querySelector('.xmas-santa-img') || santa;
        img.style.cursor = 'pointer';
        img.addEventListener('click', e => {
          e.stopPropagation();
          clicks++;
          const bubble = santa.querySelector('.xmas-santa-bubble');
          const msgs = ['Ho ho ho! 🎄', 'Merry Christmas from Aegis!', 'You’ve been nice 🎁', 'Keymaster delivery inbound!', 'Secret: try the Konami code…'];
          if (bubble) {
            bubble.textContent = msgs[Math.min(clicks - 1, msgs.length - 1)];
            bubble.classList.add('epic-hoho');
            setTimeout(() => bubble.classList.remove('epic-hoho'), 2000);
          }
          const r = img.getBoundingClientRect();
          giftBurst(r.left + r.width / 2, r.top + r.height / 2);
          if (clicks === 5) {
            // mini easter egg
            document.dispatchEvent(new CustomEvent('aegis:secret'));
            showOdToast('SANTA MODE', 'You found the Christmas secret');
          }
        });
      }
    }
  };

  /* ========== STRONGER NEW YEAR ========== */
  // Boost existing fireworks when theme is newyear
  const origBurst = window.aegisNewYearBurst;
  window.aegisNewYearBurst = function (intense) {
    if (typeof origBurst === 'function') origBurst(intense);
    Sound.pop();
    setTimeout(() => Sound.pop(), 120);
    setTimeout(() => Sound.pop(), 280);
    // Extra sparkle rain if available via internal
  };

  /* ========== KONAMI + EASTER EGGS ========== */
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kIndex = 0;
  let overdrive = false;

  const showOdToast = (title, sub) => {
    let t = $('.epic-od-toast');
    if (!t) {
      t = Object.assign(document.createElement('div'), { className: 'epic-od-toast' });
      document.body.appendChild(t);
    }
    t.innerHTML = `<b>${title}</b><small>${sub}</small>`;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2800);
  };

  const enableOverdrive = () => {
    if (overdrive) return;
    overdrive = true;
    document.documentElement.classList.add('epic-overdrive');
    Sound.secret();
    showOdToast('AEGIS OVERDRIVE', 'Secret mode unlocked · systems enhanced');

    // Badge
    if (!$('.epic-od-badge')) {
      const badge = Object.assign(document.createElement('div'), {
        className: 'epic-od-badge',
        innerHTML: '<i class="fa-solid fa-bolt"></i> OVERDRIVE'
      });
      document.body.appendChild(badge);
    }

    // Extra confetti / particles burst
    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        if (typeof window.aegisNewYearBurst === 'function') {
          // soft visual pop without full NY
          const cv = document.createElement('div');
          cv.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9996;';
          document.body.appendChild(cv);
          // simple emoji rain
          for (let j = 0; j < 15; j++) {
            const e = document.createElement('span');
            e.textContent = ['⚡', '✦', '★', '◆'][j % 4];
            e.style.cssText = `position:absolute;left:${Math.random()*100}vw;top:-20px;font-size:${14+Math.random()*18}px;animation:epicBlizzard ${4+Math.random()*4}s linear forwards;`;
            cv.appendChild(e);
          }
          setTimeout(() => cv.remove(), 8000);
        }
      }, i * 200);
    }

    try { sessionStorage.setItem('aegis-overdrive', '1'); } catch (e) {}
    document.dispatchEvent(new CustomEvent('aegis:secret'));
  };

  // Restore overdrive if previously unlocked this session
  try {
    if (sessionStorage.getItem('aegis-overdrive') === '1') {
      setTimeout(enableOverdrive, 1200);
    }
  } catch (e) {}

  addEventListener('keydown', e => {
    // ignore if typing in input
    if (e.target.matches('input, textarea, [contenteditable]')) return;

    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === konami[kIndex] || (konami[kIndex] === 'b' && key === 'b') || (konami[kIndex] === 'a' && key === 'a')) {
      kIndex++;
      if (kIndex === konami.length) {
        kIndex = 0;
        enableOverdrive();
      }
    } else {
      kIndex = key === konami[0] ? 1 : 0;
    }
  });

  // Type "aegis" anywhere (not in inputs)
  let typed = '';
  addEventListener('keypress', e => {
    if (e.target.matches('input, textarea, [contenteditable]')) return;
    typed += e.key.toLowerCase();
    if (typed.length > 12) typed = typed.slice(-12);
    if (typed.includes('aegis')) {
      typed = '';
      showOdToast('AEGIS', 'Premium FiveM scripts · Stay sharp');
      Sound.success();
      // small gift burst at center
      giftBurst(innerWidth / 2, innerHeight / 3);
    }
    if (typed.includes('resmon')) {
      typed = '';
      showOdToast('0.00 ms', 'Idle resmon looking clean');
      Sound.tick();
    }
    if (typed.includes('keymaster')) {
      typed = '';
      showOdToast('KEYMASTER', 'Instant delivery pipeline online');
      Sound.whoosh();
    }
  });

  /* ========== THEME WATCHER ========== */
  const onTheme = () => {
    const theme = document.documentElement.getAttribute('data-theme');
    activateXmas(theme === 'christmas');
    if (theme === 'newyear' && !reduce) {
      // make countdown more persistent
      const cd = $('.epic-ny-countdown');
      if (cd) cd.classList.add('show');
    }
  };
  onTheme();
  new MutationObserver(onTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Intro boot sounds
  const intro = $('#epicIntro');
  if (intro && !intro.classList.contains('skip') && !reduce) {
    let bootI = 0;
    const bootTimer = setInterval(() => {
      if (!document.body.contains(intro) || intro.classList.contains('done') || intro.style.opacity === '0') {
        clearInterval(bootTimer);
        return;
      }
      if (Sound.enabled) Sound.boot(bootI++);
      if (bootI > 5) clearInterval(bootTimer);
    }, 480);
  }

  // Hook product add-to-cart for success sound if buttons use data-add
  document.addEventListener('click', e => {
    if (e.target.closest('[data-add]')) {
      setTimeout(() => Sound.success(), 80);
    }
  });


  /* ========== ANAGLYPH 3D GLASSES MODE ========== */
  const glassesBtns = [
    document.getElementById('epic3dGlasses'),
    document.getElementById('nav3dGlasses')
  ].filter(Boolean);

  const toast = Object.assign(document.createElement('div'), {
    className: 'anaglyph-toast',
    innerHTML: '<i class="fa-solid fa-glasses"></i> Put on your red-cyan 3D glasses!'
  });
  document.body.appendChild(toast);

  let toastTimer = 0;
  const showToast = (msg) => {
    toast.innerHTML = `<i class="fa-solid fa-glasses"></i> ${msg}`;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  };

  const setAnaglyph = (on) => {
    document.body.classList.toggle('anaglyph-3d', on);
    glassesBtns.forEach(btn => {
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { localStorage.setItem('aegis-anaglyph', on ? '1' : '0'); } catch (e) {}
    if (on) showToast('Put on your red-cyan 3D glasses!');
    else showToast('3D Glasses mode off');
  };

  if (glassesBtns.length) {
    let saved = false;
    try { saved = localStorage.getItem('aegis-anaglyph') === '1'; } catch (e) {}
    if (saved) setAnaglyph(true);

    glassesBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const next = !document.body.classList.contains('anaglyph-3d');
        setAnaglyph(next);
      });
    });
  }

  console.log('%c🎄🎆 AEGIS Seasonal + Secrets + Sound ready', 'color:#22c55e;font-weight:bold');
  console.log('%cTry the Konami code: ↑↑↓↓←→←→BA', 'color:#94a3b8');
})();

/* ========== WOW LAYER extras ========== */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  // Subtle sparkle particles on the hero canvas (if present) or body
  const canvas = document.querySelector('.epic-stars') || document.createElement('canvas');
  if (!canvas.parentNode) {
    canvas.className = 'epic-stars';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.pointerEvents = 'none';
    const hero = document.querySelector('.hero');
    if (hero) hero.appendChild(canvas);
  }

  const ctx = canvas.getContext('2d');
  let w, h, parts = [];
  const fit = () => {
    w = canvas.width = canvas.offsetWidth || innerWidth;
    h = canvas.height = canvas.offsetHeight || innerHeight;
  };
  fit();
  addEventListener('resize', fit, { passive: true });

  for (let i = 0; i < 48; i++) {
    parts.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.6 + Math.random() * 1.4,
      s: 0.15 + Math.random() * 0.35,
      a: Math.random() * Math.PI * 2
    });
  }

  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.y -= p.s;
      p.a += 0.01;
      if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
      ctx.globalAlpha = 0.35 + Math.sin(p.a) * 0.25;
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  };
  draw();

  // Extra card entrance pop when store becomes visible
  const grid = document.getElementById('productsGrid');
  if (grid) {
    const obs = new MutationObserver(() => {
      const cards = grid.querySelectorAll('.product-card');
      cards.forEach((c, i) => {
        c.style.animation = `none`;
        c.offsetHeight;
        c.style.animation = `cardPop .55s cubic-bezier(.2,.8,.2,1) ${i * 0.04}s both`;
      });
    });
    obs.observe(grid, { childList: true });
  }

  // Inject keyframes for card pop if not present
  if (!document.getElementById('wow-keyframes')) {
    const s = document.createElement('style');
    s.id = 'wow-keyframes';
    s.textContent = `@keyframes cardPop { from { opacity:0; transform:translateY(18px) scale(.96); } to { opacity:1; transform:none; } }`;
    document.head.appendChild(s);
  }
})();

/* ========== SUPER WOW extras ========== */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  // Soft mouse-follow glow on hero
  const hero = document.querySelector('.hero');
  if (hero) {
    const glow = document.createElement('div');
    glow.style.cssText = 'position:absolute;width:420px;height:420px;border-radius:50%;background:radial-gradient(circle,rgba(56,189,248,.22),transparent 65%);pointer-events:none;z-index:1;transform:translate(-50%,-50%);transition:opacity .3s;opacity:0;';
    hero.style.position = 'relative';
    hero.appendChild(glow);

    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      glow.style.left = (e.clientX - r.left) + 'px';
      glow.style.top = (e.clientY - r.top) + 'px';
      glow.style.opacity = '1';
    });
    hero.addEventListener('mouseleave', () => { glow.style.opacity = '0'; });
  }

  // Gentle scale-in for trust strip numbers when visible
  const trust = document.querySelector('.trust-strip');
  if (trust && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.style.animation = 'fadeUp .7s ease both';
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.3 });
    io.observe(trust);
  }

  if (!document.getElementById('superwow-kf')) {
    const s = document.createElement('style');
    s.id = 'superwow-kf';
    s.textContent = `@keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:none; } }`;
    document.head.appendChild(s);
  }
})();

/* ========== MEGA AMBIENT CANVAS ========== */
(function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  const c = document.getElementById('megaAmbient');
  if (!c) return;
  const ctx = c.getContext('2d');
  let w, h, dots = [];

  const resize = () => {
    w = c.width = innerWidth;
    h = c.height = innerHeight;
  };
  resize();
  addEventListener('resize', resize, { passive: true });

  for (let i = 0; i < 70; i++) {
    dots.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.4 + Math.random() * 1.2,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      a: Math.random()
    });
  }

  const loop = () => {
    ctx.clearRect(0, 0, w, h);
    for (const d of dots) {
      d.x += d.vx;
      d.y += d.vy;
      if (d.x < 0 || d.x > w) d.vx *= -1;
      if (d.y < 0 || d.y > h) d.vy *= -1;
      ctx.globalAlpha = 0.15 + Math.sin(d.a) * 0.1;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, 7);
      ctx.fill();
      d.a += 0.02;
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  };
  loop();
})();

// Ultra epic extras
(function(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Boost starfield density slightly
  const hero = document.querySelector('#home');
  const cv = document.querySelector('.epic-stars');
  if (hero && cv) {
    // Already handled, but we can force a denser redraw if needed
  }

  // Mouse spotlight on hero
  const spotlight = document.createElement('div');
  spotlight.className = 'epic-mouse-spotlight';
  spotlight.style.cssText = `
    position: absolute; inset: 0; pointer-events: none; z-index: 1;
    background: radial-gradient(600px circle at var(--mx,50%) var(--my,30%), rgba(56,189,248,0.15), transparent 40%);
    transition: opacity .3s;
  `;
  hero?.appendChild(spotlight);
  hero?.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    spotlight.style.setProperty('--mx', x + '%');
    spotlight.style.setProperty('--my', y + '%');
  });

  // Occasional energy pulse on the shield
  const shield = document.querySelector('.epic-3d-shield');
  if (shield) {
    setInterval(() => {
      shield.style.filter = 'drop-shadow(0 0 80px #38bdf8)';
      setTimeout(() => { shield.style.filter = ''; }, 600);
    }, 8000);
  }
})();

// ========== NEXT LEVEL EPIC JS ==========
(function(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Stronger mouse particle attraction in hero
  const hero = document.querySelector('#home');
  const canvas = document.querySelector('.epic-stars');
  if (hero && canvas) {
    let mouseX = -999, mouseY = -999;
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      mouseX = e.clientX - r.left;
      mouseY = e.clientY - r.top;
    });
    // The existing starfield already connects to mouse; we just boost the effect via CSS already applied
  }

  // Random energy burst on hero every few seconds
  const shield = document.querySelector('.epic-3d-shield');
  if (shield) {
    setInterval(() => {
      const burst = document.createElement('div');
      burst.style.cssText = `
        position: absolute; left: 50%; top: 50%; width: 20px; height: 20px;
        border: 2px solid #38bdf8; border-radius: 50%;
        transform: translate(-50%, -50%); pointer-events: none; z-index: 2;
        animation: energyBurst 1.2s ease-out forwards;
      `;
      shield.appendChild(burst);
      setTimeout(() => burst.remove(), 1200);
    }, 7000);
  }

  // Add CSS for the burst
  const style = document.createElement('style');
  style.textContent = `
    @keyframes energyBurst {
      to { transform: translate(-50%, -50%) scale(12); opacity: 0; border-width: 1px; }
    }
  `;
  document.head.appendChild(style);

  // Subtle parallax on hero content
  const content = document.querySelector('.hero-content');
  if (content && window.innerWidth > 900) {
    document.addEventListener('mousemove', (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 15;
      const y = (e.clientY / window.innerHeight - 0.5) * 10;
      content.style.transform = `translate(${x}px, ${y}px)`;
    });
  }
})();
