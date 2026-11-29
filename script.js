/* Aegis Development — Live Store + Staff Panel */

const PUBLIC_TOKEN = 'rplc-83931bb48ccde275897f968f4ba42e86da0073df';
const API_BASE = `https://headless.tebex.io/api/accounts/${PUBLIC_TOKEN}`;
const STAFF_PASSWORD = 'AegisElevate26';   // <-- Staff password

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

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  initCartUI();
  initStaffPanel();
  initStoreControls();
  initFAQ();
  applySiteSettings();
  loadProducts();
  finishCheckoutAfterAuth();
});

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
  mobileToggle?.addEventListener('click', () => navLinks.classList.toggle('open'));
  navLinks?.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
  });
}

/* ========== SITE SETTINGS / PROMO ========== */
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

  // Hero message
  if (siteSettings.heroMsg) {
    const heroDesc = document.querySelector('.hero-desc');
    if (heroDesc) heroDesc.textContent = siteSettings.heroMsg;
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
}

function saveSettings() {
  localStorage.setItem('aegis-settings', JSON.stringify(siteSettings));
  applySiteSettings();
}

/* ========== STAFF PANEL ========== */
function initStaffPanel() {
  const staffBtn = document.getElementById('staffBtn');
  const overlay = document.getElementById('staffOverlay');
  const panel = document.getElementById('staffPanel');
  const closeBtn = document.getElementById('staffClose');
  const loginBtn = document.getElementById('staffLoginBtn');
  const passwordInput = document.getElementById('staffPassword');
  const logoutBtn = document.getElementById('staffLogout');

  staffBtn.addEventListener('click', () => {
    overlay.classList.add('open');
    panel.classList.add('open');
    // Pre-fill current settings
    document.getElementById('promoInput').value = siteSettings.promoText || '';
    document.getElementById('promoCodeInput').value = siteSettings.promoCode || '';
    document.getElementById('promoActive').value = siteSettings.promoActive ? 'true' : 'false';
    document.getElementById('heroMsgInput').value = siteSettings.heroMsg || '';
    document.getElementById('siteNameInput').value = siteSettings.siteName || '';
    document.getElementById('logoUrlInput').value = siteSettings.logoUrl || '';
    document.getElementById('currencySelect').value = siteSettings.currency || '$';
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
      document.getElementById('staffLogin').style.display = 'none';
      document.getElementById('staffDashboard').style.display = 'block';
      document.getElementById('staffError').style.display = 'none';
    } else {
      document.getElementById('staffError').style.display = 'block';
    }
  }

  logoutBtn.addEventListener('click', () => {
    document.getElementById('staffLogin').style.display = 'block';
    document.getElementById('staffDashboard').style.display = 'none';
    passwordInput.value = '';
  });

  // Tab navigation
  const tabTitles = {
    promo: 'Promotions',
    content: 'Content',
    branding: 'Branding',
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
    });
  });

  // Save promo
  document.getElementById('savePromoBtn')?.addEventListener('click', () => {
    siteSettings.promoText = document.getElementById('promoInput').value.trim();
    siteSettings.promoCode = document.getElementById('promoCodeInput').value.trim().toUpperCase();
    siteSettings.promoActive = document.getElementById('promoActive').value === 'true';
    saveSettings();
    alert('Promotion saved!');
  });

  // Save hero message
  document.getElementById('saveHeroBtn')?.addEventListener('click', () => {
    siteSettings.heroMsg = document.getElementById('heroMsgInput').value.trim();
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

  grid.innerHTML = packages.map(pkg => {
    const isFree = pkg.total_price === 0;
    const hasDiscount = pkg.base_price > pkg.total_price && pkg.total_price > 0;
    const priceHtml = hasDiscount
      ? `<span class="original">${formatPrice(pkg.base_price)}</span>${formatPrice(pkg.total_price)}`
      : formatPrice(pkg.total_price);

    const image = pkg.image || (pkg.media && pkg.media[0]?.url);
    const desc = (pkg.description || '').replace(/<[^>]*>/g, '').slice(0, 110);
    const cat = pkg.category?.name || 'Script';

    return `
      <div class="product-card">
        ${hasDiscount ? '<div class="sale-badge">SALE</div>' : ''}
        ${image 
          ? `<img src="${image}" alt="${pkg.name}" class="product-image" loading="lazy" />`
          : `<div class="product-image-placeholder"><i class="fa-solid fa-code"></i></div>`}
        <div class="product-body">
          <div class="product-category">${cat}</div>
          <h3>${pkg.name}</h3>
          <p class="product-desc">${desc || 'Premium FiveM resource'}</p>
          <div class="product-footer">
            <span class="product-price ${isFree ? 'free' : ''}">${priceHtml}</span>
            <div class="product-actions">
              <button class="btn btn-primary btn-buy" onclick="addToCart(${pkg.id})">
                <i class="fa-solid fa-cart-plus"></i> Add
              </button>
              <a class="btn btn-secondary btn-buy" href="https://nz-roleplay.tebex.io/package/${pkg.id}" target="_blank" rel="noopener">
                <i class="fa-solid fa-bolt"></i> Buy
              </a>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/* ========== CART ========== */
function initCartUI() {
  document.getElementById('cartBtn').addEventListener('click', openCart);
  document.getElementById('cartClose').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('checkoutBtn').addEventListener('click', startCheckout);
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

function addToCart(packageId) {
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

/* ========== CHECKOUT (FiveM requires Cfx.re auth first) ========== */
async function startCheckout() {
  if (cart.length === 0) return;
  const btn = document.getElementById('checkoutBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Preparing...';

  try {
    const returnUrl = window.location.href.split('?')[0] + '?auth_return=1';

    // Create basket
    const basketRes = await fetch(`${API_BASE}/baskets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        complete_url: window.location.href.split('?')[0] + '?success=1',
        cancel_url: window.location.href.split('?')[0]
      })
    });
    if (!basketRes.ok) throw new Error('Could not create basket');
    const basketData = await basketRes.json();
    const basketIdent = basketData.data.ident;

    // Save pending cart + basket so we can finish after Cfx login
    sessionStorage.setItem('aegis-pending-cart', JSON.stringify(cart));
    sessionStorage.setItem('aegis-pending-basket', basketIdent);

    // Get auth URL (FiveM / Cfx.re login required before adding packages)
    const authRes = await fetch(
      `${API_BASE}/baskets/${basketIdent}/auth?returnUrl=${encodeURIComponent(returnUrl)}`
    );
    if (!authRes.ok) throw new Error('Could not get auth link');
    const authData = await authRes.json();

    // authData is usually an array of providers: [{ name: "FiveM", url: "..." }]
    const providers = Array.isArray(authData) ? authData : (authData.data || []);
    const fivem = providers.find(p => /fivem|cfx/i.test(p.name || '')) || providers[0];

    if (fivem?.url) {
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Redirecting to login...';
      window.location.href = fivem.url;
      return;
    }

    // Fallback if no auth provider returned
    throw new Error('No login provider available');
  } catch (err) {
    console.error(err);
    // Fallback: open official store
    alert('Please complete purchase on our main store. Opening Tebex...');
    window.open('https://nz-roleplay.tebex.io', '_blank');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-lock"></i> Checkout (Cfx Login)';
  }
}

