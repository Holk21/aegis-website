/* Aegis Development — Live Store + Staff Panel */

const PUBLIC_TOKEN = 'rplc-83931bb48ccde275897f968f4ba42e86da0073df';
const API_BASE = `https://headless.tebex.io/api/accounts/${PUBLIC_TOKEN}`;
const STAFF_PASSWORD = 'Spookers19911991';   // <-- Staff password
const STAFF_SESSION_KEY = 'aegis-staff-session';

function isStaffSession() {
  return sessionStorage.getItem(STAFF_SESSION_KEY) === '1';
}

function setStaffSession(active) {
  if (active) sessionStorage.setItem(STAFF_SESSION_KEY, '1');
  else sessionStorage.removeItem(STAFF_SESSION_KEY);
}

let allPackages = [];
let cart = JSON.parse(localStorage.getItem('aegis-cart') || '[]');
let siteSettings = JSON.parse(localStorage.getItem('aegis-settings') || '{}');

// Approx rates from USD (display only — Tebex handles real payment currency)
const RATES = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  NZD: 1.68,
  AUD: 1.53,
  CAD: 1.36
};
const SYMBOLS = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  NZD: 'NZ$',
  AUD: 'A$',
  CAD: 'C$'
};

let userCurrency = localStorage.getItem('aegis-user-currency') || 'USD';

// Cfx.re auth state (basket must be authorized before purchases)
let cfxAuth = null;
try { cfxAuth = JSON.parse(localStorage.getItem('aegis-cfx-auth') || 'null'); } catch (e) { cfxAuth = null; }

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initNav();
  initCartUI();
  initProductModal();
  initStaffPanel();
  initStoreControls();
  initFAQ();
  initTicketSystem();
  initCfxAuth();
  initScrollReveal();
  initNextLevelFX();
  initExtraFeatures();
  // Load shared settings.json so maintenance (and other public flags) match on every device
  await loadSharedSettings();
  applySiteSettings();
  renderCustomerWall();
  renderDocs();
  checkSystemStatus();
  renderRecentlyViewed();
  loadProducts();
  handleAuthReturn();
  // Keep shared settings in sync across devices (poll)
  setInterval(() => loadSharedSettings().then(() => applySiteSettings()), 60000);
});

/* ========== NEXT-LEVEL FX ========== */
function initNextLevelFX() {
  // Skip heavy FX on touch / reduced motion
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!finePointer || reduceMotion) {
    document.body.classList.add('no-custom-cursor');
    return;
  }

  document.body.classList.add('has-custom-cursor');

  const dot = document.getElementById('cursorDot');
  const ring = document.getElementById('cursorRing');
  if (!dot || !ring) return;

  let mx = 0, my = 0, rx = 0, ry = 0;
  let hovering = false;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
  }, { passive: true });

  function tickRing() {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px) scale(${hovering ? 1.55 : 1})`;
    requestAnimationFrame(tickRing);
  }
  requestAnimationFrame(tickRing);

  const hoverSelector = 'a, button, .product-card, .feature-card, .btn, .nav-link, .staff-btn, input, select, textarea, [role="button"]';
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest(hoverSelector)) {
      hovering = true;
      document.body.classList.add('cursor-hover');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest(hoverSelector)) {
      hovering = false;
      document.body.classList.remove('cursor-hover');
    }
  });

  // 3D tilt on product cards (delegated, re-applied after render via helper)
  window.enableCardTilt = enableCardTilt;
}

function enableCardTilt(root = document) {
  if (!window.matchMedia('(pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  root.querySelectorAll('.product-card:not([data-tilt])').forEach(card => {
    card.setAttribute('data-tilt', '1');
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const rotY = (x - 0.5) * 12;
      const rotX = (0.5 - y) * 10;
      card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-6px) scale(1.02)`;
      card.style.setProperty('--shine-x', `${x * 100}%`);
      card.style.setProperty('--shine-y', `${y * 100}%`);
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/**
 * Shared site config (maintenance, promos, etc.) lives in settings.json next to index.html.
 * Every visitor loads it, so maintenance is the same on phone, laptop, and all browsers.
 * Staff still edit via the panel; on save we also download settings.json to upload to the host.
 */
