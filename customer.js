/* وصلة — تطبيق العميل
   الطبقة الأولى: دليل محلات محافظة دمياط (بيانات + مكالمة، من غير سلة).
   الطبقة التانية: المحلات اللي سجلت واتوافقت — منيو وسلة وطلب وتوصيل. */

const state = {
  boot: null,
  markaz: localStorage.getItem('wasla_markaz') || 'دمياط',
  areaId: localStorage.getItem('wasla_area') || '',
  q: '',
  cat: 'all',
  partnersOnly: false,
  openOnly: false,
  sort: 'near',
  showAllCats: false,
  cart: {},        // { shopId: { productId: { qty, name, price } } }
  shop: null,      // المحل المفتوح
  order: null,
  poll: null,
  view: 'home',    // الشاشة الحالية: home | category | shop | cart | order | account
  catId: null,     // التصنيف المفتوح
  backHash: '#/',  // الشاشة اللي نرجع لها من صفحة المحل
  focusSearch: false,
};

const CAT_EMOJI = {};

/* ---------------- أدوات ---------------- */

function catOf(id) {
  const c = (state.boot.categories || []).find((x) => x.id === id);
  return c || { name: 'محل', icon: 'store' };
}

function allCats() {
  return (state.boot.categories || []).slice();
}

function bySort(a, b) {
  return (a.sort || 0) - (b.sort || 0) || String(a.name).localeCompare(String(b.name), 'ar');
}

/* التصنيفات الرئيسية (اللي ملهاش أب) */
function rootCats() {
  return allCats().filter((c) => !c.parent_id).sort(bySort);
}

/* التصنيفات اللي جوه تصنيف */
function kidsOf(id) {
  return allCats().filter((c) => c.parent_id === id).sort(bySort);
}

/* التصنيف + اللي جواه — عشان المحلات اللي في الفرعي تظهر في الأب كمان */
function catTreeIds(id) {
  return [id].concat(kidsOf(id).map((c) => c.id));
}

function catHasShops(id) {
  const ids = catTreeIds(id);
  return (state.boot.shops || []).some((s) => ids.indexOf(s.category_id) !== -1);
}

function zoneById(id) {
  return (state.boot.zones || []).find((z) => z.id === id) || null;
}

function markazAreas(name) {
  const m = (state.boot.markazes || []).find((x) => x.name === name);
  return m ? m.areas : [];
}

function areaLabel(shop) {
  return shop.area || shop.markaz || '';
}

function money(n) {
  return egp(n);
}

function normalize(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim();
}

function feeOf(s) {
  if (s.kind !== 'partner') return 99999;
  const z = zoneById(s.zone_id);
  return z ? z.fee : 99999;
}

function filteredShops() {
  const q = normalize(state.q);
  const areasOfMarkaz = state.areaId && state.areaId !== 'all' ? state.areaId : null;
  let out = (state.boot.shops || []).filter((s) => {
    if (state.partnersOnly && s.kind !== 'partner') return false;
    if (state.openOnly && !s.is_open) return false;
    if (state.markaz !== 'all' && s.markaz !== state.markaz) return false;
    if (areasOfMarkaz && s.zone_id !== areasOfMarkaz) return false;
    if (state.cat !== 'all' && catTreeIds(state.cat).indexOf(s.category_id) === -1) return false;
    if (!q) return true;
    const hay = normalize([s.name, s.area, s.address, s.phone, catOf(s.category_id).name, s.markaz].join(' '));
    return hay.includes(q);
  });
  if (state.sort === 'rate') {
    out = out.slice().sort((a, b) => (b.rating_avg || 0) - (a.rating_avg || 0) || (b.rating_count || 0) - (a.rating_count || 0));
  } else if (state.sort === 'fee') {
    out = out.slice().sort((a, b) => feeOf(a) - feeOf(b));
  }
  return out;
}

/* ---------------- الهيدر ---------------- */

function renderTopbar() {
  const counts = state.boot.counts || {};
  const acc = storedAccount();
  const who = acc && acc.name
    ? `<a class="user-chip" href="#/account" title="حسابي">${icon('user')}<span>${esc(acc.name)}</span></a>`
    : `<a class="user-chip" href="/auth" title="تسجيل الدخول">${icon('user')}<span>دخول</span></a>`;
  setHTML('topbar', `
    <div class="topbar-row">
      <div class="brand"><span class="brand-mark" data-icon="scooter"></span> وصلة <span class="brand-sub">دليل محلات دمياط</span></div>
      ${who}
    </div>
    <label class="searchbar">
      ${icon('search')}
      <input id="topQ" type="search" placeholder="دوّر على محل أو تصنيف…" value="${esc(state.q)}" autocomplete="off">
    </label>
    <div class="counts-line">
      <span><b>${counts.total || 0}</b> محل في الدليل</span>
      <span class="dot">•</span>
      <span><b>${counts.partners || 0}</b> بيوصّلوا دلوقتي</span>
      <a class="mini-link" href="/register">سجّل محلك</a>
    </div>
  `);
  if (window.iconPaint) window.iconPaint();
  const q = document.getElementById('topQ');
  if (q) {
    q.oninput = (e) => {
      state.q = e.target.value;
      const listy = state.view === 'home' || state.view === 'category';
      if (!listy) {
        state.focusSearch = true;
        location.hash = '#/';
        return;
      }
      refreshList();
    };
    q.onkeydown = (e) => { if (e.key === 'Enter') q.blur(); };
  }
}

/* ---------------- الرئيسية ---------------- */

/* ألوان باستيل للتصنيفات — 6 تدرّجات بتتوزّع على التصنيفات */
function catTone(id) {
  const tones = ['t1', 't2', 't3', 't4', 't5', 't6'];
  let n = 0;
  const str = String(id || '');
  for (let i = 0; i < str.length; i++) n += str.charCodeAt(i);
  return tones[n % tones.length];
}

function catTile(c) {
  const kids = kidsOf(c.id).length;
  return `<button class="ctile ${state.cat === c.id ? 'on' : ''}" data-cat="${c.id}">
      <span class="ctile-art ${catTone(c.id)}">${catIcon(c, 'ic-xl')}</span>
      <span class="ctile-name">${esc(c.name)}</span>
      ${kids ? `<span class="ctile-kids">${kids} فرعي</span>` : ''}
    </button>`;
}

function rankFeatured(list) {
  /* ترتيب المحلات المميزة: الأكثر طلبات فعلاً الأول.
     لو المستخدم بعت معيار تاني، بيتضاف هنا كسطر واحد في المصفوفة وبس. */
  const criteria = [
    (a, b) => (b.orders_count || 0) - (a.orders_count || 0),
    (a, b) => (b.rating_avg || 0) - (a.rating_avg || 0),
  ];
  return list.slice().sort((a, b) => {
    for (const f of criteria) {
      const d = f(a, b);
      if (d) return d;
    }
    return 0;
  });
}

function topStore(s) {
  const art = s.cover_url
    ? `<img src="${esc(s.cover_url)}" alt="">`
    : `<span class="tstore-art ${catTone(s.category_id)}">${catIcon(catOf(s.category_id), 'ic-lg')}</span>`;
  const n = s.orders_count || 0;
  return `<a class="tstore" href="#/s/${s.id}">
      <span class="tstore-box">${art}</span>
      <span class="tstore-name">${esc(s.name)}</span>
      <span class="tstore-n">${n ? n + ' طلب' : 'لسه مفيش طلبات'}</span>
    </a>`;
}

