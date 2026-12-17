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
