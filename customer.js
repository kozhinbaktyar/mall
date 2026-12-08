let shops = loadState(STORAGE_KEY_SHOPS, DEFAULT_SHOPS);
let products = loadState(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
let cart = loadState(STORAGE_KEY_CART, []);
let orders = loadState(STORAGE_KEY_ORDERS, []);

let activeHeroIdx = 0;
let activeShopCategory = 'هەموو';
let selectedShopId = null;
let focusedSingleShopId = null;
let shopsLayout = 'grid';
let activeProductCategory = 'هەموو';

function saveCustomerData() {
  saveState(STORAGE_KEY_CART, cart);
  saveState(STORAGE_KEY_ORDERS, orders);
}

function checkUrlForFocusedShop() {
  const params = new URLSearchParams(window.location.search);
  let shopParam = params.get('shop');
  if (!shopParam && window.location.hash.startsWith('#shop=')) {
    shopParam = decodeURIComponent(window.location.hash.replace('#shop=', ''));
  }
  if (shopParam) {
    const found = shops.find(s => s.id === shopParam || s.name === shopParam);
    if (found) {
      activateFocusedShop(found.id);
      return;
    }
  }
  focusedSingleShopId = null;
  updateFocusedShopUI();
}

function activateFocusedShop(shopId) {
  focusedSingleShopId = shopId;
  selectedShopId = shopId;
  updateFocusedShopUI();
  renderShopsSection();
  renderCatalog();
}

function exitFocusedShop() {
  focusedSingleShopId = null;
  selectedShopId = null;
  const cleanUrl = window.location.href.split('?')[0].split('#')[0];
  window.history.replaceState({}, '', cleanUrl);
  updateFocusedShopUI();
  renderShopsSection();
  renderCatalog();
}

function updateFocusedShopUI() {
  const banner = document.getElementById('focusedShopBanner');
  const hero = document.getElementById('heroSection');
  const promo = document.getElementById('promoGridSection');

  if (!focusedSingleShopId) {
    banner.classList.remove('active');
    hero.style.display = 'block';
    promo.style.display = 'grid';
    return;
  }

  const shop = shops.find(s => s.id === focusedSingleShopId);
  if (!shop) {
    focusedSingleShopId = null;
    banner.classList.remove('active');
    return;
  }

  banner.classList.add('active');
  hero.style.display = 'none';
  promo.style.display = 'none';

  const logoHolder = document.getElementById('focusedShopLogo');
  if (shop.logo) {
    logoHolder.innerHTML = `<img src="${shop.logo}" alt="${escapeHtml(shop.name)}" />`;
  } else {
    logoHolder.textContent = shop.name.trim().charAt(0) || 'د';
  }

  document.getElementById('focusedShopName').textContent = shop.name;
  document.getElementById('focusedShopMetaText').textContent = `بەش: ${shop.category} • خاوەن کار: ${shop.owner}`;
}

function renderHero() {
  const slide = HERO_SLIDES[activeHeroIdx];
  document.getElementById('heroKicker').textContent = slide.kicker;
  document.getElementById('heroTitle').innerHTML = slide.title;
  document.getElementById('heroDesc').textContent = slide.desc;
  document.getElementById('heroCtaLabel').textContent = slide.cta;
  document.getElementById('heroCircleImg').src = slide.img;

  const dotsEl = document.getElementById('heroDots');
  dotsEl.innerHTML = '';
  HERO_SLIDES.forEach((_, idx) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = `hero-dot ${idx === activeHeroIdx ? 'active' : ''}`;
    dot.onclick = () => {
      activeHeroIdx = idx;
      renderHero();
    };
    dotsEl.appendChild(dot);
  });
}

setInterval(() => {
  activeHeroIdx = (activeHeroIdx + 1) % HERO_SLIDES.length;
  renderHero();
}, 6000);

function setShopsLayout(mode) {
  shopsLayout = mode;
  document.getElementById('gridViewBtn').classList.toggle('active', mode === 'grid');
  document.getElementById('listViewBtn').classList.toggle('active', mode === 'list');
  renderShopsSection();
}

function cycleSelectedShop(step) {
  const list = getVisibleShopsList();
  if (!list.length) return;
  const currentIdx = list.findIndex(s => s.id === selectedShopId);
  const nextIdx = currentIdx === -1 ? 0 : (currentIdx + step + list.length) % list.length;
  selectedShopId = list[nextIdx].id;
  renderShopsSection();
  renderCatalog();
}