function shopRow(s) {
  const isPartner = s.kind === 'partner';
  const fee = isPartner ? feeOf(s) : null;
  const rate = s.rating_count
    ? `<span class="m-ic">${icon('star')} ${Number(s.rating_avg).toFixed(1)}</span>`
    : `<span class="m-ic mut">${icon('star')} جديد</span>`;
  return `
    <article class="srow" data-id="${s.id}">
      <div class="srow-thumb">${s.cover_url
        ? `<img src="${esc(s.cover_url)}" alt="">`
        : `<span class="srow-art ${catTone(s.category_id)}">${catIcon(catOf(s.category_id), 'ic-lg')}</span>`}</div>
      <div class="srow-body">
        <div class="srow-name"><b>${esc(s.name)}</b>${isPartner ? `<span class="badge badge-partner">${icon('scooter')} بيوصّل</span>` : '<span class="badge badge-dir">دليل</span>'}${s.has_offer ? `<span class="badge badge-offer">${icon('star')} عرض</span>` : ''}${s.is_demo ? '<span class="badge badge-demo">تجريبي</span>' : ''}</div>
        <div class="srow-meta">
          ${fee != null ? `<span class="m-ic">${icon('scooter')} ${money(fee)}</span>` : `<span class="m-ic">${icon('phone')} اتصّل</span>`}
          <span class="m-ic${s.is_open ? '' : ' mut'}">${icon('clock')} ${s.is_open ? 'مفتوح' : 'مقفول'}</span>
          ${rate}
          <span class="m-ic mut">${esc(catOf(s.category_id).name)}</span>
        </div>
      </div>
      <span class="srow-chev">${icon('arrow')}</span>
    </article>`;
}

function refreshList() {
  const box = document.getElementById('shopList');
  if (!box) return;
  const shops = filteredShops();
  box.innerHTML = shops.length ? shops.map(shopRow).join('') : emptyState();
  const cnt = document.getElementById('resultCount');
  if (cnt) cnt.innerHTML = `<b>${shops.length}</b> محل`;
  const hint = document.getElementById('resultHint');
  if (hint) hint.textContent = `${shops.filter((s) => s.kind === 'partner').length} بيوصّلوا`;
}

