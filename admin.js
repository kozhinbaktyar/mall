let shops = loadState(STORAGE_KEY_SHOPS, DEFAULT_SHOPS);
let products = loadState(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
let orders = loadState(STORAGE_KEY_ORDERS, []);
let pendingShopLogoDataUrl = '';
let lastCreatedShopObj = null;

function saveAdminData() {
  saveState(STORAGE_KEY_SHOPS, shops);
  saveState(STORAGE_KEY_PRODUCTS, products);
  syncToFirebase(STORAGE_KEY_SHOPS, shops);
  syncToFirebase(STORAGE_KEY_PRODUCTS, products);
}

function getOrderDateKey(ord) {
  if (ord.dateKey) return ord.dateKey;
  if (ord.createdAtIso) return getLocalDateKey(ord.createdAtIso);
  if (ord.createdAt) {
    const parsed = new Date(ord.createdAt);
    if (!isNaN(parsed.getTime())) return getLocalDateKey(parsed);
  }
  return getLocalDateKey(new Date());
}

function parseOrderLineItems(ord) {
  if (Array.isArray(ord.lineItems) && ord.lineItems.length) {
    return ord.lineItems;
  }
  const raw = String(ord.items || '');
  if (!raw.trim()) return [];
  return raw.split('،').map(part => {
    const match = part.trim().match(/^(.*?)\s*\(x(\d+)\)$/);
    if (match) {
      return { name: match[1].trim(), qty: parseInt(match[2], 10) || 1 };
    }
    return { name: part.trim(), qty: 1 };
  });
}

function setAdminDateToday() {
  const inp = document.getElementById('adminReportDateInput');
  if (inp) inp.value = getLocalDateKey(new Date());
  renderAdminDashboard();
}

function setAdminDateAll() {
  const inp = document.getElementById('adminReportDateInput');
  if (inp) inp.value = '';
  renderAdminDashboard();
}

function syncAdminShopFilterOptions() {
  const sel = document.getElementById('adminReportShopFilter');
  if (!sel) return;
  const prev = sel.value || 'ALL';
  sel.innerHTML = `<option value="ALL">هەموو دوکانەکان</option>`;
  shops.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.name;
    sel.appendChild(opt);
  });
  sel.value = Array.from(sel.options).some(o => o.value === prev) ? prev : 'ALL';
}

function renderAdminDashboard() {
  syncAdminShopFilterOptions();
  const kpiGrid = document.getElementById('adminKpiGrid');
  const tbody = document.getElementById('adminShopSalesTableBody');
  if (!kpiGrid || !tbody) return;

  const selectedDate = (document.getElementById('adminReportDateInput')?.value || '').trim();
  const selectedShopId = (document.getElementById('adminReportShopFilter')?.value || 'ALL');

  const validOrders = orders.filter(o => (o.status || ORDER_STATUSES.PREPARING) !== ORDER_STATUSES.CANCELLED);
  const filteredOrders = validOrders.filter(o => {
    const matchDate = !selectedDate || getOrderDateKey(o) === selectedDate;
    const matchShop = selectedShopId === 'ALL' || o.shopId === selectedShopId;
    return matchDate && matchShop;
  });

  const totalRevenue = filteredOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const totalOrderCount = filteredOrders.length;

  // Compute top selling item & its shop
  const itemSalesMap = new Map();
  filteredOrders.forEach(o => {
    const shopObj = shops.find(s => s.id === o.shopId);
    const shopName = shopObj ? shopObj.name : o.shopId;
    const lines = parseOrderLineItems(o);
    lines.forEach(li => {
      const key = `${o.shopId}__${li.name}`;
      const existing = itemSalesMap.get(key) || { name: li.name, shopName, qty: 0 };
      existing.qty += Number(li.qty || 1);
      itemSalesMap.set(key, existing);
    });
  });

  let topItem = null;
  itemSalesMap.forEach(entry => {
    if (!topItem || entry.qty > topItem.qty) {
      topItem = entry;
    }
  });

  const dateLabel = selectedDate ? `ڕێکەوتی ${selectedDate}` : 'هەموو ڕۆژەکان';

  kpiGrid.innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">کۆی فرۆشتن (${escapeHtml(dateLabel)})</span>
      <span class="kpi-value">$${totalRevenue.toFixed(2)}</span>
      <span class="kpi-sub">لە ${totalOrderCount} داواکاری چالاک</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">ژمارەی دوکانەکان</span>
      <span class="kpi-value">${shops.length}</span>
      <span class="kpi-sub">دوکانی تۆمارکراو لە مۆڵ</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">🏆 پڕفرۆشترین کاڵا</span>
      <span class="kpi-value" style="font-size:17px;">${topItem ? escapeHtml(topItem.name) : 'هیچ فرۆشێک نییە'}</span>
      <span class="kpi-sub">${topItem ? `فرۆشراو: ${topItem.qty} دانە • دوکان: ${escapeHtml(topItem.shopName)}` : 'بە پێی فلتەری هەڵبژێردراو'}</span>
    </div>
  `;

  // Shop-by-shop breakdown
  tbody.innerHTML = '';
  const targetShops = selectedShopId === 'ALL' ? shops : shops.filter(s => s.id === selectedShopId);

  targetShops.forEach(shop => {
    const shopOrders = filteredOrders.filter(o => o.shopId === shop.id);
    const shopRev = shopOrders.reduce((acc, x) => acc + Number(x.total || 0), 0);
    const pct = totalRevenue > 0 ? ((shopRev / totalRevenue) * 100).toFixed(1) : '0.0';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(shop.name)}</strong></td>
      <td>${escapeHtml(shop.category)}</td>
      <td>${shopOrders.length}</td>
      <td><strong>$${shopRev.toFixed(2)}</strong></td>
      <td>${pct}%</td>
    `;
    tbody.appendChild(tr);
  });
}

