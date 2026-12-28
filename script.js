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
let wishlist = JSON.parse(localStorage.getItem('aegis-wishlist') || '[]');
let reviews = JSON.parse(localStorage.getItem('aegis-reviews') || '{}'); // { [packageId]: Review[] }
let siteSettings = JSON.parse(localStorage.getItem('aegis-settings') || '{}');
let currentReviewRating = 0;
let partnersExpanded = false;
const PARTNERS_VISIBLE = 4;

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
// The login is kept in localStorage and only removed when the user logs out.
let cfxAuth = null;
try { cfxAuth = JSON.parse(localStorage.getItem('aegis-cfx-auth') || 'null'); } catch (e) { cfxAuth = null; }

function saveCfxAuth() {
  try { localStorage.setItem('aegis-cfx-auth', JSON.stringify(cfxAuth)); } catch (e) { /* storage unavailable */ }
}

// Only called when the user logs out on purpose
function clearCfxAuth() {
  cfxAuth = null;
  try {
    localStorage.removeItem('aegis-cfx-auth');
    localStorage.removeItem('aegis-pending-basket');
    localStorage.removeItem('aegis-pending-cart');
  } catch (e) { /* ignore */ }
}

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initNav();
  initCartUI();
  initWishlistUI();
  initProductModal();
  initStaffPanel();
  initStoreControls();
  initFAQ();
  initTicketSystem();
  initCfxAuth();
  initScrollReveal();
  initNextLevelFX();
  initReviewForm();
  initLanguageSwitcher();
  initSocialProof();
  initChristmas();
  // Load shared settings.json so maintenance (and other public flags) match on every device
  await loadSharedSettings();
  applySiteSettings();
  initDiscordGate();
  renderPartners();
  loadProducts();
  handleAuthReturn();
});

/* ========== CHRISTMAS SANTA ========== */
function initChristmas() {
  const wrap = document.getElementById('xmasSanta');
  if (!wrap) return;

  // Staff can disable site-wide via settings.json
  if (siteSettings && siteSettings.santaDisabled) {
    wrap.classList.add('xmas-hidden');
    return;
  }

  try {
    if (localStorage.getItem('aegis-hide-santa') === '1') {
      wrap.classList.add('xmas-hidden');
      return;
    }
  } catch (e) {}

  document.getElementById('xmasSantaClose')?.addEventListener('click', () => {
    wrap.classList.add('xmas-hidden');
    try { localStorage.setItem('aegis-hide-santa', '1'); } catch (e) {}
  });

  // Light snowfall
  const snow = document.getElementById('xmasSnow');
  if (snow && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const count = window.innerWidth < 700 ? 18 : 36;
    for (let i = 0; i < count; i++) {
      const flake = document.createElement('span');
      flake.className = 'xmas-flake';
      flake.textContent = Math.random() > 0.5 ? '❄' : '❅';
      flake.style.left = Math.random() * 100 + 'vw';
      flake.style.fontSize = (8 + Math.random() * 14) + 'px';
      flake.style.animationDuration = (8 + Math.random() * 14) + 's';
      flake.style.animationDelay = (-Math.random() * 12) + 's';
      flake.style.opacity = String(0.35 + Math.random() * 0.5);
      snow.appendChild(flake);
    }
  }
}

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

  const hoverSelector = 'a, button, .product-card, .feature-card, .partner-card, .btn, .nav-link, .staff-btn, .wishlist-heart, input, select, textarea, [role="button"]';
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
  return !!(cfxAuth && (cfxAuth.username || cfxAuth.usernameId || cfxAuth.basketIdent));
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
  const kmBtn = document.getElementById('keymasterNavBtn');
  if (kmBtn) kmBtn.hidden = !isLoggedIn();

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
      clearCfxAuth();
      updateLoginUI();
    }
    return;
  }

  await beginCfxAuthRedirect();
}

// Creates a fresh Tebex basket and sends the user to Cfx.re to authorise it.
// Used for the first login, and to quietly refresh the basket for a user who is already logged in.
async function beginCfxAuthRedirect() {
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
              usernameId: basket.username_id || null,
              basketUsed: false
            };
            saveCfxAuth();
            localStorage.removeItem('aegis-pending-basket');
            try { sessionStorage.setItem('aegis-just-reauthed', String(Date.now())); } catch (e) {}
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
      // An existing login is left untouched
      if (!isLoggedIn()) {
        alert('Cfx.re login did not complete. Please try again (open the browser console with F12 for details).');
      }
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

/* ========== DISCORD MEMBERSHIP GATE ==========
   Soft gate: user must open the invite and confirm they joined.
   True API verification needs a Discord bot backend. */
function isDiscordRequired() {
  // Default ON; staff can set discordRequired: false in settings.json / staff panel
  if (siteSettings && typeof siteSettings.discordRequired === 'boolean') {
    return siteSettings.discordRequired;
  }
  return true;
}

function hasJoinedDiscord() {
  try { return localStorage.getItem('aegis-discord-joined') === '1'; } catch (e) { return false; }
}

function setJoinedDiscord(v) {
  try {
    if (v) localStorage.setItem('aegis-discord-joined', '1');
    else localStorage.removeItem('aegis-discord-joined');
  } catch (e) {}
  updateDiscordGateUI();
}

function openDiscordGate() {
  const modal = document.getElementById('discordGateModal');
  const overlay = document.getElementById('discordGateOverlay');
  const joinBtn = document.getElementById('discordGateJoinBtn');
  if (joinBtn) joinBtn.href = getDiscordUrl();
  if (modal) { modal.hidden = false; modal.classList.add('open'); }
  if (overlay) { overlay.hidden = false; overlay.classList.add('open'); }
  document.body.style.overflow = 'hidden';
}

function closeDiscordGate() {
  const modal = document.getElementById('discordGateModal');
  const overlay = document.getElementById('discordGateOverlay');
  if (modal) { modal.classList.remove('open'); modal.hidden = true; }
  if (overlay) { overlay.classList.remove('open'); overlay.hidden = true; }
  document.body.style.overflow = '';
}

function requireDiscord(actionName = 'purchase') {
  if (!isDiscordRequired()) return true;
  if (hasJoinedDiscord()) return true;
  openDiscordGate();
  return false;
}

function initDiscordGate() {
  document.getElementById('discordGateClose')?.addEventListener('click', closeDiscordGate);
  document.getElementById('discordGateOverlay')?.addEventListener('click', closeDiscordGate);
  document.getElementById('discordGateConfirmBtn')?.addEventListener('click', () => {
    setJoinedDiscord(true);
    closeDiscordGate();
    // Friendly confirmation
    try {
      const toast = document.createElement('div');
      toast.className = 'discord-gate-toast';
      toast.innerHTML = '<i class="fa-brands fa-discord"></i> Discord verified — you can purchase now';
      document.body.appendChild(toast);
      requestAnimationFrame(() => toast.classList.add('show'));
      setTimeout(() => { toast.classList.remove('show'); setTimeout(() => toast.remove(), 300); }, 2600);
    } catch (e) {}
  });
  document.getElementById('discordGateJoinBtn')?.addEventListener('click', () => {
    // Mark that they at least opened the invite (still need confirm)
    try { sessionStorage.setItem('aegis-discord-invite-opened', '1'); } catch (e) {}
  });
  updateDiscordGateUI();
}

function updateDiscordGateUI() {
  // Optional badge on cart / checkout when not joined
  const checkoutBtn = document.getElementById('checkoutBtn');
  if (!checkoutBtn) return;
  if (isDiscordRequired() && !hasJoinedDiscord()) {
    checkoutBtn.dataset.discordLock = '1';
  } else {
    delete checkoutBtn.dataset.discordLock;
  }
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
    });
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

  // Mobile menu overlay (created once)
  let navScrim = document.getElementById('navScrim');
  if (!navScrim) {
    navScrim = document.createElement('div');
    navScrim.id = 'navScrim';
    navScrim.className = 'nav-scrim';
    document.body.appendChild(navScrim);
  }
  const closeMobileNav = () => {
    navLinks?.classList.remove('open');
    mobileToggle?.classList.remove('open');
    navScrim.classList.remove('open');
    document.body.classList.remove('nav-open');
    // keep themes in drawer while on mobile; only restoreThemes on desktop resize
  };
  const openMobileNav = () => {
    navLinks?.classList.add('open');
    mobileToggle?.classList.add('open');
    navScrim.classList.add('open');
    document.body.classList.add('nav-open');
    // Park theme switcher inside the drawer for phones
    const themes = document.querySelector('.nav-actions .theme-switcher');
    if (themes && navLinks && !navLinks.querySelector('.theme-switcher')) {
      const label = document.createElement('div');
      label.className = 'mobile-drawer-label';
      label.textContent = 'Theme';
      navLinks.appendChild(label);
      navLinks.appendChild(themes);
      themes.classList.add('mobile-in-drawer');
    }
  };
  const restoreThemes = () => {
    const themes = document.querySelector('.nav-links .theme-switcher');
    const actions = document.querySelector('.nav-actions');
    if (themes && actions) {
      themes.classList.remove('mobile-in-drawer');
      actions.insertBefore(themes, actions.querySelector('.mobile-toggle') || null);
      document.querySelector('.mobile-drawer-label')?.remove();
    }
  };
  // On resize back to desktop, restore
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) {
      closeMobileNav();
      restoreThemes();
    }
  });
  mobileToggle?.addEventListener('click', () => {
    if (navLinks?.classList.contains('open')) closeMobileNav();
    else openMobileNav();
  });
  navScrim.addEventListener('click', closeMobileNav);
  navLinks?.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', closeMobileNav);
  });
}