function getVisibleShopsList() {
  if (focusedSingleShopId) {
    return shops.filter(s => s.id === focusedSingleShopId);
  }
  return activeShopCategory === 'هەموو'
    ? shops
    : shops.filter(s => s.category === activeShopCategory);
}

function renderShopsSection() {
  const visibleShops = getVisibleShopsList();
  document.getElementById('shopsTotalCount').textContent = visibleShops.length;

  const tabsWrap = document.getElementById('shopCategoryTabs');
  const cats = ['هەموو', ...new Set(shops.map(s => s.category))];
  tabsWrap.innerHTML = '';
  cats.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `shop-cat-tab ${activeShopCategory === cat ? 'active' : ''}`;
    btn.textContent = cat;
    btn.onclick = () => {
      activeShopCategory = cat;
      renderShopsSection();
    };
    tabsWrap.appendChild(btn);
  });

  const track = document.getElementById('shopsTrack');
  track.classList.toggle('list-mode', shopsLayout === 'list');
  track.innerHTML = '';

  visibleShops.forEach(shop => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `capsule-shop-card ${selectedShopId === shop.id ? 'selected' : ''}`;
    card.onclick = () => {
      if (focusedSingleShopId) return;
      selectedShopId = selectedShopId === shop.id ? null : shop.id;
      renderShopsSection();
      renderCatalog();
    };

    const avatarHtml = shop.logo
      ? `<img src="${shop.logo}" alt="${escapeHtml(shop.name)}" />`
      : escapeHtml(shop.name.trim().charAt(0) || 'د');

    card.innerHTML = `
      <div class="shop-logo-avatar">${avatarHtml}</div>
      <div class="shop-card-info">
        <div class="shop-card-name">${escapeHtml(shop.name)}</div>
        <div class="shop-card-cat">${escapeHtml(shop.category)}</div>
      </div>
      <span class="verified-chip">باوەڕپێکراو</span>
    `;
    track.appendChild(card);
  });
}

function filterByCategory(cat) {
  if (focusedSingleShopId) return;
  activeProductCategory = cat;
  renderCatalog();
  scrollToCatalog();
}

function scrollToCatalog() {
  document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
}

