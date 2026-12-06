// HawBazaar - نموونەی سەرەتایی (داتاکان تەنها لە وێبگەڕدا هەڵدەگیرێن)
const shops = [
  {id:'s1',name:'دوکانی جوانکاری',category:'جوانکاری',icon:'💄'},
  {id:'s2',name:'دوکانی ئەلیکترۆنیات',category:'تەکنەلۆژیا',icon:'🎧'},
  {id:'s3',name:'دوکانی جل و بەرگ',category:'جل و بەرگ',icon:'👕'}
];
const products = [
  {id:1,shopId:'s1',name:'کۆمەڵەی چاوی جوانکاری',price:18000,icon:'💄'},
  {id:2,shopId:'s1',name:'کرێمی ڕوو',price:12000,icon:'🧴'},
  {id:3,shopId:'s2',name:'گوێگرەی بلوتوس',price:35000,icon:'🎧'},
  {id:4,shopId:'s2',name:'سپیكەری بچووک',price:27000,icon:'🔊'},
  {id:5,shopId:'s3',name:'جلێکی هاوینە',price:25000,icon:'👕'},
  {id:6,shopId:'s3',name:'جانتا',price:22000,icon:'👜'}
];
let cart = [];
const money = n => new Intl.NumberFormat('en-US').format(n) + ' د.ع';
const shopGrid = document.getElementById('shopGrid');
const productGrid = document.getElementById('productGrid');
const filter = document.getElementById('shopFilter');
const search = document.getElementById('searchInput');
function renderShops(){
  shopGrid.innerHTML = shops.map(s=>`<article class="shop-card"><div class="shop-logo">${s.icon}</div><div><h3>${s.name}</h3><p>${s.category} · ${products.filter(p=>p.shopId===s.id).length} کاڵا</p></div></article>`).join('');
  filter.innerHTML = '<option value="all">هەموو دوکانەکان</option>' + shops.map(s=>`<option value="${s.id}">${s.name}</option>`).join('');
}
function renderProducts(){
  const q = search.value.trim().toLowerCase();
  const list = products.filter(p=>(filter.value==='all'||p.shopId===filter.value) && (p.name.toLowerCase().includes(q)||shops.find(s=>s.id===p.shopId).name.toLowerCase().includes(q)));
  productGrid.innerHTML = list.length ? list.map(p=>{const shop=shops.find(s=>s.id===p.shopId);return `<article class="product-card"><div class="product-visual">${p.icon}</div><div class="product-info"><small>${shop.name}</small><h3>${p.name}</h3><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="add-button" data-id="${p.id}">زیادکردن +</button></div></div></article>`}).join('') : '<div class="empty">هیچ کاڵایەک نەدۆزرایەوە</div>';
  productGrid.querySelectorAll('[data-id]').forEach(btn=>btn.addEventListener('click',()=>addToCart(Number(btn.dataset.id))));
}
function addToCart(id){const p=products.find(x=>x.id===id);cart.push(p);document.getElementById('cartCount').textContent=cart.length;showToast('«'+p.name+'» زیادکرا بۆ سەبەتە');}
function showToast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2200);}
document.getElementById('cartButton').addEventListener('click',()=>{if(!cart.length)return showToast('سەبەتەکەت بەتاڵە');const total=cart.reduce((n,p)=>n+p.price,0);showToast(`ژمارەی کاڵا: ${cart.length} · کۆی گشتی: ${money(total)} · ئەمە تەنها نموونەیە`);});
filter.addEventListener('change',renderProducts);search.addEventListener('input',renderProducts);
document.getElementById('shopStat').textContent=shops.length;
document.getElementById('productStat').textContent=products.length;
renderShops();renderProducts();