function renderHome() {
  renderTopbar();
  renderNav('home');
  state.view = 'home';
  state.cat = 'all';
  state.catId = null;
  const areas = state.markaz === 'all' ? [] : markazAreas(state.markaz);
  const zone = zoneById(state.areaId);
  const shops = filteredShops();
  const partners = shops.filter((s) => s.kind === 'partner').length;
  const cats = rootCats().filter((c) => catHasShops(c.id));
  const sortLabel = { near: 'الأقرب', rate: 'الأعلى تقييم', fee: 'أرخص توصيل' }[state.sort] || 'الأقرب';
  const tiles = state.showAllCats ? cats : cats.slice(0, 8);
  const top = rankFeatured(shops.filter((s) => s.kind === 'partner')).slice(0, 12);
  const filtered = state.partnersOnly || state.openOnly || state.sort !== 'near' || state.q;

  setHTML('view', `
    <div class="locbar">
      <span class="loc-round">${icon('pin')}</span>
      <label class="loc-pill">
        <span class="loc-pill-cap">التوصيل إلى</span>
        <span class="loc-pill-row">
        <select id="selMarkaz">
          ${(state.boot.markazes || []).map((m) => `<option value="${esc(m.name)}" ${m.name === state.markaz ? 'selected' : ''}>${esc(m.name)} (${m.shops})</option>`).join('')}
          <option value="all" ${state.markaz === 'all' ? 'selected' : ''}>كل المحافظة</option>
        </select>
        <span class="loc-dot"></span>
        <select id="selArea" ${state.markaz === 'all' ? 'disabled' : ''}>
          <option value="all" ${!state.areaId || state.areaId === 'all' ? 'selected' : ''}>كل المناطق</option>
          ${areas.map((a) => `<option value="${a.id}" ${a.id === state.areaId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}
        </select>
        </span>
      </label>
    </div>

    <h1 class="page-title">${state.q ? 'نتايج البحث' : 'كل المحلات'}</h1>
    <div class="loc-note line" id="feeNote">${zone ? `التوصيل هنا <b>${money(zone.fee)}</b> · حوالي ${zone.eta_minutes} دقيقة` : 'اختار المنطقة عشان تشوف سعر التوصيل'}</div>

    <div class="filter-row">
      <button class="fbtn fbtn-ico ${filtered ? 'on' : ''}" id="btnReset" title="امسح الفلاتر">${icon('refresh')}</button>
      <button class="fbtn" id="btnCats">${icon('list')} التصنيفات</button>
      <button class="fbtn" id="btnSort">${icon('chart')} ${sortLabel}</button>
      <button class="fbtn ${state.partnersOnly ? 'on' : ''}" id="btnPartners">${icon('scooter')} بيوصّل</button>
      <button class="fbtn ${state.openOnly ? 'on' : ''}" id="btnOpen">${icon('clock')} مفتوح دلوقتي</button>
    </div>

    <div class="catgrid" id="catGrid">${tiles.map(catTile).join('')}</div>
    ${cats.length > 8 ? `<button class="showall" id="btnShowAll">${state.showAllCats ? 'اقفل التصنيفات' : 'شوف كل التصنيفات'} ${icon('arrow')}</button>` : ''}

    <a class="apk-cta" id="apkCta" href="https://github.com/wasla-damietta/wasla-damietta.github.io/releases/download/apk-v1/wasla.apk" download rel="noopener">
      ${icon('mobile')} نزّل تطبيق وصلة للأندرويد
    </a>

    <section class="offers-sec" id="offersSec"></section>

    ${top.length ? `<div class="sec-head"><h2>المحلات المميزة</h2><span class="sec-hint">الأكثر طلبًا</span></div>
    <div class="toprow">${top.map(topStore).join('')}</div>` : ''}

    <div class="sec-head" id="allStores"><h2>كل المحلات</h2><span class="sec-hint"><b id="resultCount"><b>${shops.length}</b> محل</b> · <span id="resultHint">${partners} بيوصّلوا</span></span></div>
    <section class="shop-list" id="shopList">
      ${shops.length ? shops.map(shopRow).join('') : emptyState()}
    </section>
  `);

  const selMarkaz = document.getElementById('selMarkaz');
  if (selMarkaz) selMarkaz.onchange = (e) => {
    state.markaz = e.target.value;
    state.areaId = 'all';
    localStorage.setItem('wasla_markaz', state.markaz);
    localStorage.setItem('wasla_area', 'all');
    renderHome();
  };
  const selArea = document.getElementById('selArea');
  if (selArea) selArea.onchange = (e) => {
    state.areaId = e.target.value;
    localStorage.setItem('wasla_area', state.areaId);
    renderHome();
  };
  document.getElementById('btnReset').onclick = () => {
    state.cat = 'all'; state.partnersOnly = false; state.openOnly = false; state.sort = 'near'; state.q = '';
    renderHome();
  };
  document.getElementById('btnCats').onclick = () => {
    const g = document.getElementById('catGrid');
    if (g) g.scrollIntoView({ block: 'center' });
  };
  document.getElementById('btnSort').onclick = () => {
    state.sort = state.sort === 'near' ? 'rate' : (state.sort === 'rate' ? 'fee' : 'near');
    renderHome();
  };
  document.getElementById('btnPartners').onclick = () => { state.partnersOnly = !state.partnersOnly; renderHome(); };
  document.getElementById('btnOpen').onclick = () => { state.openOnly = !state.openOnly; renderHome(); };
  const btnAll = document.getElementById('btnShowAll');
  if (btnAll) btnAll.onclick = () => { state.showAllCats = !state.showAllCats; renderHome(); };
  document.getElementById('catGrid').onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    // التصنيف بيفتح شاشته هو — المحتوى بيتعرض جواه، مش نرجع للرئيسية
    location.hash = '#/c/' + b.dataset.cat;
  };
  document.getElementById('shopList').onclick = (e) => {
    if (e.target.closest('a')) return;
    const card = e.target.closest('.srow');
    if (card) location.hash = '#/s/' + card.dataset.id;
  };
  loadHomeOffers();
  if (state.focusSearch) {
    state.focusSearch = false;
    const box = document.getElementById('topQ');
    if (box) { box.focus(); try { box.setSelectionRange(box.value.length, box.value.length); } catch (e) {} }
  }
}

/* شاشة التصنيف: بتفتح جوه التطبيق نفسه، وبتحتوي على التصنيفات الفرعية والمحلات */
function renderCategory(catId) {
  renderTopbar();
  renderNav('home');
  state.view = 'category';
  state.cat = catId;
  state.catId = catId;
  const cat = catOf(catId);
  const parent = cat.parent_id ? catOf(cat.parent_id) : null;
  const kids = kidsOf(catId);
  const shops = filteredShops();
  const partners = shops.filter((s) => s.kind === 'partner').length;
  const sortLabel = { near: 'الأقرب', rate: 'الأعلى تقييم', fee: 'أرخص توصيل' }[state.sort] || 'الأقرب';

  setHTML('view', `
    <div class="cat-head">
      <div class="cat-head-top">
        <a class="back" href="${parent ? '#/c/' + parent.id : '#/'}">‹ ${parent ? esc(parent.name) : 'الرئيسية'}</a>
        ${parent ? `<span class="cat-crumb">${esc(cat.name)}</span>` : ''}
      </div>
      <div class="cat-hero">
        <span class="ctile-art ${catTone(cat.id)}">${catIcon(cat, 'ic-xl')}</span>
        <div class="cat-hero-text">
          <h1>${esc(cat.name)}</h1>
          <div class="muted small">${shops.length} محل${kids.length ? ' · ' + kids.length + ' تصنيف جواه' : ''}</div>
        </div>
      </div>
    </div>

    ${kids.length ? `<div class="sec-head"><h2>تصنيفات جوه ${esc(cat.name)}</h2><span class="sec-hint">دوس على واحد تشوف اللي جواه</span></div>
      <div class="catgrid" id="catGrid">${kids.map(catTile).join('')}</div>` : ''}

    <div class="filter-row">
      <button class="fbtn fbtn-ico" id="btnReset" title="امسح الفلاتر">${icon('refresh')}</button>
      <button class="fbtn" id="btnSort">${icon('chart')} ${sortLabel}</button>
      <button class="fbtn ${state.partnersOnly ? 'on' : ''}" id="btnPartners">${icon('scooter')} بيوصّل</button>
      <button class="fbtn ${state.openOnly ? 'on' : ''}" id="btnOpen">${icon('clock')} مفتوح دلوقتي</button>
    </div>

    <div class="sec-head"><h2>المحلات</h2><span class="sec-hint"><b id="resultCount"><b>${shops.length}</b> محل</b> · <span id="resultHint">${partners} بيوصّلوا</span></span></div>
    <section class="shop-list" id="shopList">
      ${shops.length ? shops.map(shopRow).join('') : emptyState()}
    </section>
  `);

  document.getElementById('btnReset').onclick = () => {
    state.partnersOnly = false; state.openOnly = false; state.sort = 'near'; state.q = '';
    renderCategory(catId);
  };
  document.getElementById('btnSort').onclick = () => {
    state.sort = state.sort === 'near' ? 'rate' : (state.sort === 'rate' ? 'fee' : 'near');
    renderCategory(catId);
  };
  document.getElementById('btnPartners').onclick = () => { state.partnersOnly = !state.partnersOnly; renderCategory(catId); };
  document.getElementById('btnOpen').onclick = () => { state.openOnly = !state.openOnly; renderCategory(catId); };
  const grid = document.getElementById('catGrid');
  if (grid) grid.onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (b) location.hash = '#/c/' + b.dataset.cat;
  };
  document.getElementById('shopList').onclick = (e) => {
    if (e.target.closest('a')) return;
    const card = e.target.closest('.srow');
    if (card) location.hash = '#/s/' + card.dataset.id;
  };
}

/* شاشة السلة: بتفتح على طول من أيقونة السلة، ولو فاضية بتقول إنها فاضية */
function renderCart() {
  renderTopbar();
  renderNav('cart');
  state.view = 'cart';
  const shopIds = Object.keys(state.cart).filter((id) => cartCount(id) > 0);
  if (!shopIds.length) {
    setHTML('view', `
      <h1 class="page-title">السلة</h1>
      <div class="empty">
        <div class="empty-emoji">${icon('cart', 'ic-xl')}</div>
        <p>السلة فاضية.</p>
        <p class="muted">اختار محل وضيف أصناف، وهتلاقيها مستنياك هنا.</p>
        <a class="btn btn-primary" href="#/">اتفرج على المحلات</a>
      </div>`);
    return;
  }
  let totalItems = 0;
  const rows = shopIds.map((sid) => {
    const shop = (state.boot.shops || []).find((x) => x.id === sid) || { id: sid, name: 'محل' };
    const lines = Object.entries(state.cart[sid]).map(([pid, line]) => Object.assign({ pid }, line));
    totalItems += lines.reduce((t, l) => t + l.qty, 0);
    const subtotal = lines.reduce((t, l) => t + (Number(l.price) || 0) * l.qty, 0);
    return `<article class="cart-shop">
      <div class="cart-shop-head">
        <b>${esc(shop.name)}</b>
        <span class="muted small">${lines.length} صنف</span>
      </div>
      ${lines.map((l) => `<div class="cart-line">
        <div class="cart-line-main">
          <b>${esc(l.name || 'صنف')}</b>
          <span class="muted small">${money(l.price)} × ${l.qty}</span>
        </div>
        <div class="stepper">
          <button type="button" data-dec="${esc(sid)}|${esc(l.pid)}" aria-label="قلّل">${icon('minus')}</button>
          <span>${l.qty}</span>
          <button type="button" data-inc="${esc(sid)}|${esc(l.pid)}" aria-label="زوّد">${icon('plus')}</button>
        </div>
      </div>`).join('')}
      <div class="cart-shop-foot">
        <span class="muted small">المجموع <b>${money(subtotal)}</b></span>
        <button class="btn btn-primary btn-sm" type="button" data-checkout="${esc(sid)}">كمّل الطلب ‹</button>
      </div>
    </article>`;
  }).join('');

  setHTML('view', `
    <h1 class="page-title">السلة</h1>
    <p class="cart-sub">${totalItems} صنف من ${shopIds.length} محل</p>
    <section class="cart-list">${rows}</section>
    <p class="muted small center" style="padding:8px 16px 0">الدفع كاش عند الاستلام. سعر التوصيل بيتحدد حسب المنطقة قبل تأكيد الطلب.</p>
  `);

  const view = document.getElementById('view');
  view.onclick = (e) => {
    const inc = e.target.closest('[data-inc]');
    const dec = e.target.closest('[data-dec]');
    const co = e.target.closest('[data-checkout]');
    if (inc || dec) {
      const raw = (inc && inc.dataset.inc) || (dec && dec.dataset.dec);
      const parts = raw.split('|');
      const sid = parts[0];
      const pid = parts[1];
      const line = (state.cart[sid] || {})[pid];
      if (!line) return;
      if (inc) addToCart(sid, pid, 1, line);
      else addToCart(sid, pid, -1, line);
      renderCart();
      return;
    }
    if (co) {
      const sid = co.dataset.checkout;
      const shop = (state.boot.shops || []).find((x) => x.id === sid);
      if (!shop) { toast('المحل مش موجود', true); return; }
      state.shop = shop;
      state.currentProducts = [];
      openCheckout();
    }
  };
}

function emptyState() {
  return `<div class="empty">
      <div class="empty-emoji">${icon('search','ic-xl')}</div>
      <p>مفيش محل بالوصف ده في المكان اللي اخترته.</p>
      <p class="muted">جرّب كلمة تانية، أو وسّع البحث لـ«كل المحافظة».</p>
    </div>`;
}

/* ---------------- صفحة المحل ---------------- */

async function renderShop(id) {
  renderTopbar();
  renderNav('shop');
  setHTML('view', '<div class="loading">بنجيب بيانات المحل…</div>');
  let data;
  try {
    data = await api('/shops/' + encodeURIComponent(id));
  } catch (err) {
    setHTML('view', `<div class="empty"><div class="empty-emoji">${icon('ban','ic-xl')}</div><p>${esc(err.message)}</p><a class="btn" href="#/">رجوع للدليل</a></div>`);
    return;
  }
  state.shop = data.shop;
  state.currentProducts = data.products || [];
  const s = data.shop;
  const cat = catOf(s.category_id);
  const zone = data.zone || zoneById(s.zone_id);

  if (s.kind === 'directory') return renderDirectoryShop(s, cat, zone, data.source, data.offers || []);

  const cart = state.cart[s.id] || {};
  setHTML('view', `
    <div class="shop-head">
      <a class="back" href="${state.backHash || '#/'}">‹ رجوع</a>
      <div class="shop-head-emoji">${catIcon(cat, 'ic-xl')}</div>
      <h1>${esc(s.name)}</h1>
      <div class="shop-head-meta">${catIcon(cat)} ${esc(cat.name)} · ${esc(areaLabel(s))}${s.markaz ? ' · ' + esc(s.markaz) : ''}</div>
      <div class="shop-head-tags">
        <span class="badge badge-partner">${icon('scooter')} بيوصّل</span>
        ${s.is_demo ? '<span class="badge badge-demo">بيانات تجريبية</span>' : ''}
        ${s.is_open ? '<span class="badge badge-open">مفتوح</span>' : '<span class="badge badge-closed">مقفول دلوقتي</span>'}
        ${s.phone ? `<a class="badge badge-call" href="tel:${esc(s.phone)}">${icon('phone')} <span dir="ltr">${esc(s.phone)}</span></a>` : ''}
        ${ratingBadge(s)}
      </div>
    </div>
    ${shopGallery(s)}
    ${shopAddressBlock(s)}
    ${shopOffersBlock(data.offers)}

    <div class="menu" id="menu">
      ${data.products.length ? data.products.map((p) => menuRow(p, cart[p.id] ? cart[p.id].qty : 0, cat)).join('') : '<div class="empty"><p>المنيو لسه فاضي — المحل بيكمّله.</p></div>'}
    </div>
    <section class="reviews" id="reviews"></section>
    <div class="report-row">
      <button class="btn btn-ghost" id="btnReport">${icon('alert')} بلّغ عن المحل</button>
    </div>
  `);
  loadReviews(s.id);
  const repBtn = document.getElementById('btnReport');
  if (repBtn) repBtn.onclick = () => openReportSheet(null);
  document.getElementById('menu').onclick = (e) => {
    const btn = e.target.closest('[data-add]');
    if (!btn) return;
    const pid = btn.dataset.add;
    const prod = (state.currentProducts || []).find((x) => x.id === pid);
    addToCart(s.id, pid, 1, prod);
    renderShop(s.id);
  };
  renderCartBar();
}

function shopGallery(s) {
  const photos = (s && s.photos) || [];
  if (!photos.length) return '';
  return `<div class="gallery">${photos.map((ph, i) => `
    <a class="g-item${i === 0 ? ' g-cover' : ''}" href="${esc(ph.url)}" target="_blank" rel="noopener">
      <img src="${esc(ph.url)}" alt="">
    </a>`).join('')}</div>`;
}

function menuRow(p, qty, catRef) {
  return `
    <div class="menu-row">
      <div class="menu-emoji">${catIcon(catRef, 'ic-md')}</div>
      <div class="menu-body">
        <div class="menu-name">${esc(p.name)}${p.placeholder ? ' <span class="badge badge-demo">مبدئي</span>' : ''}</div>
        ${p.description ? `<div class="menu-desc">${esc(p.description)}</div>` : ''}
        <div class="menu-price">${money(p.price)}</div>
      </div>
      <div class="menu-act">
        ${qty ? `<span class="qty">${qty}</span>` : ''}
        <button class="btn-add" data-add="${p.id}">+</button>
      </div>
    </div>`;
}

function renderDirectoryShop(s, cat, zone, source, offers) {
  setHTML('view', `
    <div class="shop-head">
      <a class="back" href="${state.backHash || '#/'}">‹ رجوع</a>
      <div class="shop-head-emoji">${catIcon(cat, 'ic-xl')}</div>
      <h1>${esc(s.name)}</h1>
      <div class="shop-head-meta">${catIcon(cat)} ${esc(cat.name)} · ${esc(areaLabel(s))}${s.markaz ? ' · ' + esc(s.markaz) : ''}</div>
      <div class="shop-head-tags">
        <span class="badge badge-dir">دليل — مش بيوصّل</span>
        ${ratingBadge(s)}
      </div>
    </div>

    ${shopAddressBlock(s)}
    ${shopOffersBlock(offers)}

    <section class="details">
      <div class="detail-row"><span>التصنيف</span><b>${esc(cat.name)}</b></div>
      <div class="detail-row"><span>المنطقة</span><b>${esc(s.area || '—')}${s.markaz ? ' · ' + esc(s.markaz) : ''}</b></div>
      <div class="detail-row"><span>العنوان</span><b>${esc(s.address || 'مش منشور')}</b></div>
      <div class="detail-row"><span>التليفون</span><b dir="ltr">${s.phone ? esc(s.phone) : 'مش منشور'}</b></div>
      <div class="detail-row"><span>مواعيد العمل</span><b>${s.hours ? esc(s.hours) : 'مش منشورة — اسأل في المكالمة'}</b></div>
      ${zone ? `<div class="detail-row"><span>التوصيل لو بقى شريك</span><b>${esc(zone.name)} — ${money(zone.fee)}</b></div>` : ''}
    </section>

    <div class="call-box">
      ${s.phone
        ? `<a class="btn btn-call" href="tel:${esc(s.phone)}">${icon('phone')} اتصل بالمحل</a>`
        : `<div class="btn btn-disabled">الرقم مش منشور — لازم تروح للمحل</div>`}
      <p class="muted small">المحل ده لسه في الدليل بس. الطلب والتوصيل بيتفتحوا لما صاحب المحل يسجّل ويوافق عليه فريق وصلة.</p>
    </div>

    <section class="cta-box">
      <div>
        <b>صاحب المحل؟</b>
        <p class="muted small">سجّل محلك، وخلّيه يستقبل طلبات توصيل.</p>
      </div>
      <a class="btn btn-ghost" href="/register?claim=${encodeURIComponent(s.id)}">سجّل المحل ده</a>
    </section>

    <section class="reviews" id="reviews"></section>

    <div class="report-row">
      <button class="btn btn-ghost" id="btnReport">${icon('alert')} بلّغ عن المحل</button>
    </div>

    <section class="source-box">
      <div class="source-title">مصدر البيانات</div>
      <div class="muted small">${esc(source.label || 'غير معروف')}</div>
      ${source.url ? `<a class="small" href="${esc(source.url)}" target="_blank" rel="noopener">صفحة المصدر</a>` : ''}
      <div class="muted small">${source.confidence === 'confirmed' ? 'البيانات دي اتأكدت من أكتر من مصدر.' : 'بيانات منشورة في دليل تجاري — الرقم أو العنوان ممكن يكون قديم.'}</div>
    </section>
  `);
  loadReviews(s.id);
  const repBtn = document.getElementById('btnReport');
  if (repBtn) repBtn.onclick = () => openReportSheet(null);
}

/* ---------------- السلة والطلب ---------------- */

function addToCart(shopId, productId, qty, info) {
  const cart = state.cart[shopId] || (state.cart[shopId] = {});
  const prev = cart[productId];
  const line = {
    qty: (prev ? prev.qty : 0) + qty,
    name: (info && info.name) || (prev && prev.name) || '',
    price: (info && info.price) || (prev && prev.price) || 0,
  };
  if (line.qty <= 0) delete cart[productId];
  else cart[productId] = line;
  if (!Object.keys(cart).length) delete state.cart[shopId];
}

function cartCount(shopId) {
  return Object.values(state.cart[shopId] || {}).reduce((a, line) => a + (Number(line && line.qty) || 0), 0);
}

function renderCartBar() {
  const shop = state.shop;
  const bar = document.getElementById('cartbar');
  const appEl = document.querySelector('.app');
  if (!shop || shop.kind !== 'partner') { bar.className = 'cartbar'; bar.innerHTML = ''; if (appEl) appEl.classList.remove('with-cart'); return; }
  const n = cartCount(shop.id);
  const app = document.querySelector('.app');
  if (!n) { bar.className = 'cartbar'; bar.innerHTML = ''; if (app) app.classList.remove('with-cart'); return; }
  bar.className = 'cartbar show';
  if (app) app.classList.add('with-cart');
  bar.innerHTML = `<button class="cart-btn" id="btnCheckout">
      <span>${n} صنف في السلة</span>
      <span>كمّل الطلب ‹</span>
    </button>`;
  document.getElementById('btnCheckout').onclick = openCheckout;
}

function openCheckout() {
  const shop = state.shop;
  const cart = state.cart[shop.id] || {};
  const items = Object.entries(cart).map(([pid, line]) => ({
    p: { id: pid, name: line.name || 'صنف', price: Number(line.price) || 0 },
    qty: line.qty,
  }));
  const subtotal = items.reduce((sum, i) => sum + i.p.price * i.qty, 0);
  const zone = zoneById(state.areaId) || zoneById(shop.zone_id);
  const cross = zone && shop.zone_id && zone.id !== shop.zone_id ? (state.boot.settings.cross_zone_fee || 0) : 0;
  const fee = zone ? zone.fee + cross : 0;
  const total = subtotal + fee;
  const last = JSON.parse(localStorage.getItem('wasla_customer') || '{}');

  document.getElementById('overlay').className = 'overlay show';
  const sheet = document.getElementById('sheet');
  sheet.className = 'sheet show';
  sheet.innerHTML = `
    <div class="sheet-head">
      <b>تأكيد الطلب — ${esc(shop.name || '')}</b>
      <button class="sheet-close" id="sheetClose">${icon('x')}</button>
    </div>
    <div class="sheet-body">
      <div class="sum-row"><span>${items.reduce((n, i) => n + i.qty, 0)} صنف</span><b>${money(subtotal)}</b></div>
      <div class="sum-row"><span>التوصيل ${zone ? '(' + esc(zone.name) + ')' : ''}</span><b>${money(fee)}</b></div>
      ${cross ? `<div class="sum-row muted"><span>زيادة خارج المنطقة</span><b>${money(cross)}</b></div>` : ''}
      <div class="sum-row total"><span>الإجمالي (كاش عند الاستلام)</span><b>${money(total)}</b></div>
      <label class="field"><span>اسمك</span><input id="cName" value="${esc(last.name || '')}" placeholder="الاسم بالكامل"></label>
      <label class="field"><span>موبايلك</span><input id="cPhone" inputmode="tel" value="${esc(last.phone || '')}" placeholder="01012345678"></label>
      <label class="field"><span>العنوان</span><input id="cAddr" value="${esc(last.address || '')}" placeholder="شارع، رقم عمارة، دور، علامة مميزة"></label>
      <div class="field">
        <span>حدّد مكانك على الخريطة — اسحب الدبوس أو دوس على المكان</span>
        <div class="map-box map-pin" id="mapPin"></div>
        <div class="pin-line">
          <span class="muted small" id="pinLabel">لسه محددتش الموقع</span>
          <button class="btn btn-ghost btn-sm" id="btnGeo">${icon('pin')} موقعي الحالي</button>
        </div>
      </div>
      <label class="field"><span>ملاحظات (اختياري)</span><input id="cNotes" placeholder="مثال: من غير شطة"></label>
      <button class="btn btn-primary" id="btnPlace">أكّد الطلب — ${money(total)}</button>
    </div>
  `;
  document.getElementById('sheetClose').onclick = closeSheet;
  document.getElementById('btnPlace').onclick = placeOrder;
  initPinMap();
  document.getElementById('btnGeo').onclick = useMyLocation;
}

function closeSheet() {
  document.getElementById('overlay').className = 'overlay';
  const sheet = document.getElementById('sheet');
  sheet.className = 'sheet';
  sheet.innerHTML = '';
}

async function placeOrder() {
  const shop = state.shop;
  const cart = state.cart[shop.id] || {};
  const btn = document.getElementById('btnPlace');
  btn.disabled = true;
  try {
    const name = document.getElementById('cName').value.trim();
    const phone = document.getElementById('cPhone').value.trim();
    const address = document.getElementById('cAddr').value.trim();
    const notes = document.getElementById('cNotes').value.trim();
    const pos = pinPosition();
    const zone = zoneById(state.areaId) || zoneById(shop.zone_id);
    const body = {
      shop_id: shop.id,
      zone_id: zone ? zone.id : shop.zone_id,
      customer_name: name,
      customer_phone: phone,
      address,
      notes,
      lat: pos ? pos.lat : null,
      lng: pos ? pos.lng : null,
      payment_method: 'cash',
      items: Object.entries(cart).map(([product_id, line]) => ({ product_id, qty: line.qty })),
    };
    const res = await api('/orders', { method: 'POST', body: JSON.stringify(body) });
    localStorage.setItem('wasla_customer', JSON.stringify({ name, phone, address }));
    state.cart[shop.id] = {};
    closeSheet();
    location.hash = '#/o/' + res.order.id;
  } catch (err) {
    toast(err.message, true);
    btn.disabled = false;
  }
}

/* ---------------- متابعة الطلب ---------------- */

async function renderOrder(id) {
  renderTopbar();
  clearInterval(state.poll);
  state.shop = null;
  renderCartBar();
  const draw = async () => {
    let order;
    try {
      const res = await api('/orders/' + encodeURIComponent(id));
      order = res.order;
    } catch (err) {
      setHTML('view', `<div class="empty"><p>${esc(err.message)}</p><a class="btn" href="#/">رجوع</a></div>`);
      clearInterval(state.poll);
      return;
    }
    const idx = FLOW.indexOf(order.status);
    setHTML('view', `
      <div class="track-head">
        <a class="back" href="#/">‹ رجوع للدليل</a>
        <h1>${esc(order.code)}</h1>
        <p class="muted">${esc(order.shop_name)}</p>
        ${statusPill(order.status)}
      </div>
      <section class="track-steps">
        ${FLOW.map((st, i) => `
          <div class="step ${i <= idx ? 'done' : ''} ${i === idx ? 'now' : ''}">
            <span class="step-dot">${icon(STATUS[st].icon)}</span>
            <span class="step-label">${esc(STATUS[st].label)}</span>
          </div>`).join('')}
      </section>
      <section class="details">
        <div class="detail-row"><span>الإجمالي</span><b>${money(order.total)} كاش</b></div>
        <div class="detail-row"><span>التوصيل</span><b>${money(order.delivery_fee)} · ${esc(order.zone_name || '')}</b></div>
        <div class="detail-row"><span>العنوان</span><b>${esc(order.address)}</b></div>
        <div class="detail-row"><span>الأصناف</span><b>${order.items.map((i) => esc(i.name) + ' ×' + i.qty).join('، ')}</b></div>
        ${order.courier_name ? `<div class="detail-row"><span>المندوب</span><b>${esc(order.courier_name)}</b></div>` : ''}
      </section>
      ${ratingFormHtml(order)}
      <div class="report-row">
        <button class="btn btn-ghost" id="btnReport">${icon('alert')} بلّغ عن مشكلة في الطلب</button>
      </div>
      <p class="muted small center">الصفحة بتتحدّث لوحدها كل 5 ثواني.</p>
    `);
    wireOrderExtras(order);
    if (['delivered', 'rejected'].includes(order.status)) clearInterval(state.poll);
  };
  await draw();
  state.poll = setInterval(draw, 5000);
}

/* ---------------- الراوتر ---------------- */

async function route() {
  if (!state.boot) return;
  const hash = location.hash || '#/';
  clearInterval(state.poll);
  if (hash.startsWith('#/s/')) return renderShop(hash.slice(4).split('?')[0]);
  if (hash.startsWith('#/o/')) return renderOrder(hash.slice(4));
  // أي شاشة غير المحل: نفضّي المحل المفتوح ونخفي شريط السلة، ونسجّل الشاشة اللي نرجع لها
  state.shop = null;
  state.currentProducts = [];
  renderCartBar();
  state.backHash = hash;
  if (hash.startsWith('#/c/')) return renderCategory(hash.slice(4).split('?')[0]);
  if (hash === '#/cart') return renderCart();
  if (hash === '#/account') return renderAccount();
  if (hash === '#/cats') {
    state.showAllCats = true;
    await renderHome();
    const el = document.getElementById('catGrid');
    if (el) el.scrollIntoView({ block: 'start' });
    return;
  }
  if (hash === '#/offers') {
    await renderHome();
    const el = document.getElementById('offersSec');
    if (el) el.scrollIntoView({ block: 'start' });
    renderNav('offers');
    return;
  }
  return renderHome();
}

function storedAccount() {
  try { return JSON.parse(localStorage.getItem('wasla_customer') || '{}'); } catch (e) { return {}; }
}

/* أول فتح للتطبيق على الجهاز: بنبعت رقم مجهول للسيرفر عشان يعد الأجهزة */
function countOpen() {
  try {
    let dev = localStorage.getItem('wasla_device');
    if (!dev) {
      dev = 'd' + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('wasla_device', dev);
    }
    if (localStorage.getItem('wasla_open_sent') === '1') return;
    fetch('/api/app/open', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ device: dev }),
    }).then((r) => { if (r.ok) localStorage.setItem('wasla_open_sent', '1'); }).catch(() => {});
  } catch (e) { /* المتصفح مانع التخزين — مش مشكلة */ }
}

async function boot() {
  countOpen();
  const acc = storedAccount();
  if (acc && (acc.id || acc.email) && !accountComplete(acc)) {
    location.href = '/complete';
    return;
  }
  try {
    state.boot = await api('/bootstrap');
  } catch (err) {
    setHTML('view', `<div class="empty"><p>مش قادر أجيب البيانات: ${esc(err.message)}</p></div>`);
    return;
  }
  if (!state.boot.markazes.some((m) => m.name === state.markaz)) {
    state.markaz = state.boot.markazes.length ? state.boot.markazes[0].name : 'all';
  }
  if (!state.areaId) state.areaId = 'all';
  await route();
}

window.addEventListener('hashchange', route);
boot();


/* ---------------- الخريطة (Leaflet + OpenStreetMap) ---------------- */

let pinMap = null, pinMarker = null;

function mapBase(el, center, zoom) {
  const map = L.map(el, { zoomControl: false }).setView(center, zoom);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; مساهمو OpenStreetMap',
  }).addTo(map);
  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  return map;
}

function shopIcon() {
  return L.divIcon({
    className: 'map-pin-icon',
    html: '<span class="pin">' + icon('store', 'ic-md') + '</span>',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function clusterIcon(n) {
  return L.divIcon({
    className: 'map-pin-icon',
    html: '<span class="pin-cluster' + (n < 10 ? ' sm' : '') + '">' + n + '</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

function drawMapPins(map, shops) {
  map.eachLayer((layer) => {
    if (layer instanceof L.Marker) map.removeLayer(layer);
  });
  const zoom = map.getZoom();
  const cell = zoom >= 16 ? 0.0009 : zoom >= 14 ? 0.0035 : zoom >= 12 ? 0.009 : 0.04;
  const buckets = new Map();
  shops.forEach((s) => {
    const key = Math.round(s.lat / cell) + '|' + Math.round(s.lng / cell);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(s);
  });
  buckets.forEach((list) => {
    if (list.length === 1) {
      const s = list[0];
      const m = L.marker([s.lat, s.lng], { icon: shopIcon(), title: s.name }).addTo(map);
      m.bindTooltip(s.name, { direction: 'top' });
      m.on('click', () => { location.hash = '#/s/' + s.id; });
      return;
    }
    const lat = list.reduce((t, s) => t + s.lat, 0) / list.length;
    const lng = list.reduce((t, s) => t + s.lng, 0) / list.length;
    const m = L.marker([lat, lng], { icon: clusterIcon(list.length) }).addTo(map);
    m.bindTooltip(list.length + ' محل في المنطقة دي — دوس تقرّب', { direction: 'top' });
    m.on('click', () => map.setView([lat, lng], Math.min(17, map.getZoom() + 2)));
  });
}

function initHomeMap(shops) {
  const el = document.getElementById('mapHome');
  const link = document.getElementById('mapFallbackLink');
  const withGeo = (shops || []).filter((s) => s.lat != null && s.lng != null);
  if (!el) return;
  if (typeof L === 'undefined') {
    el.innerHTML = '<div class="map-off">الخريطة مش محمّلة (مفيش نت). استخدم اللينك تحت.</div>';
    return;
  }
  const center = withGeo.length ? [withGeo[0].lat, withGeo[0].lng] : [31.41667, 31.82139];
  const map = mapBase(el, center, 12);
  const drawPins = () => drawMapPins(map, withGeo);
  drawPins();
  map.on('zoomend', drawPins);
  const zoneSel = zoneById(state.areaId);
  if (state.markaz !== 'all' && zoneSel && zoneSel.lat != null) {
    map.setView([zoneSel.lat, zoneSel.lng], 13);
  } else if (withGeo.length > 1) {
    map.fitBounds(withGeo.map((s) => [s.lat, s.lng]), { padding: [24, 24], maxZoom: 13 });
  }
  if (link) {
    const c = map.getCenter();
    link.href = 'https://www.openstreetmap.org/#map=' + map.getZoom() + '/' + c.lat.toFixed(4) + '/' + c.lng.toFixed(4);
  }
  setTimeout(() => map.invalidateSize(), 150);
}

function initPinMap() {
  const el = document.getElementById('mapPin');
  if (!el || typeof L === 'undefined') return;
  const zone = zoneById(state.areaId);
  const center = zone && zone.lat != null ? [zone.lat, zone.lng] : [31.41667, 31.82139];
  pinMap = mapBase(el, center, 15);
  pinMarker = L.marker(center, {
    draggable: true,
    icon: L.divIcon({
      className: 'map-pin-icon',
      html: '<span class="pin pin-drop">' + icon('pin', 'ic-lg') + '</span>',
      iconSize: [34, 40],
      iconAnchor: [17, 40],
    }),
  }).addTo(pinMap);
  pinMarker.on('dragend', () => updatePinLabel(pinMarker.getLatLng()));
  pinMap.on('click', (e) => { pinMarker.setLatLng(e.latlng); updatePinLabel(e.latlng); });
  updatePinLabel(pinMarker.getLatLng());
  setTimeout(() => pinMap.invalidateSize(), 150);
}

function updatePinLabel(ll) {
  const el = document.getElementById('pinLabel');
  if (el) el.textContent = 'الموقع: ' + ll.lat.toFixed(4) + ' , ' + ll.lng.toFixed(4);
}

function pinPosition() {
  if (!pinMarker) return null;
  const ll = pinMarker.getLatLng();
  return { lat: Number(ll.lat.toFixed(5)), lng: Number(ll.lng.toFixed(5)) };
}

function useMyLocation() {
  if (!navigator.geolocation) { toast('جهازك مش بيدعم تحديد الموقع', true); return; }
  navigator.geolocation.getCurrentPosition((pos) => {
    const ll = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    if (pinMarker && pinMap) { pinMarker.setLatLng(ll); pinMap.setView(ll, 16); updatePinLabel(ll); }
  }, () => toast('مقدرناش نجيب موقعك — اسحب الدبوس بإيدك', true), { timeout: 8000 });
}

/* ---------------- التقييم ---------------- */

function starsHtml(avg, size) {
  const full = Math.round(Number(avg) || 0);
  let out = '<span class="stars-view ' + (size || '') + '">';
  for (let i = 1; i <= 5; i++) {
    out += '<span class="star-ico ' + (i <= full ? 'on' : '') + '">' + icon('star') + '</span>';
  }
  return out + '</span>';
}

function ratingLine(s) {
  if (!s.rating_count) return '<div class="s-rating muted">لسه مفيش تقييم</div>';
  return '<div class="s-rating">' + starsHtml(s.rating_avg) +
    ' <b>' + Number(s.rating_avg).toFixed(1) + '</b> <span class="muted">(' + s.rating_count + ' تقييم)</span></div>';
}

function ratingBadge(s) {
  if (!s.rating_count) return '<span class="badge badge-dir">لسه مفيش تقييم</span>';
  return '<span class="badge badge-rate">' + icon('star') + ' ' + Number(s.rating_avg).toFixed(1) + ' (' + s.rating_count + ')</span>';
}

async function loadReviews(shopId) {
  const box = document.getElementById('reviews');
  if (!box) return;
  box.innerHTML = '<div class="loading">بنجيب التقييمات…</div>';
  let data;
  try {
    data = await api('/shops/' + encodeURIComponent(shopId) + '/reviews');
  } catch (err) {
    box.innerHTML = '';
    return;
  }
  const rows = data.reviews.map((r) => `
    <div class="review">
      <div class="review-head">
        ${starsHtml(r.rating, 'sm')}
        <b>${esc(r.customer_name || 'عميل')}</b>
        <span class="muted small">${esc(r.order_code || '')} · ${esc(relTime(r.created_at))}</span>
      </div>
      ${r.comment ? `<div class="review-body">${esc(r.comment)}</div>` : ''}
    </div>`).join('');
  box.innerHTML = `
    <div class="section-title">${icon('star')} التقييمات
      <small>${data.count ? Number(data.avg).toFixed(1) + ' من ٥ · ' + data.count + ' تقييم' : 'لسه مفيش تقييم'}</small>
    </div>
    ${data.count ? rows : '<p class="muted small">أول تقييم بيظهر بعد أول طلب يتسلّم من المحل. مفيش تقييم من غير طلب حقيقي.</p>'}
  `;
}

function ratingFormHtml(order) {
  if (order.status !== 'delivered') return '';
  if (order.reviewed) {
    return '<section class="rate-box"><b>' + icon('check') + ' شكراً، تقييمك وصل.</b></section>';
  }
  return `<section class="rate-box">
      <b>قيّم ${esc(order.shop_name)}</b>
      <p class="muted small">التقييم بيتفتح بعد التسليم بس، ومرة واحدة لكل طلب.</p>
      <div class="stars" id="rateStars">
        ${[1, 2, 3, 4, 5].map((n) => `<button class="star" data-star="${n}">${icon('star')}</button>`).join('')}
      </div>
      <input id="rateComment" placeholder="اكتب رأيك في الأكل والخدمة (اختياري)">
      <button class="btn btn-primary" id="btnRate">ابعت التقييم</button>
    </section>`;
}

function wireOrderExtras(order) {
  const stars = document.getElementById('rateStars');
  const btn = document.getElementById('btnRate');
  if (stars && btn) {
    let value = 0;
    stars.onclick = (e) => {
      const b = e.target.closest('[data-star]');
      if (!b) return;
      value = Number(b.dataset.star);
      [...stars.querySelectorAll('.star')].forEach((el, i) => el.classList.toggle('on', i < value));
    };
    btn.onclick = async () => {
      if (!value) { toast('اختار عدد النجوم الأول', true); return; }
      btn.disabled = true;
      try {
        await api('/shops/' + encodeURIComponent(order.shop_id) + '/reviews', {
          method: 'POST',
          body: JSON.stringify({
            order_id: order.id,
            rating: value,
            comment: document.getElementById('rateComment').value.trim(),
          }),
        });
        toast('تقييمك اتسجل، شكراً');
        renderOrder(order.id);
      } catch (err) {
        toast(err.message, true);
        btn.disabled = false;
      }
    };
  }
  const rep = document.getElementById('btnReport');
  if (rep) rep.onclick = () => openReportSheet(order);
}

/* ---------------- البلاغات ---------------- */

const REPORT_REASONS = {
  phone: 'رقم تليفون غلط',
  address: 'عنوان غلط',
  closed: 'المحل مقفول',
  price: 'سعر غلط',
  order: 'مشكلة في الطلب',
};

function openReportSheet(order) {
  const shopId = order ? order.shop_id : (state.shop && state.shop.id);
  const shopName = order ? order.shop_name : (state.shop && state.shop.name) || '';
  if (!shopId) return;
  const last = JSON.parse(localStorage.getItem('wasla_customer') || '{}');
  document.getElementById('overlay').className = 'overlay show';
  const sheet = document.getElementById('sheet');
  sheet.className = 'sheet show';
  sheet.innerHTML = `
    <div class="sheet-head">
      <b>بلّغ عن ${esc(shopName)}</b>
      <button class="sheet-close" id="sheetClose">${icon('x')}</button>
    </div>
    <div class="sheet-body">
      <div class="chips" id="reasonChips">
        ${Object.entries(REPORT_REASONS).map(([k, v], i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-reason="${k}">${esc(v)}</button>`).join('')}
      </div>
      <label class="field"><span>تفاصيل (اختياري)</span><input id="repNote" placeholder="مثال: الرقم بيقول غير متاح"></label>
      <label class="field"><span>اسمك</span><input id="repName" value="${esc(last.name || '')}" placeholder="الاسم"></label>
      <label class="field"><span>موبايلك</span><input id="repPhone" inputmode="tel" value="${esc(last.phone || '')}" placeholder="01012345678"></label>
      <button class="btn btn-primary" id="btnSendReport">ابعت البلاغ</button>
      <p class="muted small">البلاغ بيوصل للإدارة ببيانات المحل والطلب لو موجود.</p>
    </div>
  `;
  document.getElementById('sheetClose').onclick = closeSheet;
  let reason = 'phone';
  document.getElementById('reasonChips').onclick = (e) => {
    const b = e.target.closest('[data-reason]');
    if (!b) return;
    reason = b.dataset.reason;
    [...document.querySelectorAll('#reasonChips .chip')].forEach((el) => el.classList.toggle('on', el === b));
  };
  document.getElementById('btnSendReport').onclick = async () => {
    const btn = document.getElementById('btnSendReport');
    btn.disabled = true;
    try {
      await api('/reports', {
        method: 'POST',
        body: JSON.stringify({
          shop_id: shopId,
          order_id: order ? order.id : null,
          reason,
          note: document.getElementById('repNote').value.trim(),
          reporter_name: document.getElementById('repName').value.trim(),
          reporter_phone: document.getElementById('repPhone').value.trim(),
        }),
      });
      closeSheet();
      toast('البلاغ وصل للإدارة، شكراً');
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false;
    }
  };
}


/* ---------------- بلوك موقع المحل (خريطة + اتجاهات + اتصال) ---------------- */

function mapsDirectionsUrl(s) {
  if (s.lat != null && s.lng != null) {
    return 'https://www.google.com/maps/dir/?api=1&destination=' + s.lat + ',' + s.lng;
  }
  const q = [s.name, s.address, s.area, s.markaz, 'دمياط', 'مصر'].filter(Boolean).join(', ');
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(q);
}

function shopAddressBlock(s) {
  const exact = s.loc_precision === 'exact';
  return `
    <section class="shop-loc">
      <div class="shop-loc-head">
        <b>${icon('pin')} مكان المحل</b>
        <span class="muted small">${exact ? 'الموقع محدد من صاحب المحل' : 'العنوان حسب المنطقة'}</span>
      </div>
      <div class="shop-loc-addr">${icon('store')} ${esc(s.address || s.area || '')}${s.markaz ? ' · ' + esc(s.markaz) : ''}</div>
      <div class="shop-loc-actions">
        <a class="btn btn-primary" id="btnDirections" href="${mapsDirectionsUrl(s)}" target="_blank" rel="noopener">${icon('pin')} الاتجاهات</a>
        ${s.phone
          ? `<a class="btn btn-call" href="tel:${esc(s.phone)}">${icon('phone')} اتصال</a>`
          : `<span class="btn btn-disabled">${icon('phone')} مفيش رقم</span>`}
      </div>
    </section>`;
}


/* ---------------- العروض ---------------- */

function offerCard(o) {
  return `
    <button class="offer-card" data-shop="${esc(o.shop_id)}">
      <span class="offer-badge">${icon('star')} ${esc(o.label)}</span>
      <b class="offer-title">${esc(o.title)}</b>
      <span class="offer-shop">${esc(o.shop_name)}${o.shop_area ? ' · ' + esc(o.shop_area) : ''}</span>
      ${o.expires_at ? `<span class="offer-until">${icon('clock')} لحد ${esc(o.expires_at)}</span>` : ''}
    </button>`;
}

async function loadHomeOffers() {
  const box = document.getElementById('offersSec');
  if (!box) return;
  let data;
  try { data = await api('/offers'); } catch (e) { box.innerHTML = ''; return; }
  if (!data.offers || !data.offers.length) {
    box.innerHTML = `<div class="section-title">${icon('star')} العروض <small>مفيش عروض معتمدة دلوقتي</small></div>`;
    return;
  }
  box.innerHTML = `
    <div class="section-title">${icon('star')} العروض <small>${data.offers.length} عرض من محلات معتمدة</small></div>
    <div class="offer-row">${data.offers.map(offerCard).join('')}</div>`;
  box.onclick = (e) => {
    const b = e.target.closest('[data-shop]');
    if (b) location.hash = '#/s/' + b.dataset.shop;
  };
}

function shopOffersBlock(offers) {
  if (!offers || !offers.length) return '';
  return `
    <section class="shop-offers">
      <div class="section-title">${icon('star')} عروض المحل</div>
      ${offers.map((o) => `
        <div class="shop-offer">
          <span class="offer-badge">${esc(o.label)}</span>
          <b>${esc(o.title)}</b>
          ${o.expires_at ? `<span class="muted small">${icon('clock')} لحد ${esc(o.expires_at)}</span>` : ''}
        </div>`).join('')}
    </section>`;
}


/* ---------------- الشريط السفلي والحساب ---------------- */

function cartBadge() {
  const n = Object.keys(state.cart).reduce((sum, id) => sum + cartCount(id), 0);
  return n ? `<span class="fb-badge">${n}</span>` : '';
}

function renderNav(active) {
  const el = document.getElementById('bottomnav');
  if (!el) return;
  const onHome = active === 'home';
  el.innerHTML = `
    <div class="floatbar">
      <a class="fb-round ${onHome ? 'on' : ''}" href="#/" title="الرئيسية">${icon('home')}</a>
      <button class="fb-round" id="navSearch" type="button" title="بحث">${icon('search')}</button>
      <a class="fb-round ${active === 'offers' ? 'on' : ''}" href="#/offers" title="العروض">${icon('star')}</a>
      <a class="fb-round fb-cart ${active === 'cart' ? 'on' : ''}" href="#/cart" id="navCart" title="السلة">${icon('cart')}${cartBadge()}</a>
      <a class="fb-round ${active === 'account' ? 'on' : ''}" href="#/account" title="حسابي">${icon('user')}</a>
    </div>`;
  const ns = document.getElementById('navSearch');
  if (ns) ns.onclick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    const box = document.getElementById('topQ');
    if (box) box.focus();
  };
}

function accountComplete(c) {
  return !!(c && c.name && c.phone && c.address);
}

function renderAccount() {
  renderTopbar();
  renderNav('account');
  const c = JSON.parse(localStorage.getItem('wasla_customer') || '{}');
  setHTML('view', `
    <section class="acc-card">
      <div class="acc-head">${icon('user', 'ic-lg')}<b>${c.name ? esc(c.name) : 'زائر'}</b></div>
      ${c.phone ? `<div class="muted small" dir="ltr">${esc(c.phone)}</div>` : '<p class="muted small">سجّل حسابك عشان طلباتك وتقييماتك تبقى باسمك.</p>'}
      <a class="btn btn-primary" href="${accountComplete(c) ? '/complete?edit=1' : '/auth'}">${icon('user')} ${accountComplete(c) ? 'تعديل بياناتي' : 'سجل كزبون'}</a>
      ${accountComplete(c) ? '' : '<p class="muted small">بياناتك لسه ناقصة — كمّلها عشان تقدر تطلب.</p>'}
      ${c.phone ? '<button class="btn btn-ghost" id="btnLogout">تسجيل الخروج</button>' : ''}
    </section>
    <section class="acc-links">
      <a class="acc-link" href="/register">${icon('store')} سجل محلك</a>
      <a class="acc-link" href="/shop.html">${icon('list')} لوحة المحل</a>
      <a class="acc-link" href="/courier.html">${icon('scooter')} شاشة المندوب</a>
      <a class="acc-link" href="/admin">${icon('gear')} لوحة الإدارة</a>
    </section>
    <p class="muted small center" style="padding:14px">وصلة — دليل محلات دمياط والتوصيل</p>`);
  const out = document.getElementById('btnLogout');
  if (out) out.onclick = () => {
    localStorage.removeItem('wasla_customer');
    renderAccount();
  };
}

/* ---------------- المحلات القريبة ---------------- */

function distanceKm(a, b) {
  const R = 6371;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const la1 = a.lat * Math.PI / 180;
  const la2 = b.lat * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function loadNearby(shops) {
  const box = document.getElementById('nearbySec');
  if (!box) return;
  const withGeo = (shops || []).filter((s) => s.lat != null && s.lng != null);
  const draw = (origin, label) => {
    const list = withGeo
      .map((s) => ({ s, km: distanceKm(origin, s) }))
      .sort((x, y) => x.km - y.km)
      .slice(0, 6);
    box.innerHTML = `
      <div class="section-title">${icon('pin')} محلات قريبة منك <small>${esc(label)}</small></div>
      <div class="offer-row">
        ${list.map(({ s, km }) => `
          <button class="near-card" data-shop="${esc(s.id)}">
            <span class="near-ico">${catIcon(s.category_id, 'ic-md')}</span>
            <b>${esc(s.name)}</b>
            <span class="muted small">${km < 1 ? Math.round(km * 1000) + ' متر' : km.toFixed(1) + ' كم'}</span>
            <span class="muted small">${esc(s.area || s.markaz || '')}</span>
          </button>`).join('')}
      </div>`;
    box.onclick = (e) => {
      const b = e.target.closest('[data-shop]');
      if (b) location.hash = '#/s/' + b.dataset.shop;
    };
  };
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => draw({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 'حسب موقعك الحالي'),
      () => {
        const z = zoneById(state.areaId);
        const origin = z && z.lat != null ? { lat: z.lat, lng: z.lng } : { lat: 31.41667, lng: 31.82139 };
        draw(origin, 'حسب المنطقة المختارة');
      },
      { timeout: 6000, maximumAge: 60000 }
    );
  } else {
    draw({ lat: 31.41667, lng: 31.82139 }, 'حسب المنطقة المختارة');
  }
}