function renderCatalog() {
  const searchQuery = (document.getElementById('globalSearchInput').value || '').trim().toLowerCase();

  const pillsWrap = document.getElementById('productCategoryPills');
  const cats = ['هەموو', ...new Set(products.map(p => p.category))];
  pillsWrap.innerHTML = '';
  cats.forEach(cat => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-pill ${activeProductCategory === cat ? 'active' : ''}`;
    btn.textContent = cat;
    btn.onclick = () => {
      activeProductCategory = cat;
      renderCatalog();
    };
    pillsWrap.appendChild(btn);
  });

  let filtered = products.slice();

  if (focusedSingleShopId) {
    filtered = filtered.filter(p => p.shopId === focusedSingleShopId);
  } else if (selectedShopId) {
    filtered = filtered.filter(p => p.shopId === selectedShopId);
  }

  if (activeProductCategory !== 'هەموو') {
    filtered = filtered.filter(p => p.category === activeProductCategory);
  }

  if (searchQuery) {
    filtered = filtered.filter(p => {
      const shop = shops.find(s => s.id === p.shopId);
      const shopName = shop ? shop.name.toLowerCase() : '';
      return p.name.toLowerCase().includes(searchQuery) ||
             p.category.toLowerCase().includes(searchQuery) ||
             shopName.includes(searchQuery);
    });
  }

  const titleEl = document.getElementById('catalogTitle');
  if (focusedSingleShopId) {
    const s = shops.find(x => x.id === focusedSingleShopId);
    titleEl.textContent = s ? `کاڵاکانی دوکانی ${s.name}` : 'کاڵاکانی دوکان';
  } else if (selectedShopId) {
    const s = shops.find(x => x.id === selectedShopId);
    titleEl.textContent = s ? `کاڵاکانی دوکانی ${s.name}` : 'کاڵاکان';
  } else {
    titleEl.textContent = activeProductCategory === 'هەموو' ? 'هەموو کاڵاکان' : `کاڵاکانی بەشی ${activeProductCategory}`;
  }

  const grid = document.getElementById('productsGrid');
  grid.innerHTML = '';

  if (!filtered.length) {
    grid.innerHTML = `<div style="grid-column:1/-1; padding:32px; text-align:center; background:var(--bg-soft); border-radius:16px; color:var(--ink-secondary); font-weight:700;">هیچ کاڵایەک نەدۆزرایەوە بۆ ئەم فلتەرە.</div>`;
    return;
  }

  filtered.forEach(prod => {
    const shop = shops.find(s => s.id === prod.shopId);
    const inCart = cart.find(c => c.id === prod.id);
    const discountPct = prod.oldPrice && prod.oldPrice > prod.price
      ? Math.round(((prod.oldPrice - prod.price) / prod.oldPrice) * 100)
      : 0;

    const card = document.createElement('article');
    card.className = 'product-card';
    card.innerHTML = `
      <div>
        <div class="product-img-box" onclick="openProductModal('${prod.id}')">
          ${discountPct > 0 ? `<span class="discount-chip">-${discountPct}%</span>` : ''}
          <img id="prod-img-${prod.id}" src="${prod.img || HERO_SLIDES[0].img}" alt="${escapeHtml(prod.name)}" />
        </div>
        <div class="product-shop-tag" style="margin-top:10px;">${escapeHtml(shop ? shop.name : 'مۆڵی جیهانی')}</div>
        <h3 class="product-name" onclick="openProductModal('${prod.id}')">${escapeHtml(prod.name)}</h3>
      </div>

      <div class="product-price-row">
        <div>
          <span class="price-current">$${Number(prod.price).toFixed(2)}</span>
          ${prod.oldPrice && prod.oldPrice > prod.price ? `<span class="price-old">$${Number(prod.oldPrice).toFixed(2)}</span>` : ''}
        </div>
        <div id="prod-action-${prod.id}">
          ${inCart ? renderStepperHtml(prod.id, inCart.qty) : `<button type="button" class="add-plus-btn" onclick="addToCartWithFly('${prod.id}', document.getElementById('prod-img-${prod.id}'))">+</button>`}
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

function renderStepperHtml(prodId, qty) {
  return `
    <div class="qty-stepper">
      <button type="button" onclick="changeCartQty('${prodId}', -1)">-</button>
      <span>${qty}</span>
      <button type="button" onclick="changeCartQty('${prodId}', 1)">+</button>
    </div>
  `;
}

function runFlyToCartAnimation(sourceEl, imgSrc) {
  const cartBtn = document.getElementById('cartTriggerBtn');
  if (!cartBtn) return;

  const startRect = sourceEl
    ? sourceEl.getBoundingClientRect()
    : { left: window.innerWidth / 2 - 40, top: window.innerHeight / 2 - 40, width: 80, height: 80 };
  const targetRect = cartBtn.getBoundingClientRect();

  const flyer = document.createElement('img');
  flyer.src = imgSrc || HERO_SLIDES[0].img;
  flyer.className = 'flying-cart-img';
  flyer.style.left = `${startRect.left}px`;
  flyer.style.top = `${startRect.top}px`;
  flyer.style.width = `${Math.min(110, Math.max(64, startRect.width * 0.55))}px`;
  flyer.style.height = `${Math.min(110, Math.max(64, startRect.height * 0.55))}px`;
  flyer.style.opacity = '0.96';
  document.body.appendChild(flyer);

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const dx = (targetRect.left + targetRect.width / 2) - (startRect.left + 40);
      const dy = (targetRect.top + targetRect.height / 2) - (startRect.top + 40);
      flyer.style.transform = `translate(${dx}px, ${dy}px) scale(0.22) rotate(12deg)`;
      flyer.style.borderRadius = '50%';
      flyer.style.opacity = '0.25';
    });
  });

  setTimeout(() => {
    flyer.remove();
    cartBtn.classList.remove('bump');
    void cartBtn.offsetWidth;
    cartBtn.classList.add('bump');
  }, 1150);
}

function addToCartWithFly(prodId, sourceImgEl) {
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;

  runFlyToCartAnimation(sourceImgEl, prod.img);

  const existing = cart.find(c => c.id === prodId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      id: prod.id,
      shopId: prod.shopId,
      name: prod.name,
      price: Number(prod.price),
      img: prod.img,
      qty: 1
    });
  }
  saveCustomerData();
  updateCartBadge();
  renderCatalog();
  renderCartDrawer();
  showToast(`«${prod.name}» زیادکرا بۆ سەبەتە`);
}

function changeCartQty(prodId, delta) {
  const idx = cart.findIndex(c => c.id === prodId);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) {
    cart.splice(idx, 1);
  }
  saveCustomerData();
  updateCartBadge();
  renderCatalog();
  renderCartDrawer();
}

function updateCartBadge() {
  const totalQty = cart.reduce((acc, item) => acc + item.qty, 0);
  document.getElementById('cartCountBadge').textContent = totalQty;
}

function openCart() {
  renderCartDrawer();
  document.getElementById('cartBackdrop').classList.add('open');
}