/* ========== SITE SETTINGS / PROMO ========== */
// Aegis Development Discord (invite: discord.gg/JWvzgqJDh5)
const DEFAULT_DISCORD_SERVER_ID = '1555735676807544832';
const DEFAULT_DISCORD_URL = 'https://discord.gg/JWvzgqJDh5';

function getDiscordServerId() {
  const id = String(siteSettings.discordServerId || DEFAULT_DISCORD_SERVER_ID || '').trim();
  return /^\d{15,25}$/.test(id) ? id : DEFAULT_DISCORD_SERVER_ID;
}

function updateDiscordWidget() {
  const frame = document.getElementById('discordWidget');
  const fallback = document.getElementById('discordWidgetFallback');
  if (!frame || !fallback) return;
  const id = getDiscordServerId();
  if (id) {
    const src = 'https://discord.com/widget?id=' + encodeURIComponent(id) + '&theme=dark';
    if (frame.getAttribute('src') !== src) frame.setAttribute('src', src);
    frame.hidden = false;
    fallback.hidden = true;
  } else {
    frame.hidden = true;
    fallback.hidden = false;
  }
}

function getDiscordUrl() {
  return siteSettings.discordUrl || DEFAULT_DISCORD_URL;
}
function getTebexBase() {
  const base = (siteSettings.tebexUrl || 'https://nz-roleplay.tebex.io/').replace(/\/?$/, '/');
  return base;
}

// Live Tebex sales (public Headless API)
let tebexSales = [];

async function loadSales() {
  try {
    const res = await fetch(`${API_BASE}/sales`);
    if (!res.ok) return;
    const json = await res.json();
    tebexSales = Array.isArray(json.data) ? json.data : [];
    applySiteSettings();
  } catch (e) {
    console.warn('Could not load Tebex sales', e);
  }
}

// Builds banner text from all active Tebex sales
let promoDismissed = false;

function getSaleText() {
  if (!tebexSales.length) return '';

  const parts = tebexSales.map(s => {
    const name = (s.name || 'Sale').trim();
    let extra = '';
    if (s.discount && s.discount.type === 'percentage' && s.discount.percentage != null) {
      extra = ` ${s.discount.percentage}% Off`;
    } else if (s.discount && s.discount.type === 'amount' && s.discount.amount != null) {
      extra = ` $${s.discount.amount} Off`;
    }
    return `${name}${extra}`;
  });

  return parts.join('   •   ');
}

// Keeps the fixed navbar underneath the banner instead of on top of it
function placeNavbar() {
  const banner = document.getElementById('promoBanner');
  const nav = document.getElementById('navbar');
  if (banner && nav) nav.style.top = Math.max(0, banner.getBoundingClientRect().bottom) + 'px';
}
window.addEventListener('scroll', placeNavbar, { passive: true });
window.addEventListener('resize', placeNavbar);

function applySiteSettings() {
  const banner = document.getElementById('promoBanner');
  const text1 = document.getElementById('promoText');
  const text2 = document.getElementById('promoText2');
  const codeWrap1 = document.getElementById('promoCodeWrap');
  const codeWrap2 = document.getElementById('promoCodeWrap2');
  const code1 = document.getElementById('promoCode');
  const code2 = document.getElementById('promoCode2');

  // A Tebex sale takes over the banner; your manual promo returns when it ends
  const saleText = getSaleText();
  const message = saleText || (siteSettings.promoActive ? siteSettings.promoText : '');

  if (message && !promoDismissed) {
    text1.textContent = message;
    text2.textContent = message;

    if (!saleText && siteSettings.promoCode) {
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

  placeNavbar();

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

  // Massive Santa (staff can disable site-wide)
  const santaWrap = document.getElementById('xmasSanta');
  if (santaWrap) {
    if (siteSettings.santaDisabled) santaWrap.classList.add('xmas-hidden');
    else if (!localStorage.getItem('aegis-hide-santa')) santaWrap.classList.remove('xmas-hidden');
  }
  document.querySelectorAll('.epic-xmas-lights, .epic-xmas-blizzard').forEach(el => {
    el.style.display = siteSettings.santaDisabled ? 'none' : '';
  });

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

  updateDiscordWidget();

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
      promoDismissed = true;
      banner.style.display = 'none';
      placeNavbar();
    });
  }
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
  set('discordUrlInput', siteSettings.discordUrl || DEFAULT_DISCORD_URL);
  set('discordServerIdInput', siteSettings.discordServerId || DEFAULT_DISCORD_SERVER_ID);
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
    dashEl.style.display = 'flex';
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
      document.getElementById('staffDashboard').style.display = 'flex';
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
    siteSettings.discordServerId = (document.getElementById('discordServerIdInput')?.value || '').trim();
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

  document.getElementById('staffToggleSanta')?.addEventListener('click', () => {
    siteSettings.santaDisabled = !siteSettings.santaDisabled;
    saveSettings({ shared: true });
    const wrap = document.getElementById('xmasSanta');
    if (wrap) wrap.classList.toggle('xmas-hidden', !!siteSettings.santaDisabled);
    // Also hide extra Xmas lights/blizzard if present
    document.querySelectorAll('.epic-xmas-lights, .epic-xmas-blizzard').forEach(el => {
      el.style.display = siteSettings.santaDisabled ? 'none' : '';
    });
    fillStaffForm();
    alert(
      (siteSettings.santaDisabled ? 'Massive Santa OFF' : 'Massive Santa ON') +
      '\n\nsettings.json was downloaded — upload it next to index.html so everyone sees the change.'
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
    clearCfxAuth();
    updateLoginUI();
    alert('Cfx session cleared.');
  });

  // Coupon manager
  function renderStaffCoupons() {
    const list = document.getElementById('staffCouponList');
    if (!list) return;
    const coupons = loadCoupons();
    if (!coupons.length) {
      list.innerHTML = '<p class="staff-muted">No discount codes yet.</p>';
      return;
    }
    list.innerHTML = coupons.map((c, i) => `
      <div class="staff-coupon-item">
        <strong>${escapeHtml(c.code)}</strong>
        ${c.percent ? c.percent + '% off' : formatPrice(c.amount || 0) + ' off'}
        ${c.active ? '' : ' <em>(disabled)</em>'}
        <button type="button" class="btn btn-secondary btn-sm" style="margin-left:8px;" data-coupon-i="${i}">Remove</button>
      </div>`).join('');
    list.querySelectorAll('[data-coupon-i]').forEach(btn => {
      btn.addEventListener('click', () => {
        const arr = loadCoupons();
        arr.splice(Number(btn.dataset.couponI), 1);
        saveCoupons(arr);
        renderStaffCoupons();
      });
    });
  }
  document.getElementById('addCouponBtn')?.addEventListener('click', () => {
    const code = (document.getElementById('couponCodeInput')?.value || '').trim().toUpperCase();
    const percent = Number(document.getElementById('couponPercentInput')?.value) || 0;
    const amount = Number(document.getElementById('couponAmountInput')?.value) || 0;
    if (!code) { alert('Enter a code'); return; }
    if (!percent && !amount) { alert('Enter % or fixed amount'); return; }
    const arr = loadCoupons();
    arr.push({ code, percent: percent || null, amount: amount || null, active: true, uses: 0 });
    saveCoupons(arr);
    document.getElementById('couponCodeInput').value = '';
    document.getElementById('couponPercentInput').value = '';
    document.getElementById('couponAmountInput').value = '';
    renderStaffCoupons();
  });
  renderStaffCoupons();

  // Customer lookup
  document.getElementById('customerLookupBtn')?.addEventListener('click', () => {
    const q = document.getElementById('customerLookupInput')?.value || '';
    const results = staffCustomerLookup(q);
    const el = document.getElementById('staffLookupResults');
    if (!el) return;
    if (!results.length) {
      el.innerHTML = '<p class="staff-muted">No matches.</p>';
      return;
    }
    el.innerHTML = results.map(r => `
      <div class="staff-lookup-item">
        <strong>[${r.type}] ${escapeHtml(r.title)}</strong>
        <div class="staff-lookup-meta">${escapeHtml(r.meta)}</div>
      </div>`).join('');
  });
  document.getElementById('customerLookupInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('customerLookupBtn')?.click();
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
    applySiteSettings(); // show or hide the sale banner
    loadSales(); // then swap in the sale names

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
    if (typeof updateWishlistUI === 'function') updateWishlistUI();
  } catch (err) {
    console.error(err);
    loading.style.display = 'none';
    if (!allPackages.length) error.style.display = 'block';
  }
}