// After Cfx.re login, Tebex sends user back with ?auth_return=1
async function finishCheckoutAfterAuth() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('auth_return') !== '1') return;

  const basketIdent = sessionStorage.getItem('aegis-pending-basket');
  const pending = JSON.parse(sessionStorage.getItem('aegis-pending-cart') || '[]');
  if (!basketIdent || !pending.length) return;

  // Clean URL
  window.history.replaceState({}, '', window.location.pathname);

  try {
    // Add each package now that basket is authorized
    for (const item of pending) {
      const res = await fetch(`https://headless.tebex.io/api/baskets/${basketIdent}/packages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ package_id: item.ident, quantity: 1 })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error('Add package failed', err);
      }
    }

    sessionStorage.removeItem('aegis-pending-cart');
    sessionStorage.removeItem('aegis-pending-basket');
    cart = [];
    saveCart();
    updateCartUI();

    // Launch checkout
    if (window.Tebex?.checkout) {
      window.Tebex.checkout.init({ ident: basketIdent });
      window.Tebex.checkout.launch();
    } else {
      window.location.href = `https://checkout.tebex.io/checkout/${basketIdent}`;
    }
  } catch (err) {
    console.error(err);
    alert('Could not complete checkout. Opening main store...');
    window.open('https://nz-roleplay.tebex.io', '_blank');
  }
}

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