function closeCart() {
  document.getElementById('cartBackdrop').classList.remove('open');
}

function renderCartDrawer() {
  const listEl = document.getElementById('cartItemsList');
  const totalEl = document.getElementById('cartTotalPrice');

  if (!cart.length) {
    listEl.innerHTML = `<div style="text-align:center; padding:40px 12px; color:var(--ink-secondary); font-weight:700;">سەبەتەکەت بەتاڵە.</div>`;
    totalEl.textContent = '$0.00';
    return;
  }

  let sum = 0;
  listEl.innerHTML = '';
  cart.forEach(item => {
    sum += item.price * item.qty;
    const row = document.createElement('div');
    row.className = 'cart-row';
    row.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px; min-width:0;">
        <img src="${item.img || HERO_SLIDES[0].img}" alt="" style="width:46px; height:46px; border-radius:10px; object-fit:cover; flex-shrink:0;" />
        <div style="min-width:0;">
          <div style="font-weight:800; font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(item.name)}</div>
          <div style="font-size:12px; color:var(--ink-secondary);">$${(item.price * item.qty).toFixed(2)}</div>
        </div>
      </div>
      ${renderStepperHtml(item.id, item.qty)}
    `;
    listEl.appendChild(row);
  });
  totalEl.textContent = `$${sum.toFixed(2)}`;
}

/* Customer Checkout Modal (Only: Name, Address, Phone, Note) */
function openCheckoutModal() {
  if (!cart.length) {
    showToast('سەبەتەکەت بەتاڵە');
    return;
  }
  closeCart();
  document.getElementById('checkoutModal').classList.add('open');
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal').classList.remove('open');
}

function submitCustomerOrder(event) {
  event.preventDefault();
  if (!cart.length) return;

  const customerName = document.getElementById('custName').value.trim();
  const customerAddress = document.getElementById('custAddress').value.trim();
  const customerPhone = document.getElementById('custPhone').value.trim();
  const customerNote = document.getElementById('custNote').value.trim();

  if (!customerName || !customerAddress || !customerPhone) return;

  orders = loadState(STORAGE_KEY_ORDERS, orders);

  const groupedByShop = {};
  cart.forEach(item => {
    const prod = products.find(p => p.id === item.id);
    const sid = item.shopId || (prod ? prod.shopId : 'general');
    if (!groupedByShop[sid]) groupedByShop[sid] = [];
    groupedByShop[sid].push(item);
  });

  Object.keys(groupedByShop).forEach(sid => {
    const shopItems = groupedByShop[sid];
    const total = shopItems.reduce((acc, it) => acc + it.price * it.qty, 0);
    orders.unshift({
      id: 'ord-' + Date.now() + '-' + sid,
      shopId: sid,
      customerName,
      customerAddress,
      customerPhone,
      customerNote,
      items: shopItems.map(i => `${i.name} (x${i.qty})`).join('، '),
      total: Number(total.toFixed(2)),
      createdAt: new Date().toLocaleString()
    });
  });

  cart = [];
  saveCustomerData();
  updateCartBadge();
  renderCatalog();
  renderCartDrawer();
  document.getElementById('customerOrderForm').reset();
  closeCheckoutModal();
  showToast('ئۆردەرەکەت بە سەرکەوتوویی تۆمار کرا!');
}

function openProductModal(prodId) {
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;
  const shop = shops.find(s => s.id === prod.shopId);

  document.getElementById('modalProductShop').textContent = shop ? `دوکان: ${shop.name}` : 'مۆڵی جیهانی';
  const imgEl = document.getElementById('modalProductImg');
  imgEl.src = prod.img || HERO_SLIDES[0].img;
  document.getElementById('modalProductTitle').textContent = prod.name;
  document.getElementById('modalProductDesc').textContent = prod.desc || 'کاڵای کوالێتی بەرز لە ناو مۆڵی جیهانی.';
  document.getElementById('modalProductPrice').innerHTML = `$${Number(prod.price).toFixed(2)} ${prod.oldPrice && prod.oldPrice > prod.price ? `<span class="price-old">$${Number(prod.oldPrice).toFixed(2)}</span>` : ''}`;

  const addBtn = document.getElementById('modalAddToCartBtn');
  addBtn.onclick = () => {
    addToCartWithFly(prod.id, imgEl);
    closeProductModal();
  };

  document.getElementById('productModal').classList.add('open');
}

function closeProductModal() {
  document.getElementById('productModal').classList.remove('open');
}

renderHero();
checkUrlForFocusedShop();
renderShopsSection();
renderCatalog();
updateCartBadge();