async function loadSharedSettings() {
  try {
    const res = await fetch('settings.json?t=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || typeof data !== 'object') return;
    siteSettings = { ...siteSettings, ...data };
    localStorage.setItem('aegis-settings', JSON.stringify(siteSettings));
  } catch (e) {
    // No settings.json yet or offline — fall back to this browser's localStorage only
  }
}

function downloadSettingsJson() {
  const blob = new Blob([JSON.stringify(siteSettings, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'settings.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

function initScrollReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  els.forEach((el) => io.observe(el));
}

function isLoggedIn() {
  return !!(cfxAuth && cfxAuth.basketIdent);
}

function initCfxAuth() {
  updateLoginUI();
  document.getElementById('cfxLoginBtn')?.addEventListener('click', startCfxLogin);
  document.getElementById('cfxLoginBannerBtn')?.addEventListener('click', startCfxLogin);
}

function updateLoginUI() {
  const btn = document.getElementById('cfxLoginBtn');
  const label = document.getElementById('cfxLoginLabel');
  const banner = document.getElementById('loginBanner');

  if (isLoggedIn()) {
    if (btn) btn.classList.add('logged-in');
    if (label) label.textContent = cfxAuth.username ? cfxAuth.username : 'Logged in';
    if (banner) banner.classList.add('hidden');
  } else {
    if (btn) btn.classList.remove('logged-in');
    if (label) label.textContent = 'Login Cfx.re';
    if (banner) banner.classList.remove('hidden');
  }
}

async function startCfxLogin() {
  if (isLoggedIn()) {
    // Allow logout
    if (confirm('Log out of Cfx.re on this site?')) {
      cfxAuth = null;
      localStorage.removeItem('aegis-cfx-auth');
      localStorage.removeItem('aegis-pending-cart');
      localStorage.removeItem('aegis-pending-basket');
      updateLoginUI();
    }
    return;
  }

  const btn = document.getElementById('cfxLoginBtn');
  const bannerBtn = document.getElementById('cfxLoginBannerBtn');
  if (btn) btn.disabled = true;
  if (bannerBtn) bannerBtn.disabled = true;

  try {
    const cleanUrl = window.location.origin + window.location.pathname;

    const basketRes = await fetch(`${API_BASE}/baskets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        complete_url: cleanUrl + '?success=1',
        cancel_url: cleanUrl
      })
    });
    if (!basketRes.ok) throw new Error('Basket create failed');
    const basketData = await basketRes.json();
    const basketIdent = basketData.data.ident;

    localStorage.setItem('aegis-pending-basket', basketIdent);

    // Put the basket ident in the return URL too, so login still works if storage is lost on the way back
    const returnUrl = cleanUrl + '?cfx_auth=1&basket=' + encodeURIComponent(basketIdent);

    const authRes = await fetch(
      `${API_BASE}/baskets/${basketIdent}/auth?returnUrl=${encodeURIComponent(returnUrl)}`
    );
    if (!authRes.ok) throw new Error('Auth link failed');
    const authData = await authRes.json();
    const providers = Array.isArray(authData) ? authData : (authData.data || []);
    const fivem = providers.find(p => /fivem|cfx/i.test(p.name || '')) || providers[0];

    if (!fivem?.url) throw new Error('No Cfx login provider');
    window.location.href = fivem.url;
  } catch (err) {
    console.error(err);
    alert('Could not start Cfx.re login. Please try again or use Buy on Tebex.');
    if (btn) btn.disabled = false;
    if (bannerBtn) bannerBtn.disabled = false;
  }
}

async function handleAuthReturn() {
  const params = new URLSearchParams(window.location.search);

  // Returned from Cfx login (be lenient: Tebex can mangle the query string)
  const rawSearch = window.location.search;
  if (rawSearch.includes('cfx_auth')) {
    const urlBasket = (rawSearch.match(/basket=([A-Za-z0-9_-]+)/) || [])[1];
    const basketIdent = urlBasket || localStorage.getItem('aegis-pending-basket');
    window.history.replaceState({}, '', window.location.pathname);

    let loginOk = false;
    if (basketIdent) {
      try {
        const res = await fetch(`${API_BASE}/baskets/${basketIdent}`);
        if (res.ok) {
          const data = await res.json();
          const basket = data.data || data;
          // Only count as logged in if Tebex actually attached a Cfx.re user to the basket
          if (basket.username || basket.username_id) {
            cfxAuth = {
              basketIdent,
              username: basket.username || null,
              usernameId: basket.username_id || null
            };
            localStorage.setItem('aegis-cfx-auth', JSON.stringify(cfxAuth));
            localStorage.removeItem('aegis-pending-basket');
            loginOk = true;
          } else {
            console.warn('Basket has no username yet - Cfx.re login not completed', basket);
          }
        } else {
          console.error('Basket fetch failed', res.status, await res.text().catch(() => ''));
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      console.error('Returned from Cfx.re but no basket ident found');
    }
    updateLoginUI();

    if (!loginOk) {
      alert('Cfx.re login did not complete. Please try again (open the browser console with F12 for details).');
      return;
    }

    // If they had a pending checkout cart, continue
    const pending = JSON.parse(localStorage.getItem('aegis-pending-cart') || '[]');
    if (pending.length && isLoggedIn()) {
      cart = pending;
      saveCart();
      updateCartUI();
      localStorage.removeItem('aegis-pending-cart');
      await completePurchase();
    }
    return;
  }

  // Legacy auth_return support
  if (params.get('auth_return') === '1') {
    await finishCheckoutAfterAuth();
  }
}

function requireLogin(actionName = 'purchase') {
  if (isLoggedIn()) return true;
  alert('Please login with your Cfx.re account first before you can ' + actionName + '.');
  startCfxLogin();
  return false;
}

function initFAQ() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
}

function initStoreControls() {
  // Refresh button
  const refreshBtn = document.getElementById('refreshStoreBtn');
  refreshBtn?.addEventListener('click', async () => {
    refreshBtn.classList.add('spinning');
    refreshBtn.disabled = true;
    await loadProducts(true);
    refreshBtn.classList.remove('spinning');
    refreshBtn.disabled = false;
  });

  // User currency selector
  const curSelect = document.getElementById('userCurrencySelect');
  if (curSelect) {
    curSelect.value = userCurrency;
    curSelect.addEventListener('change', () => {
      userCurrency = curSelect.value;
      localStorage.setItem('aegis-user-currency', userCurrency);
      updateCurrencyNote();
      if (allPackages.length) {
        const activeCat = document.querySelector('.filter-btn.active')?.dataset.category || 'all';
        filterProducts(activeCat, document.getElementById('searchInput')?.value || '');
      }
      updateCartUI();
    });
  }

  // Sort
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.value = localStorage.getItem('aegis-sort') || 'default';
    sortSelect.addEventListener('change', () => {
      localStorage.setItem('aegis-sort', sortSelect.value);
      if (allPackages.length) {
        const activeCat = document.querySelector('.filter-btn.active')?.dataset.category || 'all';
        filterProducts(activeCat, document.getElementById('searchInput')?.value || '');
      }
    });
  }

  document.getElementById('clearRecentBtn')?.addEventListener('click', () => {
    localStorage.removeItem('aegis-recent');
    renderRecentlyViewed();
  });

  updateCurrencyNote();
}

function updateCurrencyNote() {
  const note = document.getElementById('currencyNote');
  if (!note) return;
  const name = userCurrency;
  note.textContent = `Prices shown in ${name} (approx). Final payment currency is handled securely by Tebex at checkout.`;
}

/* ========== THEME ========== */
function getHolidayTheme() {
  const now = new Date();
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate();

  // Christmas: Dec 1 – Dec 26
  if (month === 12 && day <= 26) return 'christmas';
  // New Year: Dec 27 – Jan 3
  if ((month === 12 && day >= 27) || (month === 1 && day <= 3)) return 'newyear';
  // Valentine: Feb 1 – Feb 15
  if (month === 2 && day <= 15) return 'valentine';
  // Halloween: Oct 15 – Nov 2
  if ((month === 10 && day >= 15) || (month === 11 && day <= 2)) return 'halloween';

  return 'cyber'; // default outside holidays
}

function initTheme() {
  const btns = document.querySelectorAll('.theme-btn');
  let saved = localStorage.getItem('aegis-theme') || 'auto';

  const resolved = saved === 'auto' ? getHolidayTheme() : saved;
  applyTheme(resolved, saved);

  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.theme;
      localStorage.setItem('aegis-theme', choice);
      const resolved = choice === 'auto' ? getHolidayTheme() : choice;
      applyTheme(resolved, choice);
      document.getElementById('themeMenu')?.classList.remove('open');
    });
  });

  // Compact theme dropdown (keeps Cfx login visible)
  const themeMenu = document.getElementById('themeMenu');
  const themeMenuBtn = document.getElementById('themeMenuBtn');
  themeMenuBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    themeMenu?.classList.toggle('open');
  });
  document.addEventListener('click', (e) => {
    if (themeMenu && !themeMenu.contains(e.target)) themeMenu.classList.remove('open');
  });
}

function applyTheme(theme, selectedKey) {
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.theme === selectedKey);
  });
  spawnThemeParticles(theme);
}

/* ========== THEME PARTICLES ========== */
function spawnThemeParticles(theme) {
  const container = document.getElementById('themeParticles');
  if (!container) return;
  container.innerHTML = '';

  const configs = {
    christmas: { chars: ['❄', '❅', '❆', '🎄'], count: 35, duration: [8, 16] },
    halloween: { chars: ['🎃', '👻', '🦇', '🍂'], count: 28, duration: [7, 14] },
    valentine: { chars: ['❤', '💕', '💗', '✨'], count: 30, duration: [8, 15] },
    newyear:   { chars: ['✨', '★', '✦', '🎇'], count: 40, duration: [6, 12] },
    cyber:     { chars: ['·', '✦', '•'], count: 18, duration: [10, 18] },
    midnight:  { chars: ['·', '•'], count: 15, duration: [12, 20] },
    emerald:   { chars: ['🍃', '·'], count: 20, duration: [9, 16] },
    crimson:   { chars: ['·', '•'], count: 16, duration: [10, 17] }
  };

  const cfg = configs[theme] || configs.cyber;

  for (let i = 0; i < cfg.count; i++) {
    const el = document.createElement('span');
    el.className = 'particle';
    el.textContent = cfg.chars[Math.floor(Math.random() * cfg.chars.length)];
    el.style.left = Math.random() * 100 + 'vw';
    el.style.fontSize = (10 + Math.random() * 14) + 'px';
    el.style.animationDuration = (cfg.duration[0] + Math.random() * (cfg.duration[1] - cfg.duration[0])) + 's';
    el.style.animationDelay = (Math.random() * 8) + 's';
    el.style.opacity = 0.4 + Math.random() * 0.5;
    container.appendChild(el);
  }
}

/* ========== NAV ========== */
function initNav() {
  const navbar = document.getElementById('navbar');
  const mobileToggle = document.getElementById('mobileToggle');
  const navLinks = document.getElementById('navLinks');

  window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 40));
  mobileToggle?.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks?.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
  });
}

/* ========== SITE SETTINGS / PROMO ========== */
function getDiscordUrl() {
  return siteSettings.discordUrl || 'https://discord.gg/JWvzgqJDh5';
}
function getTebexBase() {
  const base = (siteSettings.tebexUrl || 'https://nz-roleplay.tebex.io/').replace(/\/?$/, '/');
  return base;
}

function applySiteSettings() {
  const banner = document.getElementById('promoBanner');
  const text1 = document.getElementById('promoText');
  const text2 = document.getElementById('promoText2');
  const codeWrap1 = document.getElementById('promoCodeWrap');
  const codeWrap2 = document.getElementById('promoCodeWrap2');
  const code1 = document.getElementById('promoCode');
  const code2 = document.getElementById('promoCode2');

  if (siteSettings.promoActive && siteSettings.promoText) {
    text1.textContent = siteSettings.promoText;
    text2.textContent = siteSettings.promoText;

    if (siteSettings.promoCode) {
      code1.textContent = siteSettings.promoCode;
      code2.textContent = siteSettings.promoCode;
      codeWrap1.style.display = 'inline-flex';
      codeWrap2.style.display = 'inline-flex';
    } else {
      codeWrap1.style.display = 'none';
      codeWrap2.style.display = 'none';
    }

    banner.style.display = 'flex';
  } else {
    banner.style.display = 'none';
  }

  // Announcement bar
  const announceBar = document.getElementById('announceBar');
  const announceText = document.getElementById('announceBarText');
  if (announceBar && announceText) {
    if (siteSettings.announceActive && siteSettings.announceText) {
      announceText.textContent = siteSettings.announceText;
      announceBar.style.display = 'block';
    } else {
      announceBar.style.display = 'none';
    }
  }

  // Maintenance — visible to everyone except authenticated staff
  const maint = document.getElementById('maintenanceOverlay');
  const maintMsg = document.getElementById('maintenanceMsg');
  if (maint) {
    const showMaint = !!siteSettings.maintenanceActive && !isStaffSession();
    if (showMaint) {
      if (maintMsg) maintMsg.textContent = siteSettings.maintenanceMsg || "We're upgrading the store. Please check back soon.";
      maint.style.display = 'flex';
    } else {
      maint.style.display = 'none';
    }
  }
  // Optional staff-bypass badge in footer area
  let badge = document.getElementById('staffBypassBadge');
  if (siteSettings.maintenanceActive && isStaffSession()) {
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'staffBypassBadge';
      badge.className = 'staff-bypass-badge';
      badge.innerHTML = '<i class="fa-solid fa-user-shield"></i> Staff view — maintenance is on for visitors';
      document.body.appendChild(badge);
    }
    badge.style.display = 'flex';
  } else if (badge) {
    badge.style.display = 'none';
  }

  // Hero message
  const heroDesc = document.querySelector('.hero-desc');
  if (heroDesc) {
    if (siteSettings.heroMsg) heroDesc.textContent = siteSettings.heroMsg;
  }

  // Hero gradient word
  const gradient = document.querySelector('.hero-title .gradient-text');
  if (gradient) {
    gradient.textContent = siteSettings.heroTitleWord || 'Elevate.';
  }

  // Footer tagline
  const footerBrandP = document.querySelector('.footer-brand p');
  if (footerBrandP && siteSettings.footerTagline) {
    footerBrandP.textContent = siteSettings.footerTagline;
  }

  // Discord / Tebex links across page
  const discord = getDiscordUrl();
  const tebex = getTebexBase().replace(/\/$/, '');
  document.querySelectorAll('a[href*="discord.gg"], a[href*="discord.com"]').forEach(a => {
    a.href = discord;
  });
  document.querySelectorAll('a[href*="tebex.io"]').forEach(a => {
    // Keep package-specific links; only update plain store links without /package/
    if (!/\/package\//.test(a.getAttribute('href') || '')) {
      a.href = tebex;
    }
  });

  // Forced theme
  if (siteSettings.forcedTheme) {
    document.documentElement.setAttribute('data-theme', siteSettings.forcedTheme);
    document.querySelectorAll('.theme-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.theme === siteSettings.forcedTheme);
    });
  }

  // Branding - site name
  const logoText = document.getElementById('logoText');
  if (logoText && siteSettings.siteName) {
    logoText.innerHTML = siteSettings.siteName;
  } else if (logoText && !siteSettings.siteName) {
    logoText.innerHTML = 'AEGIS<span class="logo-accent">DEV</span>';
  }

  // Branding - logo image
  const logoIcon = document.getElementById('logoIcon');
  if (logoIcon) {
    if (siteSettings.logoData || siteSettings.logoUrl) {
      const src = siteSettings.logoData || siteSettings.logoUrl;
      logoIcon.innerHTML = `<img src="${src}" alt="Logo" />`;
      logoIcon.classList.add('has-image');
    } else {
      logoIcon.innerHTML = '<i class="fa-solid fa-shield-halved"></i>';
      logoIcon.classList.remove('has-image');
    }
  }

  // Update document title
  if (siteSettings.siteName) {
    document.title = siteSettings.siteName + ' — Premium FiveM Scripts';
  }

  // Dismiss promo (only once)
  const closeBtn = document.getElementById('promoClose');
  if (closeBtn && !closeBtn.dataset.bound) {
    closeBtn.dataset.bound = '1';
    closeBtn.addEventListener('click', () => {
      banner.style.display = 'none';
    });
  }

  // Refresh content driven by shared settings
  if (typeof renderCustomerWall === 'function') renderCustomerWall();
  if (typeof renderDocs === 'function') renderDocs(document.getElementById('docsSearch')?.value || '');
}

function saveSettings(opts = {}) {
  localStorage.setItem('aegis-settings', JSON.stringify(siteSettings));
  applySiteSettings();
  // When public/shared flags change, offer the file every device must load
  if (opts.downloadShared !== false && opts.shared) {
    downloadSettingsJson();
  }
}

/* ========== STAFF PANEL ========== */
function fillStaffForm() {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  set('promoInput', siteSettings.promoText || '');
  set('promoCodeInput', siteSettings.promoCode || '');
  set('promoActive', siteSettings.promoActive ? 'true' : 'false');
  set('heroMsgInput', siteSettings.heroMsg || '');
  set('heroTitleInput', siteSettings.heroTitleWord || '');
  set('announceInput', siteSettings.announceText || '');
  set('announceActive', siteSettings.announceActive ? 'true' : 'false');
  set('footerTaglineInput', siteSettings.footerTagline || '');
  set('siteNameInput', siteSettings.siteName || '');
  set('logoUrlInput', siteSettings.logoUrl || '');
  set('currencySelect', siteSettings.currency || '$');
  set('discordUrlInput', siteSettings.discordUrl || '');
  set('tebexUrlInput', siteSettings.tebexUrl || '');
  set('featuredPackageInput', siteSettings.featuredPackageId || '');
  set('maintenanceActive', siteSettings.maintenanceActive ? 'true' : 'false');
  set('maintenanceMsgInput', siteSettings.maintenanceMsg || '');
  set('forcedThemeSelect', siteSettings.forcedTheme || '');
  refreshStaffDashboard();
}

function refreshStaffDashboard() {
  const products = document.getElementById('statProducts');
  const cartEl = document.getElementById('statCart');
  const promo = document.getElementById('statPromo');
  const maint = document.getElementById('statMaint');
  if (products) products.textContent = String(allPackages.length);
  if (cartEl) cartEl.textContent = String(cart.length);
  if (promo) promo.textContent = siteSettings.promoActive ? 'Live' : 'Off';
  if (maint) maint.textContent = siteSettings.maintenanceActive ? 'ON' : 'Off';

  const list = document.getElementById('staffProductList');
  if (!list) return;
  if (!allPackages.length) {
    list.innerHTML = '<p class="staff-muted">No products loaded yet. Click Refresh products.</p>';
    return;
  }
  list.innerHTML = allPackages.map(p => {
    const featured = Number(siteSettings.featuredPackageId) === Number(p.id);
    return `<div class="staff-product-row">
      <span class="spid">#${p.id}</span>
      <span class="spname">${p.name}${featured ? ' <em>FEATURED</em>' : ''}</span>
      <span class="spprice">${formatPrice(p.total_price)}</span>
    </div>`;
  }).join('');
}

function syncStaffLoginUI() {
  const loginEl = document.getElementById('staffLogin');
  const dashEl = document.getElementById('staffDashboard');
  if (!loginEl || !dashEl) return;
  if (isStaffSession()) {
    loginEl.style.display = 'none';
    dashEl.style.display = 'block';
  } else {
    loginEl.style.display = 'block';
    dashEl.style.display = 'none';
  }
}

function openStaffPanel() {
  const overlay = document.getElementById('staffOverlay');
  const panel = document.getElementById('staffPanel');
  if (!overlay || !panel) {
    console.error('Staff panel elements not found');
    return;
  }
  overlay.classList.add('open');
  panel.classList.add('open');
  syncStaffLoginUI();
  try { fillStaffForm(); } catch (e) { console.warn('fillStaffForm', e); }
}
// Expose globally so the maintenance button (and inline handlers) always work
window.openStaffPanel = openStaffPanel;

function initStaffPanel() {
  const staffBtn = document.getElementById('staffBtn');
  const maintenanceStaffBtn = document.getElementById('maintenanceStaffBtn');
  const overlay = document.getElementById('staffOverlay');
  const panel = document.getElementById('staffPanel');
  const closeBtn = document.getElementById('staffClose');
  const loginBtn = document.getElementById('staffLoginBtn');
  const passwordInput = document.getElementById('staffPassword');
  const logoutBtn = document.getElementById('staffLogout');

  staffBtn?.addEventListener('click', openStaffPanel);
  maintenanceStaffBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    openStaffPanel();
  });

  // Logo file upload → base64
  document.getElementById('logoFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      siteSettings.logoData = reader.result;
      siteSettings.logoUrl = '';
      document.getElementById('logoUrlInput').value = '';
    };
    reader.readAsDataURL(file);
  });

  function closeStaff() {
    overlay.classList.remove('open');
    panel.classList.remove('open');
    document.getElementById('staffError').style.display = 'none';
    passwordInput.value = '';
  }

  closeBtn.addEventListener('click', closeStaff);
  overlay.addEventListener('click', closeStaff);

  loginBtn.addEventListener('click', tryLogin);
  passwordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryLogin();
  });

  function tryLogin() {
    if (passwordInput.value === STAFF_PASSWORD) {
      setStaffSession(true);
      document.getElementById('staffLogin').style.display = 'none';
      document.getElementById('staffDashboard').style.display = 'block';
      document.getElementById('staffError').style.display = 'none';
      refreshStaffDashboard();
      // Unlock the live site for this staff session while maintenance stays on for visitors
      applySiteSettings();
    } else {
      document.getElementById('staffError').style.display = 'block';
    }
  }

  logoutBtn.addEventListener('click', () => {
    setStaffSession(false);
    document.getElementById('staffLogin').style.display = 'block';
    document.getElementById('staffDashboard').style.display = 'none';
    passwordInput.value = '';
    // Re-apply so maintenance overlay returns if still active
    applySiteSettings();
  });

  // Tab navigation
  const tabTitles = {
    dashboard: 'Dashboard',
    promo: 'Promotions',
    content: 'Content',
    branding: 'Branding',
    store: 'Store',
    tickets: 'Tickets',
    tools: 'Tools',
    info: 'Info'
  };
  document.querySelectorAll('.staff-nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.staff-nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.staff-tab').forEach(t => t.classList.remove('active'));
      document.getElementById('tab-' + tab)?.classList.add('active');
      const titleEl = document.getElementById('staffTabTitle');
      if (titleEl) titleEl.textContent = tabTitles[tab] || 'Staff';
      if (tab === 'dashboard') refreshStaffDashboard();
      if (tab === 'tickets') {
        const wh = document.getElementById('ticketWebhookInput');
        if (wh) wh.value = siteSettings.ticketWebhook || '';
        renderStaffTickets();
      }
    });
  });

  document.getElementById('saveTicketWebhookBtn')?.addEventListener('click', () => {
    siteSettings.ticketWebhook = document.getElementById('ticketWebhookInput')?.value.trim() || '';
    saveSettings();
    alert('Webhook saved.');
  });
  document.getElementById('staffRefreshTicketsBtn')?.addEventListener('click', renderStaffTickets);
  document.getElementById('staffTicketFilter')?.addEventListener('change', renderStaffTickets);

  // Save promo
  document.getElementById('savePromoBtn')?.addEventListener('click', () => {
    siteSettings.promoText = document.getElementById('promoInput').value.trim();
    siteSettings.promoCode = document.getElementById('promoCodeInput').value.trim().toUpperCase();
    siteSettings.promoActive = document.getElementById('promoActive').value === 'true';
    saveSettings();
    refreshStaffDashboard();
    alert('Promotion saved!');
  });

  // Save content
  document.getElementById('saveHeroBtn')?.addEventListener('click', () => {
    siteSettings.heroMsg = document.getElementById('heroMsgInput').value.trim();
    siteSettings.heroTitleWord = document.getElementById('heroTitleInput').value.trim();
    siteSettings.announceText = document.getElementById('announceInput').value.trim();
    siteSettings.announceActive = document.getElementById('announceActive').value === 'true';
    siteSettings.footerTagline = document.getElementById('footerTaglineInput').value.trim();
    saveSettings();
    alert('Content saved!');
  });

  // Save branding
  document.getElementById('saveBrandingBtn')?.addEventListener('click', () => {
    siteSettings.siteName = document.getElementById('siteNameInput').value.trim();
    const url = document.getElementById('logoUrlInput').value.trim();
    if (url) {
      siteSettings.logoUrl = url;
      siteSettings.logoData = '';
    }
    siteSettings.currency = document.getElementById('currencySelect').value || '$';
    saveSettings();
    if (allPackages.length) renderProducts(allPackages);
    updateCartUI();
    alert('Branding saved!');
  });

  // Save store
  document.getElementById('saveStoreBtn')?.addEventListener('click', () => {
    siteSettings.discordUrl = document.getElementById('discordUrlInput').value.trim();
    siteSettings.tebexUrl = document.getElementById('tebexUrlInput').value.trim();
    const feat = document.getElementById('featuredPackageInput').value.trim();
    siteSettings.featuredPackageId = feat ? Number(feat) : '';
    siteSettings.maintenanceActive = document.getElementById('maintenanceActive').value === 'true';
    siteSettings.maintenanceMsg = document.getElementById('maintenanceMsgInput').value.trim();
    siteSettings.forcedTheme = document.getElementById('forcedThemeSelect').value || '';
    saveSettings({ shared: true });
    if (allPackages.length) renderProducts(allPackages);
    refreshStaffDashboard();
    alert('Store settings saved!\n\nA settings.json file was downloaded.\nUpload it next to index.html on your host so phones and other devices get the same maintenance mode.');
  });

  // Quick actions
  document.getElementById('staffRefreshProducts')?.addEventListener('click', async () => {
    await loadProducts(true);
    refreshStaffDashboard();
    alert('Products refreshed.');
  });
  document.getElementById('staffClearCart')?.addEventListener('click', () => {
    cart = [];
    saveCart();
    updateCartUI();
    refreshStaffDashboard();
    alert('Cart cleared.');
  });
  document.getElementById('staffTogglePromo')?.addEventListener('click', () => {
    siteSettings.promoActive = !siteSettings.promoActive;
    if (siteSettings.promoActive && !siteSettings.promoText) {
      siteSettings.promoText = 'Special offer live — check the store!';
    }
    saveSettings();
    fillStaffForm();
  });
  document.getElementById('staffToggleMaint')?.addEventListener('click', () => {
    siteSettings.maintenanceActive = !siteSettings.maintenanceActive;
    saveSettings({ shared: true });
    fillStaffForm();
    alert(
      (siteSettings.maintenanceActive ? 'Maintenance ON' : 'Maintenance OFF') +
      ' for this browser.\n\nsettings.json was downloaded — upload it next to index.html on your host so every device (phone, other PCs) sees the same status.'
    );
  });

  // Tools
  document.getElementById('exportSettingsBtn')?.addEventListener('click', () => {
    downloadSettingsJson();
    alert('Downloaded settings.json\n\nUpload this file next to index.html on your website host so all devices share the same settings (including maintenance mode).');
  });
  document.getElementById('importSettingsInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== 'object') throw new Error('Invalid');
        siteSettings = data;
        saveSettings();
        fillStaffForm();
        if (allPackages.length) renderProducts(allPackages);
        alert('Settings imported.');
      } catch (err) {
        alert('Could not import settings file.');
      }
    };
    reader.readAsText(file);
  });
  document.getElementById('resetSettingsBtn')?.addEventListener('click', () => {
    if (!confirm('Reset all site settings in this browser?')) return;
    siteSettings = {};
    localStorage.removeItem('aegis-settings');
    applySiteSettings();
    fillStaffForm();
    if (allPackages.length) renderProducts(allPackages);
    alert('Settings reset.');
  });
  document.getElementById('clearCfxSessionBtn')?.addEventListener('click', () => {
    cfxAuth = null;
    localStorage.removeItem('aegis-cfx-auth');
    localStorage.removeItem('aegis-pending-basket');
    localStorage.removeItem('aegis-pending-cart');
    updateLoginUI();
    alert('Cfx session cleared.');
  });
}

/* ========== LOAD PRODUCTS ========== */
let storeEventsBound = false;

async function loadProducts(isRefresh = false) {
  const loading = document.getElementById('productsLoading');
  const grid = document.getElementById('productsGrid');
  const error = document.getElementById('productsError');

  if (!isRefresh) {
    loading.style.display = 'block';
    grid.style.display = 'none';
    error.style.display = 'none';
  }

  try {
    const res = await fetch(`${API_BASE}/packages`);
    if (!res.ok) throw new Error('Failed to fetch');
    const json = await res.json();
    allPackages = json.data || [];

    // Rebuild category tabs
    const tabs = document.getElementById('categoryTabs');
    const currentCat = tabs.querySelector('.filter-btn.active')?.dataset.category || 'all';
    tabs.innerHTML = '<button class="filter-btn" data-category="all">All</button>';

    const cats = new Set();
    allPackages.forEach(p => { if (p.category?.name) cats.add(p.category.name); });
    cats.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'filter-btn';
      btn.dataset.category = cat;
      btn.textContent = cat;
      tabs.appendChild(btn);
    });

    // Bind tab clicks
    tabs.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => filterProducts(btn.dataset.category));
      if (btn.dataset.category === currentCat) btn.classList.add('active');
    });
    if (!tabs.querySelector('.filter-btn.active')) {
      tabs.querySelector('[data-category="all"]')?.classList.add('active');
    }

    // Search (bind once)
    if (!storeEventsBound) {
      document.getElementById('searchInput')?.addEventListener('input', (e) => {
        filterProducts(document.querySelector('.filter-btn.active')?.dataset.category || 'all', e.target.value);
      });
      storeEventsBound = true;
    }

    const active = document.querySelector('.filter-btn.active')?.dataset.category || 'all';
    filterProducts(active, document.getElementById('searchInput')?.value || '');
    loading.style.display = 'none';
    grid.style.display = 'grid';
    error.style.display = 'none';
  } catch (err) {
    console.error(err);
    loading.style.display = 'none';
    if (!allPackages.length) error.style.display = 'block';
  }
}

function filterProducts(category, search = '') {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.category === category));
  let filtered = allPackages.slice();
  if (category !== 'all') filtered = filtered.filter(p => p.category?.name === category);
  if (search.trim()) {
    const q = search.toLowerCase();
    filtered = filtered.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }
  const sort = document.getElementById('sortSelect')?.value || localStorage.getItem('aegis-sort') || 'default';
  filtered = sortPackages(filtered, sort);
  renderProducts(filtered);
}

function sortPackages(list, sort) {
  const arr = list.slice();
  switch (sort) {
    case 'price-asc':
      return arr.sort((a, b) => (a.total_price || 0) - (b.total_price || 0));
    case 'price-desc':
      return arr.sort((a, b) => (b.total_price || 0) - (a.total_price || 0));
    case 'name-asc':
      return arr.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    case 'name-desc':
      return arr.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    case 'newest':
      return arr.sort((a, b) => Number(b.id) - Number(a.id));
    default:
      return arr;
  }
}

function currencySymbol() {
  return SYMBOLS[userCurrency] || siteSettings.currency || '$';
}

function convertPrice(usdAmount) {
  const rate = RATES[userCurrency] || 1;
  return Math.round(usdAmount * rate * 100) / 100;
}

function formatPrice(usdAmount) {
  if (usdAmount === 0) return 'FREE';
  const converted = convertPrice(usdAmount);
  return currencySymbol() + converted;
}

function renderProducts(packages) {
  const grid = document.getElementById('productsGrid');
  if (packages.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);padding:40px;">No scripts found.</p>`;
    return;
  }

  const tebexBase = getTebexBase();
  const featuredId = Number(siteSettings.featuredPackageId) || null;

  grid.innerHTML = packages.map(pkg => {
    const isFree = pkg.total_price === 0;
    const hasDiscount = pkg.base_price > pkg.total_price && pkg.total_price > 0;
    const isFeatured = featuredId && Number(pkg.id) === featuredId;
    const priceHtml = hasDiscount
      ? `<span class="original">${formatPrice(pkg.base_price)}</span>${formatPrice(pkg.total_price)}`
      : formatPrice(pkg.total_price);

    const image = pkg.image || (pkg.media && pkg.media[0]?.url);
    const desc = (pkg.description || '').replace(/<[^>]*>/g, '').slice(0, 110);
    const cat = pkg.category?.name || 'Script';

    return `
      <div class="product-card reveal${isFeatured ? ' featured' : ''}" data-package-id="${pkg.id}" role="button" tabindex="0" title="View details">
        ${isFeatured ? '<div class="featured-badge">FEATURED</div>' : ''}
        ${hasDiscount ? '<div class="sale-badge">SALE</div>' : ''}
        ${image 
          ? `<img src="${image}" alt="${pkg.name}" class="product-image" loading="lazy" />`
          : `<div class="product-image-placeholder"><i class="fa-solid fa-code"></i></div>`}
        <span class="product-view-hint"><i class="fa-solid fa-expand"></i> View details</span>
        <div class="product-body">
          <div class="product-category">${cat}</div>
          <h3>${pkg.name}</h3>
          <p class="product-desc">${desc || 'Premium FiveM resource'}</p>
          <div class="product-footer">
            <span class="product-price ${isFree ? 'free' : ''}">${priceHtml}</span>
            <div class="product-actions">
              <button class="btn btn-primary btn-buy" onclick="event.stopPropagation(); addToCart(${pkg.id})">
                <i class="fa-solid fa-cart-plus"></i> Add
              </button>
              <a class="btn btn-secondary btn-buy" href="${tebexBase}package/${pkg.id}" target="_blank" rel="noopener" onclick="event.stopPropagation()">
                <i class="fa-solid fa-bolt"></i> Buy
              </a>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Click / keyboard open product details
  grid.querySelectorAll('.product-card').forEach(card => {
    const open = () => openProductDetail(Number(card.dataset.packageId));
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });
  });
  // Stagger reveal for newly rendered cards
  requestAnimationFrame(() => {
    grid.querySelectorAll('.product-card.reveal').forEach((el, i) => {
      setTimeout(() => el.classList.add('visible'), Math.min(i * 60, 480));
    });
    if (typeof enableCardTilt === 'function') enableCardTilt(grid);
  });
}

/* ========== PRODUCT DETAIL MODAL ========== */
function initProductModal() {
  const overlay = document.getElementById('productModalOverlay');
  const closeBtn = document.getElementById('productModalClose');
  if (overlay) overlay.addEventListener('click', closeProductDetail);
  if (closeBtn) closeBtn.addEventListener('click', closeProductDetail);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('productModal')?.classList.contains('open')) {
      closeProductDetail();
    }
  });
}

function sanitizeProductHtml(html) {
  if (!html) return '';
  // Allow a safe subset of tags commonly used in Tebex descriptions
  const allowed = /<\/?(?:p|br|ul|ol|li|strong|b|em|i|u|h[1-6]|a|span|div|img)(?:\s[^>]*)?>/gi;
  let out = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '');
  // Strip disallowed tags while keeping text
  out = out.replace(/<\/?([a-z0-9]+)(?:\s[^>]*)?>/gi, (match, tag) => {
    if (/^(p|br|ul|ol|li|strong|b|em|i|u|h[1-6]|a|span|div|img)$/i.test(tag)) return match;
    return '';
  });
  return out;
}

function openProductDetail(packageId) {
  const pkg = allPackages.find(p => p.id === packageId);
  if (!pkg) return;

  const modal = document.getElementById('productModal');
  const overlay = document.getElementById('productModalOverlay');
  if (!modal || !overlay) return;

  trackRecentlyViewed(pkg);
  unlockAchievement('viewer', 'Window Shopper', 'Viewed your first script');

  const isFree = pkg.total_price === 0;
  const hasDiscount = pkg.base_price > pkg.total_price && pkg.total_price > 0;
  const priceHtml = hasDiscount
    ? `<span class="original">${formatPrice(pkg.base_price)}</span> ${formatPrice(pkg.total_price)}`
    : formatPrice(pkg.total_price);

  const image = pkg.image || (pkg.media && pkg.media[0]?.url);
  const cat = pkg.category?.name || 'Script';
  const rawDesc = pkg.description || '';
  const hasHtml = /<[a-z][\s\S]*>/i.test(rawDesc);
  const descHtml = hasHtml
    ? sanitizeProductHtml(rawDesc)
    : `<p>${(rawDesc || 'Premium FiveM resource').replace(/</g, '&lt;')}</p>`;

  document.getElementById('productModalMedia').innerHTML = image
    ? `<img src="${image}" alt="${pkg.name.replace(/"/g, '&quot;')}" />`
    : `<div class="product-modal-placeholder"><i class="fa-solid fa-code"></i></div>`;

  document.getElementById('productModalCategory').textContent = cat;
  document.getElementById('productModalTitle').textContent = pkg.name;
  document.getElementById('productModalPrice').innerHTML = `<span class="${isFree ? 'free' : ''}">${priceHtml}</span>`;
  document.getElementById('productModalDesc').innerHTML = descHtml;
  fillProductRequirements(pkg);
  document.getElementById('productModalActions').innerHTML = `
    <button class="btn btn-primary btn-lg" onclick="addToCart(${pkg.id}); closeProductDetail();">
      <i class="fa-solid fa-cart-plus"></i> Add to Cart
    </button>
    <a class="btn btn-secondary btn-lg" href="${getTebexBase()}package/${pkg.id}" target="_blank" rel="noopener">
      <i class="fa-solid fa-bolt"></i> Buy on Tebex
    </a>
  `;

  modal.classList.add('open');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function fillProductRequirements(pkg) {
  const wrap = document.getElementById('productRequirements');
  const list = document.getElementById('productRequirementsList');
  if (!wrap || !list) return;

  const perProduct = (siteSettings.packageRequirements || {})[String(pkg.id)];
  const defaults = siteSettings.defaultRequirements || [
    'OneSync Infinity recommended',
    'Latest server artifacts',
    'QBCore, ESX, or QBX (see product page)',
    'Basic server.cfg setup knowledge'
  ];
  const items = (Array.isArray(perProduct) && perProduct.length ? perProduct : defaults).filter(Boolean);
  if (!items.length) {
    wrap.style.display = 'none';
    return;
  }
  list.innerHTML = items.map(i => `<li><i class="fa-solid fa-circle-check"></i> ${String(i).replace(/</g, '&lt;')}</li>`).join('');
  wrap.style.display = 'block';
}

function closeProductDetail() {
  document.getElementById('productModal')?.classList.remove('open');
  document.getElementById('productModalOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

/* ========== CART ========== */
function initCartUI() {
  document.getElementById('cartBtn').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('checkoutBtn').addEventListener('click', startCheckout);

  const giftToggle = document.getElementById('giftToggle');
  const giftFields = document.getElementById('giftFields');
  if (giftToggle && giftFields) {
    const saved = JSON.parse(localStorage.getItem('aegis-gift') || 'null');
    if (saved?.enabled) {
      giftToggle.checked = true;
      giftFields.style.display = 'block';
      if (document.getElementById('giftCfxId')) document.getElementById('giftCfxId').value = saved.cfxId || '';
      if (document.getElementById('giftNote')) document.getElementById('giftNote').value = saved.note || '';
    }
    giftToggle.addEventListener('change', () => {
      giftFields.style.display = giftToggle.checked ? 'block' : 'none';
      saveGiftState();
      if (giftToggle.checked) unlockAchievement('gifter', 'Generous', 'Opened gift checkout options');
    });
    document.getElementById('giftCfxId')?.addEventListener('input', saveGiftState);
    document.getElementById('giftNote')?.addEventListener('input', saveGiftState);
  }

  updateCartUI();
}

function saveGiftState() {
  const enabled = !!document.getElementById('giftToggle')?.checked;
  const cfxId = document.getElementById('giftCfxId')?.value.trim() || '';
  const note = document.getElementById('giftNote')?.value.trim() || '';
  localStorage.setItem('aegis-gift', JSON.stringify({ enabled, cfxId, note }));
}

function getGiftState() {
  try { return JSON.parse(localStorage.getItem('aegis-gift') || 'null') || { enabled: false }; }
  catch { return { enabled: false }; }
}

function openCart() {
  document.getElementById('cartSidebar').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
}
function closeCart() {
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
}

function addToCart(packageId) {
  if (!requireLogin('add scripts to your cart')) return;

  const pkg = allPackages.find(p => p.id === packageId);
  if (!pkg) return;
  if (!cart.find(i => i.id === packageId)) {
    cart.push({ id: pkg.id, ident: pkg.ident, name: pkg.name, price: pkg.total_price });
  }
  saveCart();
  updateCartUI();
  openCart();
  unlockAchievement('cart', 'Cart Starter', 'Added your first script to cart');
}

function removeFromCart(packageId) {
  cart = cart.filter(i => i.id !== packageId);
  saveCart();
  updateCartUI();
}

function saveCart() {
  localStorage.setItem('aegis-cart', JSON.stringify(cart));
}

function updateCartUI() {
  const countEl = document.getElementById('cartCount');
  const itemsEl = document.getElementById('cartItems');
  const totalEl = document.getElementById('cartTotal');
  const checkoutBtn = document.getElementById('checkoutBtn');

  countEl.textContent = cart.length;
  if (cart.length === 0) {
    itemsEl.innerHTML = `<p class="cart-empty">Your cart is empty</p>`;
    totalEl.textContent = '$0.00';
    checkoutBtn.disabled = true;
    return;
  }

  let total = 0;
  itemsEl.innerHTML = cart.map(item => {
    total += item.price;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <div class="price">${item.price === 0 ? 'FREE' : formatPrice(item.price)}</div>
        </div>
        <button class="cart-item-remove" onclick="removeFromCart(${item.id})"><i class="fa-solid fa-trash"></i></button>
      </div>`;
  }).join('');
  totalEl.textContent = total === 0 ? 'FREE' : formatPrice(Number(total.toFixed(2)));
  checkoutBtn.disabled = false;
}

/* ========== CHECKOUT ========== */
async function startCheckout() {
  if (cart.length === 0) return;
  if (!requireLogin('checkout')) return;
  const gift = getGiftState();
  if (gift.enabled) {
    if (!gift.cfxId) {
      alert('Gift mode is on — enter your friend\'s Cfx.re username or ID.');
      return;
    }
    alert(`Gift checkout for: ${gift.cfxId}${gift.note ? '\nNote: ' + gift.note : ''}\n\nAfter payment, assign the package to them in Keymaster / Tebex if needed.`);
    unlockAchievement('gifted', 'Gift Giver', 'Started a gift checkout');
  }
  await completePurchase();
}

async function completePurchase() {
  if (!isLoggedIn() || cart.length === 0) return;

  const btn = document.getElementById('checkoutBtn');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Adding to basket...';
  }

  try {
    const basketIdent = cfxAuth.basketIdent;

    // Add packages to authorized basket
    for (const item of cart) {
      const res = await fetch(`https://headless.tebex.io/api/baskets/${basketIdent}/packages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package_id: item.ident, quantity: 1 })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error('Add package failed', err);
        // If basket expired / not authorized, force re-login
        if (res.status === 422 || res.status === 401 || res.status === 403) {
          cfxAuth = null;
          localStorage.removeItem('aegis-cfx-auth');
          updateLoginUI();
          localStorage.setItem('aegis-pending-cart', JSON.stringify(cart));
          alert('Your Cfx.re session expired. Please login again.');
          startCfxLogin();
          return;
        }
      }
    }

    // Clear local cart then go to Tebex checkout
    cart = [];
    saveCart();
    updateCartUI();
    closeCart();

    if (window.Tebex?.checkout) {
      window.Tebex.checkout.init({ ident: basketIdent });
      window.Tebex.checkout.launch();
    } else {
      window.location.href = `https://checkout.tebex.io/checkout/${basketIdent}`;
    }

    // After checkout starts, clear auth basket (one-time use)
    cfxAuth = null;
    localStorage.removeItem('aegis-cfx-auth');
    updateLoginUI();
  } catch (err) {
    console.error(err);
    alert('Checkout failed. Opening main Tebex store...');
    window.open('https://nz-roleplay.tebex.io', '_blank');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-lock"></i> Checkout';
    }
  }
}

// Legacy support
async function finishCheckoutAfterAuth() {
  // handled by handleAuthReturn
}

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;

/* ========== TICKET SYSTEM ========== */
const TICKETS_KEY = 'aegis-tickets';
const MY_TICKET_IDS_KEY = 'aegis-my-ticket-ids';

function loadAllTickets() {
  try {
    const raw = JSON.parse(localStorage.getItem(TICKETS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function saveAllTickets(tickets) {
  localStorage.setItem(TICKETS_KEY, JSON.stringify(tickets));
}

function loadMyTicketIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(MY_TICKET_IDS_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}

function saveMyTicketIds(ids) {
  localStorage.setItem(MY_TICKET_IDS_KEY, JSON.stringify(ids));
}

function generateTicketId() {
  const n = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AGS-${n.slice(-4)}${r}`;
}

function categoryLabel(cat) {
  const map = {
    purchase: 'Purchase / Payment',
    install: 'Install / Setup',
    bug: 'Bug report',
    custom: 'Custom work',
    other: 'Other'
  };
  return map[cat] || cat || 'Other';
}

function statusBadge(status) {
  const s = status || 'open';
  return `<span class="ticket-status ticket-status-${s}">${s}</span>`;
}

function formatTicketDate(iso) {
  try {
    return new Date(iso).toLocaleString();
  } catch (e) {
    return iso;
  }
}

function initTicketSystem() {
  const form = document.getElementById('ticketForm');
  form?.addEventListener('submit', onTicketSubmit);
  document.getElementById('refreshMyTicketsBtn')?.addEventListener('click', renderMyTickets);
  document.getElementById('ticketModalClose')?.addEventListener('click', closeTicketModal);
  document.getElementById('ticketModalOverlay')?.addEventListener('click', closeTicketModal);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('ticketModal')?.classList.contains('open')) {
      closeTicketModal();
    }
  });
  renderMyTickets();
}

async function onTicketSubmit(e) {
  e.preventDefault();
  const btn = document.getElementById('ticketSubmitBtn');
  const success = document.getElementById('ticketFormSuccess');

  const ticket = {
    id: generateTicketId(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'open',
    name: document.getElementById('ticketName').value.trim(),
    contact: document.getElementById('ticketContact').value.trim(),
    category: document.getElementById('ticketCategory').value,
    product: document.getElementById('ticketProduct').value.trim(),
    subject: document.getElementById('ticketSubject').value.trim(),
    message: document.getElementById('ticketMessage').value.trim(),
    staffNote: '',
    replies: []
  };

  if (!ticket.name || !ticket.contact || !ticket.subject || !ticket.message) {
    alert('Please fill in all required fields.');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';
  }

  const tickets = loadAllTickets();
  tickets.unshift(ticket);
  saveAllTickets(tickets);

  const myIds = loadMyTicketIds();
  if (!myIds.includes(ticket.id)) {
    myIds.unshift(ticket.id);
    saveMyTicketIds(myIds);
  }

  // Optional Discord webhook
  let webhookOk = false;
  if (siteSettings.ticketWebhook) {
    try {
      webhookOk = await sendTicketToDiscord(ticket);
    } catch (err) {
      console.warn('Webhook failed', err);
    }
  }

  document.getElementById('ticketForm')?.reset();
  renderMyTickets();

  if (success) {
    success.style.display = 'block';
    success.innerHTML = `<i class="fa-solid fa-circle-check"></i> Ticket <strong>${ticket.id}</strong> submitted${webhookOk ? ' and sent to staff Discord' : ''}.`;
    setTimeout(() => { success.style.display = 'none'; }, 8000);
  }
  unlockAchievement('ticket', 'Support Scout', 'Submitted your first support ticket');

  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Ticket';
  }
}

async function sendTicketToDiscord(ticket) {
  const url = siteSettings.ticketWebhook;
  if (!url) return false;

  const embed = {
    title: `New Ticket · ${ticket.id}`,
    color: 0x00f0ff,
    fields: [
      { name: 'Subject', value: ticket.subject.slice(0, 1024) },
      { name: 'Category', value: categoryLabel(ticket.category), inline: true },
      { name: 'Product', value: ticket.product || '—', inline: true },
      { name: 'From', value: `${ticket.name}\n${ticket.contact}` },
      { name: 'Message', value: ticket.message.slice(0, 1024) }
    ],
    timestamp: ticket.createdAt,
    footer: { text: 'Aegis Support Desk' }
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: '🎫 New support ticket',
      embeds: [embed]
    })
  });
  return res.ok;
}

function renderMyTickets() {
  const el = document.getElementById('myTicketsList');
  if (!el) return;

  const myIds = loadMyTicketIds();
  const all = loadAllTickets();
  const mine = myIds.map(id => all.find(t => t.id === id)).filter(Boolean);

  if (!mine.length) {
    el.innerHTML = '<p class="staff-muted">No tickets yet. Submit one on the left.</p>';
    return;
  }

  el.innerHTML = mine.map(t => `
    <button type="button" class="ticket-row" data-ticket-id="${t.id}">
      <div class="ticket-row-top">
        <strong>${t.id}</strong>
        ${statusBadge(t.status)}
      </div>
      <div class="ticket-row-subject">${escapeHtml(t.subject)}</div>
      <div class="ticket-row-meta">${categoryLabel(t.category)} · ${formatTicketDate(t.createdAt)}</div>
    </button>
  `).join('');

  el.querySelectorAll('.ticket-row').forEach(btn => {
    btn.addEventListener('click', () => openTicketModal(btn.dataset.ticketId, false));
  });
}

function renderStaffTickets() {
  const el = document.getElementById('staffTicketsList');
  if (!el) return;

  const filter = document.getElementById('staffTicketFilter')?.value || 'all';
  let tickets = loadAllTickets();
  if (filter !== 'all') tickets = tickets.filter(t => t.status === filter);

  if (!tickets.length) {
    el.innerHTML = '<p class="staff-muted">No tickets in this browser yet. Configure a Discord webhook so live tickets reach your team.</p>';
    return;
  }

  el.innerHTML = tickets.map(t => `
    <div class="staff-ticket-row">
      <div class="staff-ticket-main">
        <div class="ticket-row-top">
          <strong>${t.id}</strong>
          ${statusBadge(t.status)}
        </div>
        <div class="ticket-row-subject">${escapeHtml(t.subject)}</div>
        <div class="ticket-row-meta">${escapeHtml(t.name)} · ${categoryLabel(t.category)} · ${formatTicketDate(t.createdAt)}</div>
      </div>
      <div class="staff-ticket-actions">
        <button type="button" class="btn btn-secondary btn-sm" data-view="${t.id}">View</button>
        <select data-status-for="${t.id}" class="staff-status-select">
          <option value="open" ${t.status === 'open' ? 'selected' : ''}>Open</option>
          <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="resolved" ${t.status === 'resolved' ? 'selected' : ''}>Resolved</option>
          <option value="closed" ${t.status === 'closed' ? 'selected' : ''}>Closed</option>
        </select>
      </div>
    </div>
  `).join('');

  el.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => openTicketModal(btn.dataset.view, true));
  });
  el.querySelectorAll('[data-status-for]').forEach(sel => {
    sel.addEventListener('change', () => {
      updateTicketStatus(sel.dataset.statusFor, sel.value);
    });
  });
}

function updateTicketStatus(id, status) {
  const tickets = loadAllTickets();
  const t = tickets.find(x => x.id === id);
  if (!t) return;
  t.status = status;
  t.updatedAt = new Date().toISOString();
  saveAllTickets(tickets);
  renderMyTickets();
  renderStaffTickets();
}

function updateTicketStaffNote(id, note) {
  const tickets = loadAllTickets();
  const t = tickets.find(x => x.id === id);
  if (!t) return;
  t.staffNote = note;
  t.updatedAt = new Date().toISOString();
  saveAllTickets(tickets);
}

function openTicketModal(id, isStaff) {
  const tickets = loadAllTickets();
  const t = tickets.find(x => x.id === id);
  if (!t) return;

  const body = document.getElementById('ticketModalBody');
  const modal = document.getElementById('ticketModal');
  const overlay = document.getElementById('ticketModalOverlay');
  if (!body || !modal || !overlay) return;

  body.innerHTML = `
    <div class="ticket-detail-head">
      <div>
        <div class="ticket-detail-id">${t.id} ${statusBadge(t.status)}</div>
        <h3>${escapeHtml(t.subject)}</h3>
      </div>
    </div>
    <div class="ticket-detail-meta">
      <div><span>From</span><strong>${escapeHtml(t.name)}</strong></div>
      <div><span>Contact</span><strong>${escapeHtml(t.contact)}</strong></div>
      <div><span>Category</span><strong>${categoryLabel(t.category)}</strong></div>
      <div><span>Product</span><strong>${escapeHtml(t.product || '—')}</strong></div>
      <div><span>Created</span><strong>${formatTicketDate(t.createdAt)}</strong></div>
      <div><span>Updated</span><strong>${formatTicketDate(t.updatedAt)}</strong></div>
    </div>
    <div class="ticket-detail-message">
      <h4>Message</h4>
      <p>${escapeHtml(t.message).replace(/\n/g, '<br>')}</p>
    </div>
    ${isStaff ? `
      <div class="ticket-staff-note">
        <h4>Staff note</h4>
        <textarea id="ticketStaffNoteInput" rows="3" placeholder="Internal note...">${escapeHtml(t.staffNote || '')}</textarea>
        <div class="ticket-staff-note-actions">
          <select id="ticketDetailStatus">
            <option value="open" ${t.status === 'open' ? 'selected' : ''}>Open</option>
            <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>Pending</option>
            <option value="resolved" ${t.status === 'resolved' ? 'selected' : ''}>Resolved</option>
            <option value="closed" ${t.status === 'closed' ? 'selected' : ''}>Closed</option>
          </select>
          <button type="button" class="btn btn-primary" id="saveTicketStaffBtn"><i class="fa-solid fa-floppy-disk"></i> Save</button>
        </div>
      </div>
    ` : (t.staffNote ? `
      <div class="ticket-staff-note public-note">
        <h4>Staff reply / note</h4>
        <p>${escapeHtml(t.staffNote).replace(/\n/g, '<br>')}</p>
      </div>
    ` : '')}
  `;

  modal.classList.add('open');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  if (isStaff) {
    document.getElementById('saveTicketStaffBtn')?.addEventListener('click', () => {
      const note = document.getElementById('ticketStaffNoteInput')?.value || '';
      const status = document.getElementById('ticketDetailStatus')?.value || t.status;
      updateTicketStaffNote(t.id, note);
      updateTicketStatus(t.id, status);
      openTicketModal(t.id, true);
      alert('Ticket updated.');
    });
  }
}

function closeTicketModal() {
  document.getElementById('ticketModal')?.classList.remove('open');
  document.getElementById('ticketModalOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.openTicketModal = openTicketModal;

/* ========== EXTRA FEATURES PACK ========== */
function initExtraFeatures() {
  document.getElementById('docsSearch')?.addEventListener('input', (e) => {
    renderDocs(e.target.value);
  });
  // Welcome achievement
  setTimeout(() => unlockAchievement('welcome', 'Welcome Aboard', 'Opened the Aegis store'), 1200);
}

/* --- Recently viewed --- */
function trackRecentlyViewed(pkg) {
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem('aegis-recent') || '[]'); } catch { recent = []; }
  recent = recent.filter(r => Number(r.id) !== Number(pkg.id));
  recent.unshift({
    id: pkg.id,
    name: pkg.name,
    price: pkg.total_price,
    image: pkg.image || (pkg.media && pkg.media[0]?.url) || '',
    category: pkg.category?.name || 'Script'
  });
  recent = recent.slice(0, 8);
  localStorage.setItem('aegis-recent', JSON.stringify(recent));
  renderRecentlyViewed();
}

function renderRecentlyViewed() {
  const wrap = document.getElementById('recentlyViewedWrap');
  const grid = document.getElementById('recentlyViewedGrid');
  if (!wrap || !grid) return;
  let recent = [];
  try { recent = JSON.parse(localStorage.getItem('aegis-recent') || '[]'); } catch { recent = []; }
  if (!recent.length) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = 'block';
  grid.innerHTML = recent.map(r => `
    <button type="button" class="recent-card" data-id="${r.id}">
      ${r.image ? `<img src="${r.image}" alt="" loading="lazy" />` : `<div class="recent-ph"><i class="fa-solid fa-code"></i></div>`}
      <div class="recent-meta">
        <strong>${escapeHtml(r.name)}</strong>
        <span>${escapeHtml(r.category)} · ${r.price === 0 ? 'FREE' : formatPrice(r.price)}</span>
      </div>
    </button>
  `).join('');
  grid.querySelectorAll('.recent-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      if (allPackages.find(p => Number(p.id) === id)) openProductDetail(id);
      else document.getElementById('store')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

/* --- Customer wall --- */
function renderCustomerWall() {
  const grid = document.getElementById('customersGrid');
  if (!grid) return;
  const customers = siteSettings.customers || [
    { name: 'Nova Roleplay', tag: 'QBCore', blurb: 'Full city economy stack' },
    { name: 'Aether RP', tag: 'QBX', blurb: 'High-pop serious RP' },
    { name: 'Horizon Framework', tag: 'ESX', blurb: 'Custom framework hybrid' },
    { name: 'Pulse Networks', tag: 'Multi', blurb: 'Network of 4 servers' }
  ];
  if (!customers.length) {
    grid.innerHTML = '<p class="staff-muted" style="text-align:center;grid-column:1/-1;">Customer wall is empty. Add entries in settings.json → customers.</p>';
    return;
  }
  grid.innerHTML = customers.map(c => `
    <div class="customer-card reveal">
      <div class="customer-avatar">${escapeHtml((c.name || '?').slice(0, 1).toUpperCase())}</div>
      <div>
        <h4>${escapeHtml(c.name || 'Server')}</h4>
        <span class="customer-tag">${escapeHtml(c.tag || 'FiveM')}</span>
        <p>${escapeHtml(c.blurb || '')}</p>
      </div>
    </div>
  `).join('');
  requestAnimationFrame(() => {
    grid.querySelectorAll('.reveal').forEach((el, i) => setTimeout(() => el.classList.add('visible'), i * 80));
  });
}

/* --- Knowledge base --- */
function defaultDocs() {
  return [
    { title: 'Installing a script', body: 'Download from Keymaster after purchase, drop the resource into your resources folder, ensure it in server.cfg, then restart the resource or server.', tags: 'install setup keymaster' },
    { title: 'Framework compatibility', body: 'Most Aegis scripts support QBCore, ESX, and QBX. Check the product requirements list and config for framework toggles.', tags: 'qb esx qbx framework' },
    { title: 'OneSync & performance', body: 'OneSync Infinity is recommended. Keep idle resmon low by following the config defaults and avoiding duplicate loops in other resources.', tags: 'onesync performance resmon' },
    { title: 'Common errors', body: 'Missing dependencies, wrong framework bridge, or outdated artifacts cause most issues. Update artifacts, verify dependencies, then check the F8 console.', tags: 'errors fix troubleshoot' },
    { title: 'Refunds & support', body: 'Open a ticket on this site or Discord with your Tebex transaction ID, server framework, and a short description of the issue.', tags: 'support refund ticket' },
    { title: 'Updating scripts', body: 'Back up your config, replace the resource files, re-apply your config values, then restart. Never overwrite configs blindly.', tags: 'update upgrade' }
  ];
}

function renderDocs(query = '') {
  const grid = document.getElementById('docsGrid');
  if (!grid) return;
  const docs = siteSettings.docs && siteSettings.docs.length ? siteSettings.docs : defaultDocs();
  const q = (query || '').toLowerCase().trim();
  const filtered = !q ? docs : docs.filter(d =>
    (d.title || '').toLowerCase().includes(q) ||
    (d.body || '').toLowerCase().includes(q) ||
    (d.tags || '').toLowerCase().includes(q)
  );
  if (!filtered.length) {
    grid.innerHTML = '<p class="staff-muted" style="grid-column:1/-1;text-align:center;">No docs matched your search.</p>';
    return;
  }
  grid.innerHTML = filtered.map(d => `
    <article class="doc-card">
      <h3>${escapeHtml(d.title)}</h3>
      <p>${escapeHtml(d.body)}</p>
    </article>
  `).join('');
}

/* --- Status page --- */
async function checkSystemStatus() {
  const setStatus = (key, state, detail) => {
    const card = document.querySelector(`.status-card[data-status="${key}"]`);
    if (!card) return;
    card.dataset.state = state;
    const p = card.querySelector('.status-detail');
    if (p) p.textContent = detail;
  };

  setStatus('site', 'ok', 'Online');

  try {
    const res = await fetch(`${API_BASE}/packages`, { method: 'GET' });
    if (res.ok) setStatus('tebex', 'ok', 'API reachable');
    else setStatus('tebex', 'warn', `HTTP ${res.status}`);
  } catch {
    setStatus('tebex', 'down', 'Unreachable');
  }

  try {
    const res = await fetch('settings.json?t=' + Date.now(), { cache: 'no-store' });
    if (res.ok) setStatus('settings', 'ok', 'settings.json loaded');
    else setStatus('settings', 'warn', 'No shared settings.json (local only)');
  } catch {
    setStatus('settings', 'warn', 'Local settings only');
  }

  const discord = getDiscordUrl();
  setStatus('discord', 'ok', discord.replace('https://', ''));

  const el = document.getElementById('statusUpdated');
  if (el) el.textContent = 'Last checked ' + new Date().toLocaleTimeString();
}

/* --- Achievements --- */
function unlockAchievement(id, title, detail) {
  let unlocked = {};
  try { unlocked = JSON.parse(localStorage.getItem('aegis-achievements') || '{}'); } catch { unlocked = {}; }
  if (unlocked[id]) return;
  unlocked[id] = { title, detail, at: Date.now() };
  localStorage.setItem('aegis-achievements', JSON.stringify(unlocked));
  showAchievementToast(title, detail);
}

function showAchievementToast(title, detail) {
  const el = document.getElementById('achievementToast');
  if (!el) return;
  el.innerHTML = `
    <div class="ach-icon"><i class="fa-solid fa-trophy"></i></div>
    <div>
      <strong>Achievement unlocked</strong>
      <span class="ach-title">${escapeHtml(title)}</span>
      <span class="ach-detail">${escapeHtml(detail)}</span>
    </div>
  `;
  el.classList.add('show');
  clearTimeout(showAchievementToast._t);
  showAchievementToast._t = setTimeout(() => el.classList.remove('show'), 4200);
}

/* Ticket achievement hook */
const _origInitTicket = typeof initTicketSystem === 'function' ? initTicketSystem : null;