function getShopOwnerLoginUrl(shopId) {
  return `${getBaseDirectoryUrl()}owner.html?shop=${encodeURIComponent(shopId)}`;
}

function handleShopLogoUpload(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    pendingShopLogoDataUrl = reader.result;
    document.getElementById('newShopLogoPreview').innerHTML = `<img src="${pendingShopLogoDataUrl}" alt="لۆگۆ" />`;
  };
  reader.readAsDataURL(file);
}

function clearShopLogoPreview() {
  pendingShopLogoDataUrl = '';
  const input = document.getElementById('newShopLogoFile');
  if (input) input.value = '';
  const nameVal = (document.getElementById('newShopName').value || '').trim();
  document.getElementById('newShopLogoPreview').textContent = nameVal ? nameVal.charAt(0) : 'ش';
}

function slugifyId(text) {
  const clean = text.toLowerCase().trim().replace(/[^\w\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '');
  return clean || ('shop-' + Date.now());
}

function handleCreateShop(event) {
  event.preventDefault();
  const name = document.getElementById('newShopName').value.trim();
  const owner = document.getElementById('newShopOwner').value.trim();
  const category = document.getElementById('newShopCategory').value;
  const username = document.getElementById('newShopUsername').value.trim();
  const password = document.getElementById('newShopPassword').value.trim();

  if (!name || !owner || !username || !password) return;

  let baseId = slugifyId(name);
  let uniqueId = baseId;
  let counter = 1;
  while (shops.some(s => s.id === uniqueId)) {
    uniqueId = `${baseId}-${counter++}`;
  }

  const newShop = {
    id: uniqueId,
    name,
    owner,
    category,
    username,
    password,
    logo: pendingShopLogoDataUrl || '',
    verified: true
  };

  shops.unshift(newShop);
  saveAdminData();

  lastCreatedShopObj = newShop;
  showInstantCreatedQr(newShop);

  document.getElementById('createShopForm').reset();
  clearShopLogoPreview();
  renderAdminShopsTable();
  renderAdminDashboard();
  showToast(`دوکانی «${name}» بە ناو و پاسۆرد دروست کرا`);
}

function showInstantCreatedQr(shop) {
  const box = document.getElementById('createdShopQrBox');
  const customerUrl = getShopCustomerUrl(shop.id);
  const ownerUrl = getShopOwnerLoginUrl(shop.id);

  document.getElementById('createdShopTitle').textContent = `${shop.name} (${shop.category})`;
  document.getElementById('createdShopCredentialsText').textContent = `ناوی بەکارهێنەر: ${shop.username} • وشەی نهێنی: ${shop.password}`;
  document.getElementById('createdShopCustomerLinkText').textContent = `لینکی موشتەری: ${customerUrl}`;
  document.getElementById('createdShopOwnerLinkText').textContent = `لینکی خاوەن دوکان: ${ownerUrl}`;

  const holder = document.getElementById('createdShopQrCanvasWrap');
  holder.innerHTML = '';
  holder.appendChild(createQrCanvas(customerUrl, 152));
  box.classList.add('active');
}

function copyCreatedShopCustomerLink() {
  if (!lastCreatedShopObj) return;
  copyTextToClipboard(getShopCustomerUrl(lastCreatedShopObj.id));
}

function copyCreatedShopOwnerLink() {
  if (!lastCreatedShopObj) return;
  copyTextToClipboard(getShopOwnerLoginUrl(lastCreatedShopObj.id));
}

function downloadCreatedShopQr() {
  if (!lastCreatedShopObj) return;
  const canvas = createQrCanvas(getShopCustomerUrl(lastCreatedShopObj.id), 320);
  triggerCanvasDownload(canvas, `qr-${lastCreatedShopObj.id}.png`);
}

function printCreatedShopQr() {
  if (!lastCreatedShopObj) return;
  prepareAndPrintQr(lastCreatedShopObj);
}

function openCreatedShopCustomerPage() {
  if (!lastCreatedShopObj) return;
  window.location.href = getShopCustomerUrl(lastCreatedShopObj.id);
}

function renderAdminShopsTable() {
  const tbody = document.getElementById('adminShopsTableBody');
  tbody.innerHTML = '';
  shops.forEach(shop => {
    const tr = document.createElement('tr');
    const logoHtml = shop.logo
      ? `<img src="${shop.logo}" alt="" style="width:38px; height:38px; border-radius:10px; object-fit:cover;" />`
      : `<div style="width:38px; height:38px; border-radius:10px; background:#E7F5EC; color:var(--royal-green); display:grid; place-items:center; font-weight:900;">${escapeHtml(shop.name.trim().charAt(0) || 'د')}</div>`;

    const encodedCustUrl = encodeURIComponent(getShopCustomerUrl(shop.id));
    const encodedOwnerUrl = encodeURIComponent(getShopOwnerLoginUrl(shop.id));

    tr.innerHTML = `
      <td>${logoHtml}</td>
      <td><strong>${escapeHtml(shop.name)}</strong></td>
      <td>${escapeHtml(shop.category)}</td>
      <td>${escapeHtml(shop.owner)}</td>
      <td><code>${escapeHtml(shop.username)}</code> / <code>${escapeHtml(shop.password)}</code></td>
      <td>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="small-btn" onclick="copyTextToClipboard('${encodedCustUrl}')">لینکی موشتەری</button>
          <button type="button" class="small-btn" onclick="copyTextToClipboard('${encodedOwnerUrl}')">لینکی دوکاندار</button>
          <button type="button" class="small-btn" onclick="openQrModalForShop('${shop.id}')">QR کۆد</button>
          <button type="button" class="small-btn danger" onclick="deleteShop('${shop.id}')">سڕینەوە</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function deleteShop(shopId) {
  shops = shops.filter(s => s.id !== shopId);
  products = products.filter(p => p.shopId !== shopId);
  saveAdminData();
  renderAdminShopsTable();
  renderAdminDashboard();
  showToast('دوکانەکە سڕایەوە');
}

function openQrModalForShop(shopId) {
  const shop = shops.find(s => s.id === shopId);
  if (!shop) return;
  const url = getShopCustomerUrl(shop.id);

  document.getElementById('qrModalTitle').textContent = `QR کۆدی دوکانی ${shop.name}`;
  document.getElementById('qrModalUrl').textContent = url;

  const wrap = document.getElementById('qrModalCanvasWrap');
  wrap.innerHTML = '';
  wrap.appendChild(createQrCanvas(url, 180));

  document.getElementById('qrModalCopyBtn').onclick = () => copyTextToClipboard(url);
  document.getElementById('qrModalDownloadBtn').onclick = () => triggerCanvasDownload(createQrCanvas(url, 320), `qr-${shop.id}.png`);
  document.getElementById('qrModalPrintBtn').onclick = () => prepareAndPrintQr(shop);

  document.getElementById('qrModal').classList.add('open');
}

function closeQrModal() {
  document.getElementById('qrModal').classList.remove('open');
}

function prepareAndPrintQr(shop) {
  const url = getShopCustomerUrl(shop.id);
  document.getElementById('printShopName').textContent = shop.name;
  document.getElementById('printShopSub').textContent = `مۆڵی جیهانی • ${shop.category}`;
  document.getElementById('printShopLink').textContent = url;
  const holder = document.getElementById('printQrHolder');
  holder.innerHTML = '';
  holder.appendChild(createQrCanvas(url, 240));
  window.print();
}

function triggerCanvasDownload(canvas, filename) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
  showToast('وێنەی QR داونلۆد کرا');
}

subscribeToFirebaseCollection(STORAGE_KEY_SHOPS, DEFAULT_SHOPS, latestShops => {
  shops = latestShops;
  renderAdminShopsTable();
  renderAdminDashboard();
});

subscribeToFirebaseCollection(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS, latestProducts => {
  products = latestProducts;
  renderAdminDashboard();
});

subscribeToFirebaseCollection(STORAGE_KEY_ORDERS, [], latestOrders => {
  orders = latestOrders;
  renderAdminDashboard();
});

renderAdminShopsTable();
renderAdminDashboard();