function filterProducts(category, search = '') {
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.category === category));
  let filtered = allPackages;
  if (category !== 'all') filtered = filtered.filter(p => p.category?.name === category);
  if (search.trim()) {
    const q = search.toLowerCase();
    filtered = filtered.filter(p => p.name.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q));
  }
  renderProducts(filtered);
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
    const hasDiscount = pkg.discount > 0 && pkg.total_price > 0;
    const isFeatured = featuredId && Number(pkg.id) === featuredId;
    let discountPct = 0;
    if (hasDiscount) {
      const original = pkg.total_price + pkg.discount;
      discountPct = Math.round((pkg.discount / original) * 100);
    }
    const originalPrice = hasDiscount ? pkg.total_price + pkg.discount : pkg.total_price;
    const saveAmount = hasDiscount ? pkg.discount : 0;
    const priceHtml = hasDiscount
      ? `<span class="original">${formatPrice(originalPrice)}</span><span class="sale-price">${formatPrice(pkg.total_price)}</span><span class="save-amount">Save ${formatPrice(saveAmount)}</span>`
      : formatPrice(pkg.total_price);

    const image = pkg.image || (pkg.media && pkg.media[0]?.url);
    const desc = (pkg.description || '').replace(/<[^>]*>/g, '').slice(0, 110);
    const cat = pkg.category?.name || 'Script';

    const inWish = isInWishlist(pkg.id);
    const rating = getPackageRating(pkg.id);
    const ratingHtml = rating.count > 0
      ? `<div class="product-rating-inline"><span class="stars">${'★'.repeat(Math.round(rating.avg))}${'☆'.repeat(5 - Math.round(rating.avg))}</span><span class="rating-count">(${rating.count})</span></div>`
      : '';

    return `
      <div class="product-card reveal${isFeatured ? ' featured' : ''}" data-package-id="${pkg.id}" role="button" tabindex="0" title="View details">
        ${isFeatured ? '<div class="featured-badge">FEATURED</div>' : ''}
        ${hasDiscount ? `<div class="sale-badge">SALE ${discountPct}% OFF</div>` : ''}
        <button class="wishlist-heart${inWish ? ' active' : ''}" data-wish-id="${pkg.id}" title="${inWish ? 'Remove from wishlist' : 'Add to wishlist'}" onclick="event.stopPropagation(); toggleWishlist(${pkg.id})">
          <i class="fa-solid fa-heart"></i>
        </button>
        ${image 
          ? `<img src="${image}" alt="${pkg.name}" class="product-image" loading="lazy" />`
          : `<div class="product-image-placeholder"><i class="fa-solid fa-code"></i></div>`}
        <span class="product-view-hint"><i class="fa-solid fa-expand"></i> View details</span>
        <div class="product-body">
          <div class="product-category">${cat}</div>
          <h3>${pkg.name}</h3>
          <p class="product-desc">${desc || 'Premium FiveM resource'}</p>
          ${ratingHtml}
          <div class="product-footer">
            <span class="product-price ${isFree ? 'free' : ''}">${priceHtml}</span>
            <div class="product-actions">
              <button class="btn btn-primary btn-buy" onclick="event.stopPropagation(); addToCart(${pkg.id})">
                <i class="fa-solid fa-cart-plus"></i> Add
              </button>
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

  const isFree = pkg.total_price === 0;
  const hasDiscount = pkg.discount > 0 && pkg.total_price > 0;
  const originalPrice = hasDiscount ? pkg.total_price + pkg.discount : pkg.total_price;
  const saveAmount = hasDiscount ? pkg.discount : 0;
  const priceHtml = hasDiscount
    ? `<span class="original">${formatPrice(originalPrice)}</span> <span class="sale-price">${formatPrice(pkg.total_price)}</span> <span class="save-amount">Save ${formatPrice(saveAmount)}</span>`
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
  document.getElementById('productModalDesc').innerHTML = descHtml + renderDependencyInfo(pkg);
  const inWish = isInWishlist(pkg.id);
  document.getElementById('productModalActions').innerHTML = `
    <button class="btn btn-primary btn-lg" onclick="addToCart(${pkg.id}); closeProductDetail();">
      <i class="fa-solid fa-cart-plus"></i> ${t('addToCart')}
    </button>
    <button type="button" class="btn btn-secondary btn-lg wishlist-toggle-btn${inWish ? ' active' : ''}" data-wish-pkg="${pkg.id}">
      <i class="fa-solid fa-heart"></i> ${inWish ? 'In Wishlist' : 'Wishlist'}
    </button>
  `;
  document.querySelector('#productModalActions .wishlist-toggle-btn')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const id = Number(btn.dataset.wishPkg);
    toggleWishlist(id);
    const active = isInWishlist(id);
    btn.classList.toggle('active', active);
    btn.innerHTML = `<i class="fa-solid fa-heart"></i> ${active ? 'In Wishlist' : 'Wishlist'}`;
  });

  // Rating summary
  const rating = getPackageRating(pkg.id);
  const ratingEl = document.getElementById('productModalRating');
  if (ratingEl) {
    if (rating.count > 0) {
      ratingEl.innerHTML = `<span class="stars">${'★'.repeat(Math.round(rating.avg))}${'☆'.repeat(5 - Math.round(rating.avg))}</span>
        <span class="rating-avg">${rating.avg.toFixed(1)}</span>
        <span class="rating-count">(${rating.count} review${rating.count === 1 ? '' : 's'})</span>`;
      ratingEl.style.display = 'flex';
    } else {
      ratingEl.innerHTML = '<span class="rating-count">No reviews yet — be the first</span>';
      ratingEl.style.display = 'flex';
    }
  }

  renderProductReviews(pkg.id);
  currentReviewRating = 0;
  updateStarInputUI();
  const reviewForm = document.getElementById('reviewForm');
  if (reviewForm) {
    reviewForm.dataset.packageId = String(pkg.id);
    const nameInput = document.getElementById('reviewName');
    if (nameInput && isLoggedIn() && (cfxAuth?.username || cfxAuth?.name)) {
      nameInput.value = cfxAuth.username || cfxAuth.name;
      nameInput.readOnly = true;
    } else if (nameInput) {
      nameInput.readOnly = false;
    }
  }

  modal.classList.add('open');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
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
  const giftUsername = document.getElementById('giftUsername');

  if (giftToggle && giftFields) {
    giftToggle.addEventListener('change', () => {
      giftFields.hidden = !giftToggle.checked;
      if (giftToggle.checked) {
        giftUsername?.focus();
      } else if (giftUsername) {
        giftUsername.value = '';
      }
      updateCartUI();
    });
  }
  if (giftUsername) {
    giftUsername.addEventListener('input', () => updateCartUI());
  }

  updateCartUI();
}

function openCart() {
  document.getElementById('cartSidebar').classList.add('open');
  document.getElementById('cartOverlay').classList.add('open');
}
function closeCart() {
  document.getElementById('cartSidebar').classList.remove('open');
  document.getElementById('cartOverlay').classList.remove('open');
}

function isGiftPurchase() {
  const toggle = document.getElementById('giftToggle');
  return !!(toggle && toggle.checked);
}

function getGiftUsername() {
  const input = document.getElementById('giftUsername');
  return (input?.value || '').trim();
}

function addToCart(packageId) {
  if (!requireDiscord('add scripts to your cart')) return;
  if (!requireLogin('add scripts to your cart')) return;

  const pkg = allPackages.find(p => p.id === packageId);
  if (!pkg) return;
  if (!cart.find(i => i.id === packageId)) {
    cart.push({ id: pkg.id, ident: pkg.ident, name: pkg.name, price: pkg.total_price });
  }
  saveCart();
  updateCartUI();
  openCart();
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
  const giftSection = document.getElementById('cartGiftSection');

  countEl.textContent = cart.length;
  if (giftSection) giftSection.style.display = cart.length === 0 ? 'none' : '';

  // Ensure coupon UI exists
  let couponWrap = document.getElementById('cartCouponSection');
  if (!couponWrap && cart.length > 0) {
    const footer = document.querySelector('.cart-footer');
    if (footer && giftSection) {
      couponWrap = document.createElement('div');
      couponWrap.id = 'cartCouponSection';
      couponWrap.className = 'cart-coupon';
      couponWrap.innerHTML = `
        <label class="cart-coupon-label" for="couponInput">Discount code</label>
        <div class="cart-coupon-row">
          <input type="text" id="couponInput" class="cart-coupon-input" placeholder="Enter code" autocomplete="off" />
          <button type="button" class="btn btn-secondary btn-sm" id="applyCouponBtn">Apply</button>
        </div>
        <p class="cart-coupon-msg" id="couponMsg"></p>`;
      giftSection.parentNode.insertBefore(couponWrap, giftSection);
      document.getElementById('applyCouponBtn')?.addEventListener('click', () => {
        const code = document.getElementById('couponInput')?.value || '';
        const res = applyCouponCode(code);
        const msg = document.getElementById('couponMsg');
        if (msg) {
          msg.textContent = res.msg;
          msg.className = 'cart-coupon-msg ' + (res.ok ? 'ok' : 'err');
        }
      });
    }
  }
  if (couponWrap) couponWrap.style.display = cart.length === 0 ? 'none' : '';

  if (cart.length === 0) {
    itemsEl.innerHTML = `<p class="cart-empty">Your cart is empty</p>`;
    totalEl.textContent = '$0.00';
    checkoutBtn.disabled = true;
    appliedCoupon = null;
    return;
  }

  const gifting = isGiftPurchase();
  const giftUser = getGiftUsername();

  let subtotal = 0;
  itemsEl.innerHTML = cart.map(item => {
    subtotal += item.price;
    const giftBadge = gifting
      ? `<span class="cart-item-gift"><i class="fa-solid fa-gift"></i> Gift${giftUser ? ` → ${escapeHtml(giftUser)}` : ''}</span>`
      : '';
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${escapeHtml(item.name)}</h4>
          <div class="price">${item.price === 0 ? 'FREE' : formatPrice(item.price)}</div>
          ${giftBadge}
        </div>
        <button class="cart-item-remove" onclick="removeFromCart(${item.id})"><i class="fa-solid fa-trash"></i></button>
      </div>`;
  }).join('');

  const discount = getCartDiscount(subtotal);
  const total = Math.max(0, subtotal - discount);
  if (discount > 0 && appliedCoupon) {
    totalEl.innerHTML = `<span class="cart-was">${formatPrice(subtotal)}</span> ${formatPrice(Number(total.toFixed(2)))}`;
    const msg = document.getElementById('couponMsg');
    if (msg) {
      msg.textContent = `Code ${appliedCoupon.code} applied (−${appliedCoupon.percent ? appliedCoupon.percent + '%' : formatPrice(discount)})`;
      msg.className = 'cart-coupon-msg ok';
    }
  } else {
    totalEl.textContent = total === 0 ? 'FREE' : formatPrice(Number(total.toFixed(2)));
  }

  // Disable checkout if gifting without a recipient username
  const giftReady = !gifting || giftUser.length > 0;
  checkoutBtn.disabled = !giftReady;
  if (gifting && !giftUser) {
    checkoutBtn.innerHTML = '<i class="fa-solid fa-gift"></i> Enter recipient username';
  } else if (gifting) {
    checkoutBtn.innerHTML = '<i class="fa-solid fa-gift"></i> Checkout as Gift';
  } else {
    checkoutBtn.innerHTML = '<i class="fa-solid fa-lock"></i> ' + t('checkout');
  }
}

