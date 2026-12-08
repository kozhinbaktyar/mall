const STORAGE_KEY_SHOPS = 'global_mall_shops_v6';
const STORAGE_KEY_PRODUCTS = 'global_mall_products_v6';
const STORAGE_KEY_CART = 'global_mall_cart_v6';
const STORAGE_KEY_ORDERS = 'global_mall_orders_v6';

const PAGE_LINKS = {
  customer: 'customer.html',
  admin: 'admin.html',
  owner: 'owner.html'
};

const ORDER_STATUSES = {
  PREPARING: 'ئامادە دەکرێت',
  SENT: 'نێردرا',
  DELIVERED: 'گەیشت',
  CANCELLED: 'هەڵوەشایەوە'
};

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBxAuT4UtZppz5_RgL6PwOKK_QVG4Vwudo",
  authDomain: "mall-ac57e.firebaseapp.com",
  databaseURL: "https://mall-ac57e-default-rtdb.firebaseio.com",
  projectId: "mall-ac57e",
  storageBucket: "mall-ac57e.firebasestorage.app",
  messagingSenderId: "811120157599",
  appId: "1:811120157599:web:fe93340b40f1eb1a8b93aa",
  measurementId: "G-ME5JL12XW1"
};

let rtdb = null;
let firebaseReady = false;

(function initMallFirebase() {
  try {
    if (window.firebase && Array.isArray(window.firebase.apps) && !window.firebase.apps.length) {
      window.firebase.initializeApp(FIREBASE_CONFIG);
    }
    if (window.firebase && typeof window.firebase.database === 'function') {
      rtdb = window.firebase.database();
      firebaseReady = true;
    }
  } catch (err) {
    console.warn('Firebase init fallback to local cache:', err);
    firebaseReady = false;
  }
})();

const HERO_SLIDES = [
  {
    kicker: '✨ کۆکراوەی تایبەتی مۆڵ',
    title: 'بازاڕکردنێکی <span>جیهانی و ڕاقی</span> لە ناو دڵی مۆڵدا',
    desc: 'هەڵبژاردەی ناوازەی دوکانە باوەڕپێکراوەکان بە کوالێتی بەرز و دیزاینی مۆدێرن، هەموویان لە یەک پلاتفۆرمی یەکگرتوودا.',
    cta: 'بینینی کاڵاکان',
    img: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
  },
  {
    kicker: '🏬 دوکان و براندە هەڵبژێردراوەکان',
    title: 'هەر دوکانێک <span>پەڕە و QR کۆدی</span> تایبەت بە خۆی هەیە',
    desc: 'لە ڕێگەی لینک یان QR کۆدی هەر دوکانێکەوە ڕاستەوخۆ بچۆ ناو بەرهەمەکانی ئەو دوکانە و بازاڕ بکە.',
    cta: 'گەڕان لە کاڵاکان',
    img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'
  },
  {
    kicker: '🛍️ بەڕێوەبردنی ئاسان و خێرا',
    title: 'دوکان دروست بکە و <span>ئایتمەکانت</span> بە ئاسانی دابنێ',
    desc: 'بەڕێوەبەری مۆڵ دوکان دروست دەکات بە لۆگۆی تایبەتەوە، و خاوەن دوکان کاڵاکانی بە نرخ و داشکاندن زیاد دەکات.',
    cta: 'دەستپێکردنی بازاڕ',
    img: 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?auto=format&fit=crop&w=800&q=80'
  }
];

const DEFAULT_SHOPS = [
  {
    id: 'verdant-kitchen',
    name: 'مەتبەخی سەوز',
    owner: 'ئارام کەریم',
    category: 'خواردن و چێشت',
    username: 'verdant',
    password: '1234',
    logo: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=300&q=80',
    verified: true
  },
  {
    id: 'atelier-moda',
    name: 'ئەتێلیێ مۆدا',
    owner: 'سازان عەلی',
    category: 'جلوبەرگ و ستایل',
    username: 'moda',
    password: '1234',
    logo: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=300&q=80',
    verified: true
  },
  {
    id: 'volt-hub',
    name: 'ڤۆڵت هەب تێک',
    owner: 'کاروان محەمەد',
    category: 'تەکنەلۆژیا',
    username: 'volt',
    password: '1234',
    logo: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=300&q=80',
    verified: true
  },
  {
    id: 'casa-botanica',
    name: 'کازا بۆتانیکا',
    owner: 'هێمن سالار',
    category: 'ماڵ و باخچە',
    username: 'botanica',
    password: '1234',
    logo: 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=300&q=80',
    verified: true
  }
];

