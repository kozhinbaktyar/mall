let shops = loadState(STORAGE_KEY_SHOPS, DEFAULT_SHOPS);
let products = loadState(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
let pendingShopLogoDataUrl = '';
let lastCreatedShopObj = null;

function saveAdminData() {
  saveState(STORAGE_KEY_SHOPS, shops);
  saveState(STORAGE_KEY_PRODUCTS, products);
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

renderAdminShopsTable();
