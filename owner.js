let shops = loadState(STORAGE_KEY_SHOPS, DEFAULT_SHOPS);
let products = loadState(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
let cart = loadState(STORAGE_KEY_CART, []);
let orders = loadState(STORAGE_KEY_ORDERS, []);

let loggedInShopId = null;
let targetShopIdFromQuery = null;
let pendingProductImageDataUrl = '';

function saveOwnerData() {
  saveState(STORAGE_KEY_PRODUCTS, products);
  saveState(STORAGE_KEY_CART, cart);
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
  document.getElementById('ownerLoginForm').reset();
  syncOwnerAuthUI();
  showToast(`بەخێربێیت بۆ دوکانی «${matched.name}»`);
}

function logoutOwner() {
  loggedInShopId = null;
  syncOwnerAuthUI();
  showToast('چوویتە دەرەوە لە پانێڵی دوکان');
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

  renderOwnerProductsTable();
  renderOwnerOrdersTable();
}

function handleProductImageUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pendingProductImageDataUrl = reader.result;
    document.getElementById('prodImage').value = '(وێنەی فایل هەڵبژێردرا)';
  };
  reader.readAsDataURL(file);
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

  let imgSrc = HERO_SLIDES[0].img;
  if (pendingProductImageDataUrl) {
    imgSrc = pendingProductImageDataUrl;
  } else if (urlInput && urlInput !== '(وێنەی فایل هەڵبژێردرا)') {
    imgSrc = urlInput;
  } else if (shop && shop.logo) {
    imgSrc = shop.logo;
  }

  const newProd = {
    id: 'prod-' + Date.now(),
    shopId: shop.id,
    name,
    category,
    price,
    oldPrice,
    desc,
    img: imgSrc
  };

  products.unshift(newProd);
  saveOwnerData();

  document.getElementById('addProductForm').reset();
  pendingProductImageDataUrl = '';
  renderOwnerProductsTable();
  showToast(`کاڵای «${name}» بۆ ناو دوکان زیادکرا`);
}

function renderOwnerProductsTable() {
  if (!loggedInShopId) return;
  products = loadState(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
  const tbody = document.getElementById('ownerProductsTableBody');
  const list = products.filter(p => p.shopId === loggedInShopId);
  tbody.innerHTML = '';

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--ink-secondary); padding:20px;">هیچ کاڵایەک لەم دوکانەدا نییە.</td></tr>`;
    return;
  }

  list.forEach(prod => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><img src="${prod.img || HERO_SLIDES[0].img}" alt="" style="width:42px; height:42px; border-radius:8px; object-fit:cover;" /></td>
      <td><strong>${escapeHtml(prod.name)}</strong></td>
      <td>${escapeHtml(prod.category)}</td>
      <td>$${Number(prod.price).toFixed(2)}</td>
      <td><button type="button" class="small-btn danger" onclick="deleteProduct('${prod.id}')">سڕینەوە</button></td>
    `;
    tbody.appendChild(tr);
  });
}

function renderOwnerOrdersTable() {
  if (!loggedInShopId) return;
  orders = loadState(STORAGE_KEY_ORDERS, []);
  const tbody = document.getElementById('ownerOrdersTableBody');
  const list = orders.filter(o => o.shopId === loggedInShopId);
  tbody.innerHTML = '';

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--ink-secondary); padding:20px;">هیچ ئۆردەرێک بۆ ئەم دوکانە تۆمار نەکراوە.</td></tr>`;
    return;
  }

  list.forEach(ord => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(ord.customerName)}</strong></td>
      <td>${escapeHtml(ord.customerAddress)}</td>
      <td>${escapeHtml(ord.customerPhone)}</td>
      <td>${escapeHtml(ord.customerNote || '-')}</td>
      <td>${escapeHtml(ord.items)}</td>
      <td><strong>$${Number(ord.total).toFixed(2)}</strong></td>
    `;
    tbody.appendChild(tr);
  });
}

function deleteProduct(prodId) {
  products = products.filter(p => p.id !== prodId);
  cart = cart.filter(c => c.id !== prodId);
  saveOwnerData();
  renderOwnerProductsTable();
  showToast('کاڵاکە سڕایەوە');
}

checkQueryShopTarget();
syncOwnerAuthUI();