const DEFAULT_PRODUCTS = [
  {
    id: 'p1',
    shopId: 'verdant-kitchen',
    name: 'سەڵاتەی ئۆرگانیکی شاهانە',
    category: 'خواردن و چێشت',
    price: 9.50,
    oldPrice: 12.00,
    desc: 'سەوزەی تازەی ڕۆژانە لەگەڵ سۆسی تایبەت و ئەڤۆگادۆ.',
    images: [
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p2',
    shopId: 'verdant-kitchen',
    name: 'بەرگری گۆشتی تایبەت',
    category: 'خواردن و چێشت',
    price: 11.00,
    oldPrice: 13.50,
    desc: 'گۆشتی برژاوی پاک بە پەنیری چێدار و نانی تازە.',
    images: [
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p3',
    shopId: 'atelier-moda',
    name: 'چاکەتی کلاسیکی هاوینە',
    category: 'جلوبەرگ و ستایل',
    price: 44.00,
    oldPrice: 58.00,
    desc: 'قوماشی نەرم و هەواگۆڕ بە دوورینی مۆدێرن.',
    images: [
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p4',
    shopId: 'atelier-moda',
    name: 'چاویلکەی هەتاوی ڕاقی',
    category: 'جلوبەرگ و ستایل',
    price: 22.00,
    oldPrice: 28.00,
    desc: 'پارێزگاری UV400 لەگەڵ چوارچێوەی سوک و خۆڕاگر.',
    images: [
      'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p5',
    shopId: 'volt-hub',
    name: 'هێدفۆنی ستۆدیۆی بێ-وایەر',
    category: 'تەکنەلۆژیا',
    price: 68.00,
    oldPrice: 85.00,
    desc: 'دەنگی پاک و قووڵ لەگەڵ پاتری درێژخایەن.',
    images: [
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p6',
    shopId: 'volt-hub',
    name: 'کاتژمێری زیرەکی وەرزشی',
    category: 'تەکنەلۆژیا',
    price: 54.00,
    oldPrice: 65.00,
    desc: 'شاشەی ڕوون بە دیزاینی مۆدێرن بۆ بەکارهێنانی ڕۆژانە.',
    images: [
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p7',
    shopId: 'casa-botanica',
    name: 'ئینجانەی ڕووەکی ناوماڵ',
    category: 'ماڵ و باخچە',
    price: 18.00,
    oldPrice: 24.00,
    desc: 'دیزاینی سیرامیکی سپی و سەوز بۆ ڕازاندنەوەی ژوور.',
    images: [
      'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'p8',
    shopId: 'casa-botanica',
    name: 'مۆمی بۆنخۆشی سروشتی',
    category: 'ماڵ و باخچە',
    price: 14.50,
    oldPrice: 19.00,
    desc: 'بۆنی ئارامبەخش بۆ کەشێکی گەرم و جیهانی.',
    images: [
      'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=600&q=80'
    ],
    img: 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=600&q=80'
  }
];

function getProductImages(prod) {
  if (!prod) return [HERO_SLIDES[0].img];
  if (Array.isArray(prod.images) && prod.images.length) {
    return prod.images.filter(Boolean);
  }
  if (prod.img) return [prod.img];
  return [HERO_SLIDES[0].img];
}

function getProductPrimaryImage(prod) {
  const imgs = getProductImages(prod);
  return imgs[0] || HERO_SLIDES[0].img;
}

function getLocalDateKey(dateInput = new Date()) {
  const d = (dateInput instanceof Date) ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function normalizeCollection(rawVal, fallback) {
  if (!rawVal) return JSON.parse(JSON.stringify(fallback));
  if (Array.isArray(rawVal)) {
    const cleaned = rawVal.filter(Boolean);
    return cleaned.length ? cleaned : JSON.parse(JSON.stringify(fallback));
  }
  if (typeof rawVal === 'object') {
    const vals = Object.values(rawVal).filter(Boolean);
    return vals.length ? vals : JSON.parse(JSON.stringify(fallback));
  }
  return JSON.parse(JSON.stringify(fallback));
}

function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return JSON.parse(JSON.stringify(fallback));
    const parsed = JSON.parse(raw);
    if (key === STORAGE_KEY_SHOPS || key === STORAGE_KEY_PRODUCTS) {
      return normalizeCollection(parsed, fallback);
    }
    return parsed || JSON.parse(JSON.stringify(fallback));
  } catch {
    return JSON.parse(JSON.stringify(fallback));
  }
}

function saveState(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('localStorage write warning:', e);
  }
}

function getDbPathForKey(key) {
  if (key === STORAGE_KEY_SHOPS) return 'global_mall/shops';
  if (key === STORAGE_KEY_PRODUCTS) return 'global_mall/products';
  if (key === STORAGE_KEY_ORDERS) return 'global_mall/orders';
  return null;
}

function syncToFirebase(key, value) {
  if (!firebaseReady || !rtdb) return Promise.resolve(false);
  const path = getDbPathForKey(key);
  if (!path) return Promise.resolve(false);

  localStorage.setItem(key + '_rtdb_seeded', '1');
  return rtdb.ref(path).set(value).then(() => true).catch(err => {
    console.warn('Firebase write error on', path, err);
    return false;
  });
}

function subscribeToFirebaseCollection(key, fallback, onUpdate) {
  if (!firebaseReady || !rtdb) return;
  const path = getDbPathForKey(key);
  if (!path) return;

  const ref = rtdb.ref(path);
  const seededFlagKey = key + '_rtdb_seeded';
  ref.on('value', snap => {
    const val = snap.val();
    if (val === null || val === undefined) {
      const alreadySeeded = localStorage.getItem(seededFlagKey) === '1';
      if ((key === STORAGE_KEY_SHOPS || key === STORAGE_KEY_PRODUCTS) && !alreadySeeded) {
        const seeded = JSON.parse(JSON.stringify(fallback));
        localStorage.setItem(seededFlagKey, '1');
        saveState(key, seeded);
        ref.set(seeded).catch(() => {});
        onUpdate(seeded);
      } else {
        const emptyArr = [];
        saveState(key, emptyArr);
        onUpdate(emptyArr);
      }
      return;
    }
    localStorage.setItem(seededFlagKey, '1');

    const normalized = (key === STORAGE_KEY_ORDERS)
      ? (Array.isArray(val) ? val.filter(Boolean) : Object.values(val).filter(Boolean))
      : normalizeCollection(val, fallback);

    saveState(key, normalized);
    onUpdate(normalized);
  }, err => {
    console.warn('Firebase listener warning on', path, err);
  });
}

function showToast(msg) {
  const el = document.getElementById('toastBanner');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function playNotificationTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch (e) {}
}

function getBaseDirectoryUrl() {
  const href = window.location.href.split('#')[0].split('?')[0];
  const lastSlash = href.lastIndexOf('/');
  return lastSlash >= 0 ? href.slice(0, lastSlash + 1) : '';
}

function getRolePageUrl(roleKey, extraQuery = '') {
  const file = PAGE_LINKS[roleKey] || 'customer.html';
  return `${getBaseDirectoryUrl()}${file}${extraQuery}`;
}

function getShopCustomerUrl(shopId) {
  return `${getBaseDirectoryUrl()}customer.html?shop=${encodeURIComponent(shopId)}`;
}

function buildQrMatrix(text) {
  const size = 25;
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));

  function drawFinder(r0, c0) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const onCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[rr][cc] = onBorder || onCenter;
      }
    }
  }

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  let bitIdx = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBotLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBotLeft) continue;
      if (r === 6 || c === 6) {
        matrix[r][c] = (r + c) % 2 === 0;
        continue;
      }
      const charCode = text.charCodeAt((r * size + c + bitIdx) % Math.max(1, text.length));
      const mix = ((hash >>> ((bitIdx + r + c) % 24)) ^ (charCode * (r + 3) * (c + 7)) ^ (bitIdx * 131)) & 1;
      matrix[r][c] = mix === 1;
      bitIdx++;
    }
  }
  return matrix;
}

function createQrCanvas(text, pxSize = 156) {
  const matrix = buildQrMatrix(text);
  const canvas = document.createElement('canvas');
  const scale = Math.max(4, Math.floor(pxSize / matrix.length));
  const total = matrix.length * scale;
  canvas.width = total;
  canvas.height = total;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, total, total);
  ctx.fillStyle = '#111513';
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(c * scale, r * scale, scale, scale);
      }
    }
  }
  return canvas;
}

function copyTextToClipboard(text) {
  try { text = decodeURIComponent(text); } catch (e) {}
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast('لینک کۆپی کرا'));
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  ta.remove();
  showToast('لینک کۆپی کرا');
}

function handleBackdropClick(event, id, closeFn) {
  if (event.target.id === id) {
    closeFn();
  }
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, s => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[s]));
}