/* ========== CHECKOUT ========== */
async function startCheckout() {
  if (cart.length === 0) return;
  if (!requireDiscord('checkout')) return;
  if (!requireLogin('checkout')) return;

  if (isGiftPurchase()) {
    const recipient = getGiftUsername();
    if (!recipient) {
      alert('Please enter the recipient\'s Cfx.re username to gift this purchase.');
      document.getElementById('giftUsername')?.focus();
      return;
    }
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

  // Baskets are single-use. If the last one was already checked out, quietly get a fresh one.
  // The user stays logged in; Cfx.re just re-authorises the new basket.
  if (!cfxAuth.basketIdent || cfxAuth.basketUsed) {
    localStorage.setItem('aegis-pending-cart', JSON.stringify(cart));
    await beginCfxAuthRedirect();
    return;
  }

  try {
    const basketIdent = cfxAuth.basketIdent;
    const gifting = isGiftPurchase();
    const giftUsername = gifting ? getGiftUsername() : '';

    // Add packages to authorized basket (with optional gift target)
    for (const item of cart) {
      const payload = { package_id: item.ident, quantity: 1 };
      if (gifting && giftUsername) {
        // Tebex delivers the package to this Cfx.re username instead of the buyer
        payload.target_username = giftUsername;
      }

      const res = await fetch(`https://headless.tebex.io/api/baskets/${basketIdent}/packages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error('Add package failed', err);
        // Basket expired / not authorised: keep the user logged in and refresh the basket
        if (res.status === 422 || res.status === 401 || res.status === 403) {
          let justReauthed = false;
          try { justReauthed = Date.now() - Number(sessionStorage.getItem('aegis-just-reauthed') || 0) < 60000; } catch (e) {}
          if (justReauthed) {
            // A brand new basket was just rejected, so this is not an expiry. Don't loop.
            alert('Could not add this item to your basket. Please try again or use Buy on Tebex.');
            return;
          }
          cfxAuth.basketUsed = true;
          saveCfxAuth();
          localStorage.setItem('aegis-pending-cart', JSON.stringify(cart));
          await beginCfxAuthRedirect();
          return;
        }
        // Gift-related validation (unknown username, gifting disabled, etc.)
        const msg = err?.detail || err?.message || err?.title || '';
        if (gifting && (res.status === 400 || res.status === 422 || /gift|username|target/i.test(String(msg)))) {
          alert('Could not gift this package. Check the recipient Cfx.re username is correct, and that gifting is enabled on your Tebex store (Settings → Checkout → Allow Gifting).');
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<i class="fa-solid fa-gift"></i> Checkout as Gift';
          }
          return;
        }
      }
    }

    // Remember what was bought so real purchase feed can show after payment completes
    rememberPendingCheckoutScripts();

    // Clear local cart + gift form then go to Tebex checkout
    cart = [];
    saveCart();
    const giftToggle = document.getElementById('giftToggle');
    const giftUsernameEl = document.getElementById('giftUsername');
    const giftFields = document.getElementById('giftFields');
    if (giftToggle) giftToggle.checked = false;
    if (giftUsernameEl) giftUsernameEl.value = '';
    if (giftFields) giftFields.hidden = true;
    updateCartUI();
    closeCart();

    if (window.Tebex?.checkout) {
      // Bind events before launch so we catch payment:complete
      wireTebexPaymentEvents();
      window.Tebex.checkout.init({ ident: basketIdent });
      window.Tebex.checkout.launch();
    } else {
      window.location.href = `https://checkout.tebex.io/checkout/${basketIdent}`;
    }

    // The basket is single-use, but the login is kept. The next checkout gets a fresh basket.
    cfxAuth.basketUsed = true;
    saveCfxAuth();
    updateLoginUI();
  } catch (err) {
    console.error(err);
    alert('Checkout failed. Opening main Tebex store...');
    window.open('https://nz-roleplay.tebex.io', '_blank');
  } finally {
    if (btn) {
      btn.disabled = false;
      const stillGifting = isGiftPurchase();
      btn.innerHTML = stillGifting
        ? '<i class="fa-solid fa-gift"></i> Checkout as Gift'
        : '<i class="fa-solid fa-lock"></i> Checkout';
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
  // Remove any tickets already marked closed from older versions
  purgeClosedTickets();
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
          <option value="closed">Closed (delete)</option>
        </select>
      </div>
    </div>
  `).join('');

  el.querySelectorAll('[data-view]').forEach(btn => {
    btn.addEventListener('click', () => openTicketModal(btn.dataset.view, true));
  });
  el.querySelectorAll('[data-status-for]').forEach(sel => {
    sel.addEventListener('change', () => {
      const next = sel.value;
      if (next === 'closed') {
        if (!confirm('Close and permanently delete this ticket?')) {
          // reset select to current ticket status
          const tickets = loadAllTickets();
          const cur = tickets.find(x => x.id === sel.dataset.statusFor);
          if (cur) sel.value = cur.status || 'open';
          return;
        }
      }
      updateTicketStatus(sel.dataset.statusFor, next);
    });
  });
}

function updateTicketStatus(id, status) {
  let tickets = loadAllTickets();
  const t = tickets.find(x => x.id === id);
  if (!t) return;

  // Closed tickets are permanently deleted
  if (status === 'closed') {
    tickets = tickets.filter(x => x.id !== id);
    saveAllTickets(tickets);
    const myIds = loadMyTicketIds().filter(tid => tid !== id);
    saveMyTicketIds(myIds);
    closeTicketModal();
    renderMyTickets();
    renderStaffTickets();
    return true; // deleted
  }

  t.status = status;
  t.updatedAt = new Date().toISOString();
  saveAllTickets(tickets);
  renderMyTickets();
  renderStaffTickets();
  return false;
}

function deleteTicket(id) {
  return updateTicketStatus(id, 'closed');
}

function purgeClosedTickets() {
  const before = loadAllTickets();
  const openOnes = before.filter(t => t.status !== 'closed');
  if (openOnes.length !== before.length) {
    saveAllTickets(openOnes);
    const keepIds = new Set(openOnes.map(t => t.id));
    saveMyTicketIds(loadMyTicketIds().filter(id => keepIds.has(id)));
  }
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
            <option value="closed">Closed (delete)</option>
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
      if (status === 'closed') {
        if (!confirm('Close and permanently delete this ticket?')) return;
        updateTicketStatus(t.id, 'closed');
        alert('Ticket closed and deleted.');
        return;
      }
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



/* ========== WISHLIST / FAVORITES ========== */
function isInWishlist(packageId) {
  return wishlist.includes(Number(packageId));
}

function saveWishlist() {
  localStorage.setItem('aegis-wishlist', JSON.stringify(wishlist));
  updateWishlistUI();
}

function toggleWishlist(packageId) {
  packageId = Number(packageId);
  const idx = wishlist.indexOf(packageId);
  if (idx >= 0) {
    wishlist.splice(idx, 1);
  } else {
    wishlist.push(packageId);
  }
  saveWishlist();
  // Refresh heart icons on cards without full re-render if possible
  document.querySelectorAll(`.wishlist-heart[data-wish-id="${packageId}"]`).forEach(btn => {
    const active = isInWishlist(packageId);
    btn.classList.toggle('active', active);
    btn.title = active ? 'Remove from wishlist' : 'Add to wishlist';
    btn.innerHTML = `<i class="fa-solid fa-heart"></i>`;
  });
  // Update modal button if open
  const modalBtn = document.querySelector('#productModalActions .wishlist-toggle-btn');
  if (modalBtn) {
    const active = isInWishlist(packageId);
    modalBtn.classList.toggle('active', active);
    modalBtn.innerHTML = `<i class="fa-solid fa-heart"></i> ${active ? 'In Wishlist' : 'Wishlist'}`;
  }
}

function updateWishlistUI() {
  const countEl = document.getElementById('wishlistCount');
  if (countEl) {
    countEl.textContent = String(wishlist.length);
    countEl.dataset.count = String(wishlist.length);
  }
  const itemsEl = document.getElementById('wishlistItems');
  if (!itemsEl) return;

  if (!wishlist.length) {
    itemsEl.innerHTML = '<p class="cart-empty">Your wishlist is empty</p>';
    return;
  }

  itemsEl.innerHTML = wishlist.map(id => {
    const pkg = allPackages.find(p => Number(p.id) === Number(id));
    if (!pkg) {
      return `<div class="wishlist-item">
        <div class="wishlist-item-placeholder"><i class="fa-solid fa-box"></i></div>
        <div class="wishlist-item-info">
          <h4>Package #${id}</h4>
          <span class="price">Unavailable</span>
        </div>
        <div class="wishlist-item-actions">
          <button class="btn btn-secondary" onclick="toggleWishlist(${id})"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>`;
    }
    const image = pkg.image || (pkg.media && pkg.media[0]?.url);
    return `<div class="wishlist-item">
      ${image
        ? `<img src="${image}" alt="" />`
        : `<div class="wishlist-item-placeholder"><i class="fa-solid fa-code"></i></div>`}
      <div class="wishlist-item-info">
        <h4>${pkg.name}</h4>
        <span class="price">${formatPrice(pkg.total_price)}</span>
      </div>
      <div class="wishlist-item-actions">
        <button class="btn btn-primary" onclick="addToCart(${pkg.id})"><i class="fa-solid fa-cart-plus"></i></button>
        <button class="btn btn-secondary" onclick="toggleWishlist(${pkg.id})"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}

function openWishlist() {
  document.getElementById('wishlistSidebar')?.classList.add('open');
  document.getElementById('wishlistOverlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
  updateWishlistUI();
}

function closeWishlist() {
  document.getElementById('wishlistSidebar')?.classList.remove('open');
  document.getElementById('wishlistOverlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

function initWishlistUI() {
  updateWishlistUI();
  document.getElementById('wishlistBtn')?.addEventListener('click', openWishlist);
  document.getElementById('wishlistClose')?.addEventListener('click', closeWishlist);
  document.getElementById('wishlistOverlay')?.addEventListener('click', closeWishlist);
  document.getElementById('clearWishlistBtn')?.addEventListener('click', () => {
    if (!wishlist.length) return;
    if (confirm('Clear your entire wishlist?')) {
      wishlist = [];
      saveWishlist();
      const activeCat = document.querySelector('.filter-tab.active')?.dataset?.category || 'all';
      const search = document.getElementById('searchInput')?.value || '';
      if (typeof filterProducts === 'function') filterProducts(activeCat, search);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.getElementById('wishlistSidebar')?.classList.contains('open')) {
      closeWishlist();
    }
  });
}

/* ========== REVIEWS & RATINGS ========== */
function getPackageReviews(packageId) {
  const key = String(packageId);
  return Array.isArray(reviews[key]) ? reviews[key] : [];
}

function getPackageRating(packageId) {
  const list = getPackageReviews(packageId);
  if (!list.length) return { avg: 0, count: 0 };
  const sum = list.reduce((a, r) => a + (Number(r.rating) || 0), 0);
  return { avg: sum / list.length, count: list.length };
}

function saveReviews() {
  localStorage.setItem('aegis-reviews', JSON.stringify(reviews));
}

function renderProductReviews(packageId) {
  const listEl = document.getElementById('productReviewsList');
  if (!listEl) return;
  const list = getPackageReviews(packageId).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (!list.length) {
    listEl.innerHTML = '<p class="reviews-empty">No reviews yet. Share your experience below.</p>';
    return;
  }
  listEl.innerHTML = list.map(r => {
    const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
    const dateStr = r.date ? new Date(r.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
    const verifiedBadge = r.verified
      ? `<span class="review-verified" title="Logged in with Cfx.re"><i class="fa-solid fa-circle-check"></i> Verified</span>`
      : '';
    return `<div class="review-card${r.verified ? ' review-verified-card' : ''}">
      <div class="review-card-head">
        <span class="review-card-name">${escapeHtml(r.name || 'Anonymous')}</span>
        ${verifiedBadge}
        <span class="review-card-stars">${stars}</span>
      </div>
      <p class="review-card-text">${escapeHtml(r.text || '')}</p>
      ${dateStr ? `<div class="review-card-date">${dateStr}</div>` : ''}
    </div>`;
  }).join('');
}

function updateStarInputUI() {
  document.querySelectorAll('#starInput button').forEach(btn => {
    const n = Number(btn.dataset.star);
    btn.classList.toggle('active', n <= currentReviewRating);
  });
}

function initReviewForm() {
  const starInput = document.getElementById('starInput');
  if (starInput) {
    starInput.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-star]');
      if (!btn) return;
      currentReviewRating = Number(btn.dataset.star);
      updateStarInputUI();
    });
  }

  const form = document.getElementById('reviewForm');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const packageId = form.dataset.packageId;
    if (!packageId) return;

    // Require Cfx.re login for verified reviews
    if (!isLoggedIn()) {
      alert('Please login with Cfx.re to leave a verified review.');
      startCfxLogin();
      return;
    }

    const nameInput = document.getElementById('reviewName');
    let name = (nameInput?.value || '').trim();
    // Prefer Cfx username when logged in
    const cfxName = cfxAuth?.username || cfxAuth?.name || '';
    if (cfxName) name = cfxName;
    else if (!name) {
      alert('Please enter a name or login with Cfx.re.');
      return;
    }

    const text = (document.getElementById('reviewText')?.value || '').trim();
    if (!text) return;
    if (!currentReviewRating || currentReviewRating < 1) {
      alert('Please select a star rating.');
      return;
    }

    const key = String(packageId);
    if (!Array.isArray(reviews[key])) reviews[key] = [];
    reviews[key].push({
      id: 'r_' + Date.now().toString(36),
      name: name.slice(0, 40),
      rating: currentReviewRating,
      text: text.slice(0, 600),
      date: new Date().toISOString(),
      verified: true,
      cfxUsername: cfxName || null
    });
    saveReviews();

    // Reset form
    form.reset();
    currentReviewRating = 0;
    updateStarInputUI();
    if (nameInput && cfxName) nameInput.value = cfxName;

    // Refresh UI
    renderProductReviews(packageId);
    const rating = getPackageRating(packageId);
    const ratingEl = document.getElementById('productModalRating');
    if (ratingEl && rating.count > 0) {
      ratingEl.innerHTML = `<span class="stars">${'★'.repeat(Math.round(rating.avg))}${'☆'.repeat(5 - Math.round(rating.avg))}</span>
        <span class="rating-avg">${rating.avg.toFixed(1)}</span>
        <span class="rating-count">(${rating.count} review${rating.count === 1 ? '' : 's'})</span>`;
    }

    // Soft refresh product cards ratings
    const activeCat = document.querySelector('.filter-tab.active')?.dataset?.category || 'all';
    const search = document.getElementById('searchInput')?.value || '';
    filterProducts(activeCat, search);
  });
}

/* ========== REAL PURCHASES FEED (LEFT SIDE) ========== */
/* Only shows real Tebex checkouts completed on this site. No fake names. */
const MAX_PURCHASE_FEED_ITEMS = 8;
const PURCHASE_FEED_KEY = 'aegis-real-purchases';
let purchaseFeedItems = [];
let pendingCheckoutScripts = []; // scripts in the checkout that just launched

function loadStoredPurchases() {
  try {
    const raw = JSON.parse(localStorage.getItem(PURCHASE_FEED_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    // Drop entries older than 7 days
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return raw.filter(p => p && p.ts && p.ts > cutoff).slice(0, MAX_PURCHASE_FEED_ITEMS);
  } catch (e) {
    return [];
  }
}

function saveStoredPurchases() {
  try {
    localStorage.setItem(PURCHASE_FEED_KEY, JSON.stringify(purchaseFeedItems.slice(0, MAX_PURCHASE_FEED_ITEMS)));
  } catch (e) {}
}

function ensurePurchaseFeed() {
  let feed = document.getElementById('purchaseFeed');
  if (feed) return feed;

  feed = document.createElement('aside');
  feed.id = 'purchaseFeed';
  feed.className = 'purchase-feed purchase-feed-hidden';
  feed.setAttribute('aria-label', 'Recent purchases');
  feed.setAttribute('aria-hidden', 'true');
  feed.innerHTML = `
    <div class="purchase-feed-header">
      <span class="purchase-feed-live"><i class="fa-solid fa-circle"></i> Live</span>
      <strong>Recent Purchases</strong>
      <button type="button" class="purchase-feed-close" id="purchaseFeedClose" title="Hide" aria-label="Hide recent purchases">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
    <div class="purchase-feed-list" id="purchaseFeedList"></div>
  `;
  document.body.appendChild(feed);

  document.getElementById('purchaseFeedClose')?.addEventListener('click', () => {
    hidePurchaseFeed(true);
  });

  return feed;
}

function showPurchaseFeed() {
  const feed = ensurePurchaseFeed();
  feed.classList.remove('purchase-feed-hidden');
  feed.setAttribute('aria-hidden', 'false');
  // Pop-in animation
  feed.classList.remove('purchase-feed-pop');
  void feed.offsetWidth;
  feed.classList.add('purchase-feed-pop');
}

function hidePurchaseFeed(userDismissed) {
  const feed = document.getElementById('purchaseFeed');
  if (!feed) return;
  feed.classList.add('purchase-feed-hidden');
  feed.setAttribute('aria-hidden', 'true');
  if (userDismissed) {
    try { sessionStorage.setItem('aegis-purchase-feed-dismissed', '1'); } catch (e) {}
  }
}

function timeAgoLabel(ts) {
  const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (sec < 10) return 'just now';
  if (sec < 60) return sec + 's ago';
  if (sec < 3600) return Math.floor(sec / 60) + 'm ago';
  return Math.floor(sec / 3600) + 'h ago';
}

function renderPurchaseFeed() {
  const list = document.getElementById('purchaseFeedList');
  if (!list) return;

  if (!purchaseFeedItems.length) {
    hidePurchaseFeed(false);
    list.innerHTML = '';
    return;
  }

  list.innerHTML = purchaseFeedItems.map((item, i) => `
    <div class="purchase-feed-item${i === 0 ? ' is-new' : ''}" data-id="${escapeHtml(String(item.id))}">
      <div class="purchase-feed-icon"><i class="fa-solid fa-bag-shopping"></i></div>
      <div class="purchase-feed-body">
        <strong>${escapeHtml(item.buyerName || 'Customer')}</strong>
        <span class="purchase-feed-script">${escapeHtml(item.scriptName || 'a script')}</span>
        <span class="purchase-feed-time">${timeAgoLabel(item.ts)}</span>
      </div>
    </div>
  `).join('');
}

function recordRealPurchase(scriptName, buyerName, opts = {}) {
  const name = String(scriptName || '').trim() || 'a script';
  const buyer = String(buyerName || '').trim() || (cfxAuth?.username || 'Customer');

  // Avoid duplicate spam for same script within 30s
  const now = Date.now();
  if (purchaseFeedItems.some(p => p.scriptName === name && p.buyerName === buyer && (now - p.ts) < 30000)) {
    return;
  }

  const item = {
    id: opts.id || ('p-' + now + '-' + Math.random().toString(36).slice(2, 7)),
    scriptName: name,
    buyerName: buyer,
    ts: opts.ts || now,
    real: true
  };

  purchaseFeedItems.unshift(item);
  if (purchaseFeedItems.length > MAX_PURCHASE_FEED_ITEMS) {
    purchaseFeedItems = purchaseFeedItems.slice(0, MAX_PURCHASE_FEED_ITEMS);
  }
  saveStoredPurchases();

  // Clear dismissed flag so new purchases can show again
  try { sessionStorage.removeItem('aegis-purchase-feed-dismissed'); } catch (e) {}

  ensurePurchaseFeed();
  renderPurchaseFeed();
  showPurchaseFeed();

  // Toast only when this is a fresh live event
  if (!opts.silent) {
    let container = document.getElementById('socialToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'socialToastContainer';
      container.className = 'social-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'social-toast';
    toast.innerHTML = `
      <div class="social-toast-icon"><i class="fa-solid fa-bag-shopping"></i></div>
      <div class="social-toast-body">
        <strong>${escapeHtml(item.buyerName)}</strong> just purchased
        <span>${escapeHtml(item.scriptName)}</span>
      </div>`;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 5000);
  }
}

function rememberPendingCheckoutScripts() {
  // Snapshot cart package names before checkout launches
  pendingCheckoutScripts = (cart || []).map(item => {
    const pkg = allPackages.find(p => String(p.id) === String(item.ident) || String(p.ident) === String(item.ident));
    return pkg?.name || item.name || 'a script';
  }).filter(Boolean);
  try {
    sessionStorage.setItem('aegis-pending-checkout-scripts', JSON.stringify(pendingCheckoutScripts));
    if (cfxAuth?.username) sessionStorage.setItem('aegis-pending-checkout-buyer', cfxAuth.username);
  } catch (e) {}
}

function onTebexPaymentComplete(event) {
  let scripts = pendingCheckoutScripts.slice();
  let buyer = cfxAuth?.username || 'Customer';
  try {
    if (!scripts.length) {
      scripts = JSON.parse(sessionStorage.getItem('aegis-pending-checkout-scripts') || '[]');
    }
    buyer = sessionStorage.getItem('aegis-pending-checkout-buyer') || buyer;
  } catch (e) {}

  // Try event payload for extra detail if present
  try {
    const data = event?.detail || event || {};
    if (data.username) buyer = data.username;
  } catch (e) {}

  if (!scripts.length) scripts = ['a script'];
  scripts.forEach(name => recordRealPurchase(name, buyer));

  pendingCheckoutScripts = [];
  try {
    sessionStorage.removeItem('aegis-pending-checkout-scripts');
    sessionStorage.removeItem('aegis-pending-checkout-buyer');
  } catch (e) {}
}

function wireTebexPaymentEvents() {
  const attach = () => {
    if (!window.Tebex?.checkout?.on) return false;
    try {
      window.Tebex.checkout.on('payment:complete', onTebexPaymentComplete);
      // Some builds use underscore style
      window.Tebex.checkout.on('payment_complete', onTebexPaymentComplete);
      return true;
    } catch (e) {
      console.warn('Tebex event bind failed', e);
      return false;
    }
  };
  if (attach()) return;
  // Tebex.js may load after us
  let tries = 0;
  const t = setInterval(() => {
    tries += 1;
    if (attach() || tries > 40) clearInterval(t);
  }, 500);
}

// Keep relative times fresh
setInterval(() => {
  if (purchaseFeedItems.length) renderPurchaseFeed();
}, 15000);

function initSocialProof() {
  purchaseFeedItems = loadStoredPurchases();
  wireTebexPaymentEvents();

  // Only show the panel if there are real purchases and user hasn't dismissed this session
  let dismissed = false;
  try { dismissed = sessionStorage.getItem('aegis-purchase-feed-dismissed') === '1'; } catch (e) {}

  if (purchaseFeedItems.length && !dismissed) {
    ensurePurchaseFeed();
    renderPurchaseFeed();
    showPurchaseFeed();
  }
  // Otherwise stay hidden until a real purchase happens
}

/* ========== DEPENDENCY CHECKER ========== */
function extractDependencies(pkg) {
  // Try common patterns in description or a custom field
  const deps = [];
  const text = (pkg.description || '') + ' ' + (pkg.name || '');
  const patterns = [
    /requires?\s+([a-z0-9_\-\.]+)/gi,
    /dependency[:\s]+([a-z0-9_\-\.]+)/gi,
    /depends?\s+on\s+([a-z0-9_\-\.]+)/gi,
    /\boxmysql\b/gi,
    /\box_lib\b/gi,
    /\bqb-core\b/gi,
    /\bes_extended\b/gi,
    /\bqbx_core\b/gi,
    /\bPolyZone\b/gi
  ];
  const seen = new Set();
  patterns.forEach(re => {
    let m;
    while ((m = re.exec(text)) !== null) {
      const d = (m[1] || m[0]).trim();
      if (d && !seen.has(d.toLowerCase())) {
        seen.add(d.toLowerCase());
        deps.push(d);
      }
    }
  });
  // Framework tags from category / name
  const frameworks = [];
  const lower = (pkg.name + ' ' + (pkg.category?.name || '')).toLowerCase();
  if (/qbcore|qb-core|qb\b/.test(lower)) frameworks.push('QBCore');
  if (/esx|es_extended/.test(lower)) frameworks.push('ESX');
  if (/qbx|qbox/.test(lower)) frameworks.push('QBX');
  return { deps, frameworks };
}

function renderDependencyInfo(pkg) {
  const { deps, frameworks } = extractDependencies(pkg);
  const parts = [];
  if (frameworks.length) {
    parts.push(`<div class="dep-row"><span class="dep-label">Frameworks</span><span class="dep-tags">${frameworks.map(f => `<span class="dep-tag">${escapeHtml(f)}</span>`).join('')}</span></div>`);
  }
  if (deps.length) {
    parts.push(`<div class="dep-row"><span class="dep-label">Dependencies</span><span class="dep-tags">${deps.map(d => `<span class="dep-tag dep-tag-req">${escapeHtml(d)}</span>`).join('')}</span></div>`);
  }
  if (!parts.length) {
    parts.push(`<div class="dep-row"><span class="dep-label">Compatibility</span><span class="dep-tags"><span class="dep-tag">QBCore</span><span class="dep-tag">ESX</span><span class="dep-tag">QBX</span></span></div>`);
  }
  return `<div class="product-deps">${parts.join('')}</div>`;
}

/* ========== COUPON / DISCOUNT CODES ========== */
function loadCoupons() {
  try {
    return JSON.parse(localStorage.getItem('aegis-coupons') || '[]');
  } catch (e) { return []; }
}
function saveCoupons(list) {
  localStorage.setItem('aegis-coupons', JSON.stringify(list));
}
let appliedCoupon = null;

function applyCouponCode(code) {
  const coupons = loadCoupons();
  const found = coupons.find(c => c.code.toUpperCase() === String(code || '').trim().toUpperCase() && c.active);
  if (!found) return { ok: false, msg: 'Invalid or expired code' };
  if (found.expires && new Date(found.expires) < new Date()) return { ok: false, msg: 'This code has expired' };
  if (found.maxUses && (found.uses || 0) >= found.maxUses) return { ok: false, msg: 'Code usage limit reached' };
  appliedCoupon = found;
  updateCartUI();
  return { ok: true, msg: `Code applied: ${found.percent ? found.percent + '% off' : formatPrice(found.amount || 0) + ' off'}` };
}

function clearCoupon() {
  appliedCoupon = null;
  updateCartUI();
}

function getCartDiscount(subtotal) {
  if (!appliedCoupon) return 0;
  if (appliedCoupon.percent) return Math.min(subtotal, subtotal * (appliedCoupon.percent / 100));
  return Math.min(subtotal, Number(appliedCoupon.amount) || 0);
}

/* ========== CUSTOMER LOOKUP (STAFF) ========== */
function staffCustomerLookup(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const results = [];
  // Search tickets
  const tickets = loadAllTickets();
  tickets.forEach(t => {
    if (
      (t.name && t.name.toLowerCase().includes(q)) ||
      (t.contact && t.contact.toLowerCase().includes(q)) ||
      (t.id && t.id.toLowerCase().includes(q)) ||
      (t.product && t.product.toLowerCase().includes(q)) ||
      (t.subject && t.subject.toLowerCase().includes(q))
    ) {
      results.push({ type: 'ticket', id: t.id, title: t.subject || t.id, meta: `${t.name} · ${t.status} · ${formatTicketDate(t.createdAt)}`, data: t });
    }
  });
  // Search reviews
  Object.keys(reviews).forEach(pkgId => {
    (reviews[pkgId] || []).forEach(r => {
      if ((r.name && r.name.toLowerCase().includes(q)) || (r.cfxUsername && r.cfxUsername.toLowerCase().includes(q))) {
        const pkg = allPackages.find(p => String(p.id) === String(pkgId));
        results.push({ type: 'review', id: r.id, title: r.name, meta: `${pkg ? pkg.name : 'Script'} · ${r.rating}★`, data: r });
      }
    });
  });
  return results.slice(0, 40);
}

/* ========== BASIC I18N ========== */
const LANG_META = {
  en: { label: 'English', native: 'English' },
  es: { label: 'Spanish', native: 'Español' },
  pt: { label: 'Portuguese', native: 'Português' },
  fr: { label: 'French', native: 'Français' },
  de: { label: 'German', native: 'Deutsch' },
  nl: { label: 'Dutch', native: 'Nederlands' },
  it: { label: 'Italian', native: 'Italiano' },
  pl: { label: 'Polish', native: 'Polski' },
  ru: { label: 'Russian', native: 'Русский' },
  zh: { label: 'Chinese', native: '中文' },
  ja: { label: 'Japanese', native: '日本語' },
  ar: { label: 'Arabic', native: 'العربية' },
  mi: { label: 'Māori', native: 'Te Reo Māori' },
  tr: { label: 'Turkish', native: 'Türkçe' },
  sv: { label: 'Swedish', native: 'Svenska' },
  no: { label: 'Norwegian', native: 'Norsk' }
};

const I18N = {
  en: {
    store: 'Store', bestsellers: 'Bestsellers', features: 'Features', partners: 'Partners',
    support: 'Support', tickets: 'Tickets', cart: 'Cart', wishlist: 'Wishlist',
    searchPlaceholder: 'Search scripts...', addToCart: 'Add to Cart', checkout: 'Checkout',
    loginCfx: 'Login Cfx.re', verifiedReview: 'Verified'
  },
  es: {
    store: 'Tienda', bestsellers: 'Más vendidos', features: 'Características', partners: 'Socios',
    support: 'Soporte', tickets: 'Tickets', cart: 'Carrito', wishlist: 'Lista de deseos',
    searchPlaceholder: 'Buscar scripts...', addToCart: 'Añadir al carrito', checkout: 'Pagar',
    loginCfx: 'Iniciar Cfx.re', verifiedReview: 'Verificado'
  },
  pt: {
    store: 'Loja', bestsellers: 'Mais vendidos', features: 'Recursos', partners: 'Parceiros',
    support: 'Suporte', tickets: 'Tickets', cart: 'Carrinho', wishlist: 'Lista de desejos',
    searchPlaceholder: 'Pesquisar scripts...', addToCart: 'Adicionar ao carrinho', checkout: 'Finalizar',
    loginCfx: 'Entrar Cfx.re', verifiedReview: 'Verificado'
  },
  fr: {
    store: 'Boutique', bestsellers: 'Meilleures ventes', features: 'Fonctionnalités', partners: 'Partenaires',
    support: 'Support', tickets: 'Tickets', cart: 'Panier', wishlist: 'Favoris',
    searchPlaceholder: 'Rechercher des scripts...', addToCart: 'Ajouter au panier', checkout: 'Payer',
    loginCfx: 'Connexion Cfx.re', verifiedReview: 'Vérifié'
  },
  de: {
    store: 'Shop', bestsellers: 'Bestseller', features: 'Funktionen', partners: 'Partner',
    support: 'Support', tickets: 'Tickets', cart: 'Warenkorb', wishlist: 'Wunschliste',
    searchPlaceholder: 'Scripts suchen...', addToCart: 'In den Warenkorb', checkout: 'Zur Kasse',
    loginCfx: 'Cfx.re Login', verifiedReview: 'Verifiziert'
  },
  nl: {
    store: 'Winkel', bestsellers: 'Bestsellers', features: 'Functies', partners: 'Partners',
    support: 'Ondersteuning', tickets: 'Tickets', cart: 'Winkelwagen', wishlist: 'Verlanglijst',
    searchPlaceholder: 'Scripts zoeken...', addToCart: 'In winkelwagen', checkout: 'Afrekenen',
    loginCfx: 'Cfx.re inloggen', verifiedReview: 'Geverifieerd'
  },
  it: {
    store: 'Negozio', bestsellers: 'Più venduti', features: 'Funzionalità', partners: 'Partner',
    support: 'Supporto', tickets: 'Ticket', cart: 'Carrello', wishlist: 'Lista desideri',
    searchPlaceholder: 'Cerca script...', addToCart: 'Aggiungi al carrello', checkout: 'Checkout',
    loginCfx: 'Accedi Cfx.re', verifiedReview: 'Verificato'
  },
  pl: {
    store: 'Sklep', bestsellers: 'Bestsellery', features: 'Funkcje', partners: 'Partnerzy',
    support: 'Wsparcie', tickets: 'Zgłoszenia', cart: 'Koszyk', wishlist: 'Lista życzeń',
    searchPlaceholder: 'Szukaj skryptów...', addToCart: 'Dodaj do koszyka', checkout: 'Zamów',
    loginCfx: 'Zaloguj Cfx.re', verifiedReview: 'Zweryfikowano'
  },
  ru: {
    store: 'Магазин', bestsellers: 'Хиты продаж', features: 'Функции', partners: 'Партнёры',
    support: 'Поддержка', tickets: 'Тикеты', cart: 'Корзина', wishlist: 'Избранное',
    searchPlaceholder: 'Поиск скриптов...', addToCart: 'В корзину', checkout: 'Оформить',
    loginCfx: 'Войти Cfx.re', verifiedReview: 'Проверено'
  },
  zh: {
    store: '商店', bestsellers: '畅销', features: '功能', partners: '合作伙伴',
    support: '支持', tickets: '工单', cart: '购物车', wishlist: '愿望单',
    searchPlaceholder: '搜索脚本...', addToCart: '加入购物车', checkout: '结账',
    loginCfx: '登录 Cfx.re', verifiedReview: '已验证'
  },
  ja: {
    store: 'ストア', bestsellers: '人気', features: '機能', partners: 'パートナー',
    support: 'サポート', tickets: 'チケット', cart: 'カート', wishlist: 'ウィッシュリスト',
    searchPlaceholder: 'スクリプトを検索...', addToCart: 'カートに追加', checkout: 'チェックアウト',
    loginCfx: 'Cfx.re ログイン', verifiedReview: '認証済み'
  },
  ar: {
    store: 'المتجر', bestsellers: 'الأكثر مبيعاً', features: 'الميزات', partners: 'الشركاء',
    support: 'الدعم', tickets: 'التذاكر', cart: 'السلة', wishlist: 'المفضلة',
    searchPlaceholder: 'ابحث عن السكربتات...', addToCart: 'أضف إلى السلة', checkout: 'الدفع',
    loginCfx: 'تسجيل Cfx.re', verifiedReview: 'موثّق'
  },
  mi: {
    store: 'Toa', bestsellers: 'Ngā tino hoko', features: 'Ngā āhuatanga', partners: 'Ngā hoa',
    support: 'Tautoko', tickets: 'Tiket', cart: 'Kāta', wishlist: 'Rārangi hiahia',
    searchPlaceholder: 'Rapua ngā hōtu...', addToCart: 'Tāpiri ki te kāta', checkout: 'Utu',
    loginCfx: 'Takiuru Cfx.re', verifiedReview: 'Kua manatoko'
  },
  tr: {
    store: 'Mağaza', bestsellers: 'Çok satanlar', features: 'Özellikler', partners: 'Ortaklar',
    support: 'Destek', tickets: 'Biletler', cart: 'Sepet', wishlist: 'İstek listesi',
    searchPlaceholder: 'Script ara...', addToCart: 'Sepete ekle', checkout: 'Ödeme',
    loginCfx: 'Cfx.re giriş', verifiedReview: 'Doğrulandı'
  },
  sv: {
    store: 'Butik', bestsellers: 'Bästsäljare', features: 'Funktioner', partners: 'Partners',
    support: 'Support', tickets: 'Ärenden', cart: 'Kundvagn', wishlist: 'Önskelista',
    searchPlaceholder: 'Sök scripts...', addToCart: 'Lägg i kundvagn', checkout: 'Kassa',
    loginCfx: 'Logga in Cfx.re', verifiedReview: 'Verifierad'
  },
  no: {
    store: 'Butikk', bestsellers: 'Bestselgere', features: 'Funksjoner', partners: 'Partnere',
    support: 'Support', tickets: 'Saker', cart: 'Handlekurv', wishlist: 'Ønskeliste',
    searchPlaceholder: 'Søk scripts...', addToCart: 'Legg i handlekurv', checkout: 'Til kassen',
    loginCfx: 'Logg inn Cfx.re', verifiedReview: 'Verifisert'
  }
};
let currentLang = localStorage.getItem('aegis-lang') || 'en';
if (!I18N[currentLang]) currentLang = 'en';

function t(key) {
  return (I18N[currentLang] && I18N[currentLang][key]) || (I18N.en[key]) || key;
}

function applyLanguage(lang) {
  if (!I18N[lang]) lang = 'en';
  currentLang = lang;
  localStorage.setItem('aegis-lang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  // Nav links (never touch Discord)
  document.querySelectorAll('.nav-link[href="#store"]').forEach(el => { if (!el.classList.contains('discord-btn')) el.textContent = t('store'); });
  document.querySelectorAll('.nav-link[href="#bestsellers"]').forEach(el => el.textContent = t('bestsellers'));
  document.querySelectorAll('.nav-link[href="#features"]').forEach(el => el.textContent = t('features'));
  document.querySelectorAll('.nav-link[href="#partners"]').forEach(el => el.textContent = t('partners'));
  document.querySelectorAll('.nav-link[href="#support"]').forEach(el => el.textContent = t('support'));
  document.querySelectorAll('.nav-link[href="#tickets"]').forEach(el => el.textContent = t('tickets'));
  const search = document.getElementById('searchInput');
  if (search) search.placeholder = t('searchPlaceholder');
  const loginLabel = document.getElementById('cfxLoginLabel');
  if (loginLabel && !isLoggedIn()) loginLabel.textContent = t('loginCfx');

  // Update compact lang button label
  const currentBtn = document.getElementById('langCurrentBtn');
  if (currentBtn) currentBtn.textContent = (lang || 'en').toUpperCase();
  document.querySelectorAll('.lang-menu-item').forEach(b => b.classList.toggle('active', b.dataset.lang === lang));
}

function buildLangMenuHtml() {
  return Object.keys(LANG_META).map(code => {
    const meta = LANG_META[code];
    return `<button type="button" class="lang-menu-item" data-lang="${code}" title="${meta.label}">
      <span class="lang-code">${code.toUpperCase()}</span>
      <span class="lang-native">${meta.native}</span>
    </button>`;
  }).join('');
}

function initLanguageSwitcher() {
  let switcher = document.getElementById('langSwitcher');
  if (!switcher) {
    const actions = document.querySelector('.nav-actions');
    const theme = document.querySelector('.theme-switcher');
    if (actions) {
      switcher = document.createElement('div');
      switcher.id = 'langSwitcher';
      switcher.className = 'lang-switcher';
      switcher.innerHTML = `
        <button type="button" class="lang-current" id="langCurrentBtn" title="Language" aria-haspopup="true" aria-expanded="false">${(currentLang || 'en').toUpperCase()}</button>
        <div class="lang-menu" id="langMenu" hidden>
          ${buildLangMenuHtml()}
        </div>`;
      // Place after theme switcher so it doesn't sit next to Discord
      if (theme && theme.parentNode === actions) {
        theme.insertAdjacentElement('afterend', switcher);
      } else {
        actions.appendChild(switcher);
      }
    }
  } else {
    // Refresh menu if older 3-language markup is still on the page
    const menu = document.getElementById('langMenu');
    if (menu && menu.querySelectorAll('.lang-menu-item').length < Object.keys(LANG_META).length) {
      menu.innerHTML = buildLangMenuHtml();
    }
  }

  const currentBtn = document.getElementById('langCurrentBtn');
  const menu = document.getElementById('langMenu');
  if (currentBtn && menu) {
    currentBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.hidden;
      menu.hidden = !open;
      currentBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      switcher.classList.toggle('open', open);
    });
    document.addEventListener('click', () => {
      menu.hidden = true;
      currentBtn.setAttribute('aria-expanded', 'false');
      switcher.classList.remove('open');
    });
    menu.addEventListener('click', (e) => e.stopPropagation());
  }

  document.querySelectorAll('.lang-menu-item').forEach(btn => {
    btn.addEventListener('click', () => {
      applyLanguage(btn.dataset.lang);
      if (menu) menu.hidden = true;
      switcher?.classList.remove('open');
    });
  });
  applyLanguage(currentLang);
}

/* ========== PARTNERS / SERVERS USING US ========== */
function getCustomers() {
  // Prefer shared settings.json customers, fall back to local siteSettings
  const fromShared = siteSettings.customers;
  if (Array.isArray(fromShared) && fromShared.length) return fromShared;
  return [];
}

function renderPartners() {
  const grid = document.getElementById('partnersGrid');
  const toggleBtn = document.getElementById('partnersToggleBtn');
  if (!grid) return;

  const customers = getCustomers();
  if (!customers.length) {
    grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);">Partner list coming soon.</p>';
    if (toggleBtn) toggleBtn.style.display = 'none';
    return;
  }

  grid.innerHTML = customers.map((c, i) => {
    const hidden = !partnersExpanded && i >= PARTNERS_VISIBLE ? ' is-hidden' : '';
    const linkHtml = c.link
      ? `<a class="partner-link" href="${escapeHtml(c.link)}" target="_blank" rel="noopener">Visit server <i class="fa-solid fa-arrow-up-right-from-square"></i></a>`
      : '';
    return `<div class="partner-card reveal${hidden}">
      <div class="partner-card-top">
        <h3 class="partner-name">${escapeHtml(c.name || 'Server')}</h3>
        ${c.tag ? `<span class="partner-tag">${escapeHtml(c.tag)}</span>` : ''}
      </div>
      <p class="partner-blurb">${escapeHtml(c.blurb || '')}</p>
      ${linkHtml}
    </div>`;
  }).join('');

  if (toggleBtn) {
    if (customers.length > PARTNERS_VISIBLE) {
      toggleBtn.style.display = 'inline-flex';
      toggleBtn.innerHTML = partnersExpanded
        ? '<i class="fa-solid fa-chevron-up"></i> Show less'
        : `<i class="fa-solid fa-chevron-down"></i> Show more (${customers.length - PARTNERS_VISIBLE})`;
      if (!toggleBtn.dataset.bound) {
        toggleBtn.dataset.bound = '1';
        toggleBtn.addEventListener('click', () => {
          partnersExpanded = !partnersExpanded;
          renderPartners();
          // Re-trigger reveal
          requestAnimationFrame(() => {
            grid.querySelectorAll('.partner-card.reveal').forEach((el, i) => {
              setTimeout(() => el.classList.add('visible'), Math.min(i * 50, 400));
            });
          });
        });
      }
    } else {
      toggleBtn.style.display = 'none';
    }
  }

  requestAnimationFrame(() => {
    grid.querySelectorAll('.partner-card.reveal:not(.is-hidden)').forEach((el, i) => {
      setTimeout(() => el.classList.add('visible'), Math.min(i * 50, 400));
    });
  });
}

// Merge customers from shared settings.json into siteSettings when loaded
const _origLoadShared = typeof loadSharedSettings === 'function' ? loadSharedSettings : null;
