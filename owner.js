let shops = loadState(STORAGE_KEY_SHOPS, DEFAULT_SHOPS);
let products = loadState(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
let cart = loadState(STORAGE_KEY_CART, []);
let orders = loadState(STORAGE_KEY_ORDERS, []);
let autoPrintEnabled = localStorage.getItem('global_mall_autoprint_v6') === '1';
let knownOrderIds = null;

let loggedInShopId = null;
let targetShopIdFromQuery = null;
let pendingProductImages = [];

function saveOwnerData() {
  saveState(STORAGE_KEY_PRODUCTS, products);
  saveState(STORAGE_KEY_CART, cart);
  saveState(STORAGE_KEY_ORDERS, orders);
  syncToFirebase(STORAGE_KEY_PRODUCTS, products);
  syncToFirebase(STORAGE_KEY_ORDERS, orders);
}

function toggleAutoPrint(enabled) {
  autoPrintEnabled = !!enabled;
  localStorage.setItem('global_mall_autoprint_v6', autoPrintEnabled ? '1' : '0');
  showToast(autoPrintEnabled ? 'پرنتی خۆکارانە چالاک کرا' : 'پرنتی خۆکارانە ناچالاک کرا');
}

function dismissSellerAlert() {
  const el = document.getElementById('sellerNewOrderAlert');
  if (el) el.classList.remove('show');
}

function checkForNewShopOrders() {
  if (!loggedInShopId) return;
  const shopOrders = orders.filter(o => o.shopId === loggedInShopId);
  const currentIds = new Set(shopOrders.map(o => o.id));

  if (knownOrderIds === null) {
    knownOrderIds = currentIds;
    return;
  }

  const newlyArrived = shopOrders.filter(o => !knownOrderIds.has(o.id));
  if (newlyArrived.length > 0) {
    playNotificationTone();
    const banner = document.getElementById('sellerNewOrderAlert');
    const txt = document.getElementById('sellerNewOrderAlertText');
    if (banner && txt) {
      txt.textContent = `🔔 داواکاری نوێ هات (${newlyArrived.length} ئۆردەر) — موشتەری: ${newlyArrived[0].customerName}`;
      banner.classList.add('show');
    }
    showToast(`🔔 داواکاری نوێ لەلایەن «${newlyArrived[0].customerName}» گەیشت!`);

    if (autoPrintEnabled) {
      printSingleOrder(newlyArrived[0].id);
    }
  }
  knownOrderIds = currentIds;
}

function checkQueryShopTarget() {
  const params = new URLSearchParams(window.location.search);
  const shopParam = params.get('shop');
  if (shopParam) {
    const found = shops.find(s => s.id === shopParam || s.name === shopParam);
    if (found) {
      targetShopIdFromQuery = found.id;
      document.getElementById('ownerLoginHint').textContent =
        `چوونەژوورەوە بۆ دوکانی «${found.name}» — ناوی بەکارهێنەر و وشەی نهێنی تایبەت بە خۆی بنووسە.`;
    }
  }
}

function handleOwnerLogin(event) {
  event.preventDefault();
  shops = loadState(STORAGE_KEY_SHOPS, DEFAULT_SHOPS);
  const u = document.getElementById('ownerLoginUsername').value.trim();
  const p = document.getElementById('ownerLoginPassword').value.trim();

  const matched = shops.find(s =>
    String(s.username || '').trim().toLowerCase() === u.toLowerCase() &&
    String(s.password || '').trim() === p
  );

  if (!matched) {
    showToast('ناوی بەکارهێنەر یان وشەی نهێنی هەڵەیە');
    return;
  }

  if (targetShopIdFromQuery && matched.id !== targetShopIdFromQuery) {
    showToast('ئەم ناو و پاسۆردە هی ئەم دوکانە دیاریکراوە نییە');
    return;
  }

  loggedInShopId = matched.id;
  knownOrderIds = null;
  document.getElementById('ownerLoginForm').reset();
  syncOwnerAuthUI();
  showToast(`بەخێربێیت بۆ دوکانی «${matched.name}»`);
}

function logoutOwner() {
  loggedInShopId = null;
  knownOrderIds = null;
  syncOwnerAuthUI();
  showToast('چوویتە دەرەوە لە پانێڵی دوکان');
}

function renderOwnerStats() {
  const kpiGrid = document.getElementById('ownerKpiGrid');
  if (!kpiGrid || !loggedInShopId) return;

  const shopOrders = orders.filter(o =>
    o.shopId === loggedInShopId && (o.status || ORDER_STATUSES.PREPARING) !== ORDER_STATUSES.CANCELLED
  );
  const totalSales = shopOrders.reduce((s, o) => s + Number(o.total || 0), 0);

  const countMap = new Map();
  shopOrders.forEach(o => {
    const raw = String(o.items || '');
    raw.split('،').forEach(part => {
      const m = part.trim().match(/^(.*?)\s*\(x(\d+)\)$/);
      if (m) {
        const name = m[1].trim();
        const q = parseInt(m[2], 10) || 1;
        countMap.set(name, (countMap.get(name) || 0) + q);
      } else if (part.trim()) {
        countMap.set(part.trim(), (countMap.get(part.trim()) || 0) + 1);
      }
    });
  });

  let bestName = null;
  let bestQty = 0;
  countMap.forEach((qty, name) => {
    if (qty > bestQty) {
      bestQty = qty;
      bestName = name;
    }
  });

  kpiGrid.innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">کۆی فرۆشی دوکانەکەم</span>
      <span class="kpi-value">$${totalSales.toFixed(2)}</span>
      <span class="kpi-sub">لە ${shopOrders.length} داواکاری چالاک</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">🏆 پڕفرۆشترین کاڵای دوکانەکەم</span>
      <span class="kpi-value" style="font-size:17px;">${bestName ? escapeHtml(bestName) : 'هێشتا نییە'}</span>
      <span class="kpi-sub">${bestName ? `فرۆشراو: ${bestQty} دانە` : 'بە پێی داواکارییەکان'}</span>
    </div>
  `;
}

function syncOwnerAuthUI() {
  const loginCard = document.getElementById('ownerLoginCard');
  const workspace = document.getElementById('ownerWorkspace');
  const shop = shops.find(s => s.id === loggedInShopId);

  if (!shop) {
    loggedInShopId = null;
    loginCard.style.display = 'block';
    workspace.style.display = 'none';
    return;
  }

  loginCard.style.display = 'none';
  workspace.style.display = 'block';
  document.getElementById('loggedInShopTitle').textContent = shop.name;
  document.getElementById('loggedInShopMeta').textContent = `بەش: ${shop.category} • خاوەن کار: ${shop.owner} • بەکارهێنەر: ${shop.username}`;
  document.getElementById('openShopCustomerPageLink').href = getShopCustomerUrl(shop.id);

  const apToggle = document.getElementById('autoPrintToggle');
  if (apToggle) apToggle.checked = autoPrintEnabled;

  renderOwnerStats();
  renderOwnerProductsTable();
  renderOwnerOrdersTable();
}

function renderPendingThumbs() {
  const wrap = document.getElementById('ownerPendingThumbs');
  if (!wrap) return;
  wrap.innerHTML = '';
  pendingProductImages.forEach((src, idx) => {
    const img = document.createElement('img');
    img.src = src;
    img.className = 'multi-thumb-item active';
    img.title = 'کرتە بکە بۆ لابردن';
    img.onclick = () => {
      pendingProductImages.splice(idx, 1);
      renderPendingThumbs();
    };
    wrap.appendChild(img);
  });
}

function handleProductImageUpload(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;

  pendingProductImages = [];
  let loaded = 0;
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = () => {
      pendingProductImages.push(reader.result);
      loaded++;
      if (loaded === files.length) {
        document.getElementById('prodImage').value = `(${pendingProductImages.length} وێنەی فایل هەڵبژێردرا)`;
        renderPendingThumbs();
      }
    };
    reader.readAsDataURL(file);
  });
}

function handleAddProduct(event) {
  event.preventDefault();
  if (!loggedInShopId) {
    showToast('سەرەتا بچۆ ژوورەوە بە ناو و پاسۆردی دوکان');
    return;
  }
  const shop = shops.find(s => s.id === loggedInShopId);
  if (!shop) return;

  const name = document.getElementById('prodName').value.trim();
  const category = document.getElementById('prodCategory').value;
  const price = parseFloat(document.getElementById('prodPrice').value);
  const oldPriceRaw = parseFloat(document.getElementById('prodOldPrice').value);
  const oldPrice = !isNaN(oldPriceRaw) && oldPriceRaw > price ? oldPriceRaw : null;
  const urlInput = document.getElementById('prodImage').value.trim();
  const desc = document.getElementById('prodDesc').value.trim();

  let imagesList = [];
  if (pendingProductImages.length) {
    imagesList = pendingProductImages.slice();
  } else if (urlInput && !urlInput.startsWith('(')) {
    imagesList = urlInput.split(',').map(s => s.trim()).filter(Boolean);
  }

  if (!imagesList.length) {
    imagesList = [shop.logo || HERO_SLIDES[0].img];
  }

  const newProd = {
    id: 'prod-' + Date.now(),
    shopId: shop.id,
    name,
    category,
    price,
    oldPrice,
    desc,
    images: imagesList,
    img: imagesList[0]
  };

  products.unshift(newProd);
  saveOwnerData();

  document.getElementById('addProductForm').reset();
  pendingProductImages = [];
  renderPendingThumbs();
  renderOwnerProductsTable();
  showToast(`کاڵای «${name}» بە ${imagesList.length} وێنە زیادکرا`);
}

function printSingleProduct(prodId) {
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;
  const shop = shops.find(s => s.id === prod.shopId);
  const imgs = getProductImages(prod);

  const area = document.getElementById('printableItemArea');
  area.innerHTML = `
    <div style="border:2px solid #111; border-radius:16px; padding:20px; max-width:520px; margin:0 auto;">
      <div style="font-size:12px; font-weight:800; color:#1E6F43;">${escapeHtml(shop ? shop.name : 'مۆڵی جیهانی')} • بەشی ${escapeHtml(prod.category)}</div>
      <h2 style="font-size:22px; font-weight:900; margin:8px 0;">${escapeHtml(prod.name)}</h2>
      <p style="font-size:14px; color:#333; margin-bottom:12px;">${escapeHtml(prod.desc || '')}</p>
      <div style="font-size:20px; font-weight:900; margin-bottom:12px;">نرخ: $${Number(prod.price).toFixed(2)}</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${imgs.map(src => `<img src="${src}" alt="" style="width:120px; height:120px; object-fit:cover; border-radius:10px;" />`).join('')}
      </div>
    </div>
  `;

  document.body.classList.add('printing-item');
  window.print();
  setTimeout(() => {
    document.body.classList.remove('printing-item');
    area.innerHTML = '';
  }, 400);
}

function printSingleOrder(orderId) {
  const ord = orders.find(o => o.id === orderId);
  if (!ord) return;
  const shop = shops.find(s => s.id === ord.shopId);

  const area = document.getElementById('printableItemArea');
  area.innerHTML = `
    <div style="border:2px solid #111; border-radius:16px; padding:20px; max-width:520px; margin:0 auto;">
      <div style="font-size:13px; font-weight:900;">وەسڵی داواکاری — ${escapeHtml(shop ? shop.name : 'دوکان')}</div>
      <hr style="margin:10px 0;" />
      <p><strong>موشتەری:</strong> ${escapeHtml(ord.customerName)}</p>
      <p><strong>مۆبایل:</strong> ${escapeHtml(ord.customerPhone)}</p>
      <p><strong>ناونیشان:</strong> ${escapeHtml(ord.customerAddress)}</p>
      <p><strong>تێبینی موشتەری:</strong> ${escapeHtml(ord.customerNote || '-')}</p>
      <p><strong>کاڵاکان:</strong> ${escapeHtml(ord.items)}</p>
      <p><strong>کۆی گشتی:</strong> $${Number(ord.total || 0).toFixed(2)}</p>
      <p><strong>کاتی چاوەڕوانکراو:</strong> ${ord.estimatedTime ? escapeHtml(ord.estimatedTime) + ' خولەک' : 'دیاری نەکراوە'}</p>
      <p><strong>دۆخ:</strong> ${escapeHtml(ord.status || ORDER_STATUSES.PREPARING)}</p>
    </div>
  `;

  document.body.classList.add('printing-item');
  window.print();
  setTimeout(() => {
    document.body.classList.remove('printing-item');
    area.innerHTML = '';
  }, 400);
}

function renderOwnerProductsTable() {
  if (!loggedInShopId) return;
  const tbody = document.getElementById('ownerProductsTableBody');
  const list = products.filter(p => p.shopId === loggedInShopId);
  tbody.innerHTML = '';

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--ink-secondary); padding:20px;">هیچ کاڵایەک لەم دوکانەدا نییە.</td></tr>`;
    return;
  }

  list.forEach(prod => {
    const imgs = getProductImages(prod);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <div style="display:flex; gap:4px; align-items:center;">
          ${imgs.slice(0, 3).map(src => `<img src="${src}" alt="" style="width:38px; height:38px; border-radius:8px; object-fit:cover;" />`).join('')}
        </div>
      </td>
      <td><strong>${escapeHtml(prod.name)}</strong></td>
      <td>${escapeHtml(prod.category)}</td>
      <td>$${Number(prod.price).toFixed(2)}</td>
      <td>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="small-btn" onclick="printSingleProduct('${prod.id}')">🖨️ پرنتی کاڵا</button>
          <button type="button" class="small-btn danger" onclick="deleteProduct('${prod.id}')">سڕینەوە</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function updateOrderEstTime(orderId, minsVal) {
  const ord = orders.find(o => o.id === orderId);
  if (!ord) return;
  ord.estimatedTime = String(minsVal || '').trim();
  saveOwnerData();
  showToast('کاتی چاوەڕوانکراو بۆ موشتەری نوێ کرایەوە');
}

function updateOrderStatus(orderId, newStatus) {
  const ord = orders.find(o => o.id === orderId);
  if (!ord) return;

  if (newStatus === ORDER_STATUSES.CANCELLED) {
    const reasonInput = document.getElementById(`cancel-note-${orderId}`);
    const reason = (reasonInput ? reasonInput.value : ord.cancelReason || '').trim();
    if (!reason) {
      showToast('بۆ هەڵوەشانەوەی داواکاری دەبێت تێبینی (هۆکار) بنووسیت!');
      if (reasonInput) reasonInput.focus();
      renderOwnerOrdersTable();
      return;
    }
    ord.cancelReason = reason;
  }

  ord.status = newStatus;
  saveOwnerData();
  renderOwnerStats();
  renderOwnerOrdersTable();
  showToast(`دۆخی داواکاری گۆڕدرا بۆ: ${newStatus}`);
}

function saveCancelReasonNote(orderId, noteText) {
  const ord = orders.find(o => o.id === orderId);
  if (!ord) return;
  ord.cancelReason = String(noteText || '').trim();
  saveOwnerData();
}

function renderOwnerOrdersTable() {
  if (!loggedInShopId) return;
  const tbody = document.getElementById('ownerOrdersTableBody');
  const list = orders.filter(o => o.shopId === loggedInShopId);
  tbody.innerHTML = '';

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--ink-secondary); padding:20px;">هیچ ئۆردەرێک بۆ ئەم دوکانە تۆمار نەکراوە.</td></tr>`;
    return;
  }

  list.forEach(ord => {
    const currentStatus = ord.status || ORDER_STATUSES.PREPARING;
    const isCancelled = currentStatus === ORDER_STATUSES.CANCELLED;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <strong>${escapeHtml(ord.customerName)}</strong><br/>
        <span style="font-size:12px; color:var(--ink-secondary);">${escapeHtml(ord.customerPhone)}</span>
      </td>
      <td>
        <div>${escapeHtml(ord.customerAddress)}</div>
        <div style="font-size:11.5px; color:var(--ink-secondary);">تێبینی: ${escapeHtml(ord.customerNote || '-')}</div>
      </td>
      <td>${escapeHtml(ord.items)}</td>
      <td><strong>$${Number(ord.total || 0).toFixed(2)}</strong></td>
      <td>
        <input type="number" min="1" max="600" class="field-input" style="width:86px; padding:6px 8px; font-size:12px;"
          value="${escapeHtml(ord.estimatedTime || '')}"
          placeholder="خولەک"
          onchange="updateOrderEstTime('${ord.id}', this.value)" />
      </td>
      <td>
        <div style="display:flex; flex-direction:column; gap:6px; min-width:170px;">
          <select class="field-select" style="padding:6px 8px; font-size:12px;" onchange="updateOrderStatus('${ord.id}', this.value)">
            <option value="${ORDER_STATUSES.PREPARING}" ${currentStatus === ORDER_STATUSES.PREPARING ? 'selected' : ''}>${ORDER_STATUSES.PREPARING}</option>
            <option value="${ORDER_STATUSES.SENT}" ${currentStatus === ORDER_STATUSES.SENT ? 'selected' : ''}>${ORDER_STATUSES.SENT}</option>
            <option value="${ORDER_STATUSES.DELIVERED}" ${currentStatus === ORDER_STATUSES.DELIVERED ? 'selected' : ''}>${ORDER_STATUSES.DELIVERED}</option>
            <option value="${ORDER_STATUSES.CANCELLED}" ${isCancelled ? 'selected' : ''}>${ORDER_STATUSES.CANCELLED}</option>
          </select>
          <input type="text" id="cancel-note-${ord.id}" class="field-input"
            style="padding:6px 8px; font-size:11.5px; ${isCancelled ? 'border-color:#C81E1E;' : ''}"
            value="${escapeHtml(ord.cancelReason || '')}"
            placeholder="تێبینی هەڵوەشانەوە (مەرجە بۆ هەڵوەشانەوە)..."
            onchange="saveCancelReasonNote('${ord.id}', this.value)" />
        </div>
      </td>
      <td>
        <button type="button" class="small-btn" onclick="printSingleOrder('${ord.id}')">🖨️ پرنت</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function deleteProduct(prodId) {
  products = products.filter(p => p.id !== prodId);
  cart = cart.filter(c => c.id !== prodId);
  saveOwnerData();
  renderOwnerProductsTable();
  renderOwnerStats();
  showToast('کاڵاکە سڕایەوە');
}

subscribeToFirebaseCollection(STORAGE_KEY_SHOPS, DEFAULT_SHOPS, latestShops => {
  shops = latestShops;
  checkQueryShopTarget();
  syncOwnerAuthUI();
});

subscribeToFirebaseCollection(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS, latestProducts => {
  products = latestProducts;
  if (loggedInShopId) {
    renderOwnerProductsTable();
    renderOwnerStats();
  }
});

subscribeToFirebaseCollection(STORAGE_KEY_ORDERS, [], latestOrders => {
  orders = latestOrders;
  if (loggedInShopId) {
    checkForNewShopOrders();
    renderOwnerStats();
    renderOwnerOrdersTable();
  }
});

checkQueryShopTarget();
syncOwnerAuthUI();
