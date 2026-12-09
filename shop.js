/* وصلة — لوحة المحل */

const SH = { boot: null, shopId: null, orders: [], tab: 'new', timer: null };

const TABS = [
  { id: 'new', label: 'طلبات جديدة', match: (o) => o.status === 'pending' },
  { id: 'work', label: 'بيتحضّر', match: (o) => ['accepted', 'preparing'].includes(o.status) },
  { id: 'ready', label: 'جاهز', match: (o) => o.status === 'ready' },
  { id: 'done', label: 'خلصت', match: (o) => ['delivered', 'rejected'].includes(o.status) },
];

async function init() {
  try {
    SH.boot = await api('/bootstrap');
  } catch (e) {
    setHTML('list', '<div class="empty">مش قادرين نوصل للسيرفر</div>');
    return;
  }
  const partners = SH.boot.shops.filter((s) => s.kind === 'partner');
  SH.shopId = localStorage.getItem('wasla_shop') || (partners[0] || {}).id;
  if (!partners.some((s) => s.id === SH.shopId)) SH.shopId = (partners[0] || {}).id;
  const sel = document.getElementById('shopSelect');
  sel.innerHTML = partners.map((s) => `<option value="${s.id}">${esc(s.name)} — ${esc(s.area || s.markaz || '')}</option>`).join('');
  sel.value = SH.shopId;
  sel.addEventListener('change', () => {
    SH.shopId = sel.value;
    localStorage.setItem('wasla_shop', SH.shopId);
    load();
    loadOffers();
    loadLocation();
    loadProfile();
  });
  renderTabs();
  await load();
  await loadOffers();
  await loadLocation();
  await loadProfile();
  SH.timer = setInterval(load, 4000);
}

function renderTabs() {
  setHTML('tabs', TABS.map((t) => {
    const n = SH.orders.filter(t.match).length;
    return `<button class="${SH.tab === t.id ? 'active' : ''}" onclick="pickTab('${t.id}')">${t.label}${n ? ` <span class="n">(${n})</span>` : ''}</button>`;
  }).join(''));
}

function pickTab(id) { SH.tab = id; renderTabs(); renderList(); }

async function load() {
  try {
    const data = await api(`/shop/${SH.shopId}/orders`);
    SH.orders = data.orders;
    renderTabs();
    renderList();
  } catch (e) { /* ignore */ }
}

function renderList() {
  const tab = TABS.find((t) => t.id === SH.tab);
  const orders = SH.orders.filter(tab.match).sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  if (!orders.length) {
    setHTML('list', `<div class="empty card" style="margin-top:12px"><span class="big">${icon('receipt','ic-xl')}</span>مفيش طلبات في القسم ده دلوقتي.<br>الصفحة بتتحدّث لوحدها كل شوية.</div>`);
    return;
  }
  setHTML('list', orders.map(card).join(''));
}

function card(o) {
  const lines = o.items.map((i) => `<div class="order-line"><span>${esc(i.name)} × ${i.qty}</span><span>${egp(i.price * i.qty)}</span></div>`).join('');
  const ml = mapLink(o);
  let actions = '';
  if (o.status === 'pending') {
    actions = `<button class="btn btn-primary btn-sm" onclick="setStatus('${o.id}','accepted')">قبول الطلب</button>
      <button class="btn btn-danger btn-sm" onclick="setStatus('${o.id}','rejected')">رفض</button>`;
  } else if (o.status === 'accepted') {
    actions = `<button class="btn btn-primary btn-sm" onclick="setStatus('${o.id}','preparing')">ابدأ التحضير</button>`;
  } else if (o.status === 'preparing') {
    actions = `<button class="btn btn-primary btn-sm" onclick="setStatus('${o.id}','ready')">الطلب جاهز للتوصيل</button>`;
  } else if (o.status === 'ready') {
    actions = `<span class="pill">${icon('hourglass')} مستني مندوب ياخده</span>`;
  } else if (o.status === 'delivered') {
    actions = `<span class="pill" style="background:var(--ok-soft);color:var(--ok)">${icon('check')} اتسلّم ${o.courier_name ? '— ' + esc(o.courier_name) : ''}</span>`;
  } else if (o.status === 'rejected') {
    actions = `<span class="pill" style="background:var(--danger-soft);color:var(--danger)">${icon('x')} مرفوض</span>`;
  }
  return `<div class="card order-card">
    <div class="order-head">
      <span class="order-code">${codeTag(o.code)}</span>
      ${statusPill(o.status)}
      <span class="order-time">${relTime(o.created_at)}</span>
    </div>
    <div class="order-lines">${lines}</div>
    <div class="customer-box">
      <b>${esc(o.customer_name)}</b> · <a href="tel:${esc(o.customer_phone)}" style="color:var(--brand);font-weight:700">${esc(o.customer_phone)}</a><br>
      ${esc(o.address)} — ${esc(o.zone_name || '')}
      ${ml ? `<br><a href="${ml}" target="_blank" style="color:var(--brand);font-size:12px">${icon('pin')} موقع العميل على الخريطة</a>` : ''}
      ${o.notes ? `<div style="margin-top:4px">${icon('note')} ${esc(o.notes)}</div>` : ''}
    </div>
    <div class="order-foot" style="margin-top:8px">
      <span class="pill" style="background:var(--brand-soft);color:var(--brand-2)">${icon('cash')} كاش ${egp(o.total)}</span>
      <span class="pill">توصيل ${egp(o.delivery_fee)}</span>
    </div>
    <div class="order-actions">${actions}</div>
  </div>`;
}

async function setStatus(id, status) {
  try {
    await api(`/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status, by: 'المحل' }) });
    toast(status === 'accepted' ? 'قبلت الطلب' : status === 'rejected' ? 'رفضت الطلب' : 'اتحدّثت الحالة');
    await load();
  } catch (e) { toast(e.message, true); }
}

init();


/* ---------------- عروض المحل ---------------- */

const OFFER_STATUS = {
  pending: { label: 'مستني موافقة الإدارة', cls: 'badge-demo' },
  approved: { label: 'معتمد وبيظهر للعملاء', cls: 'badge-open' },
  rejected: { label: 'مرفوض', cls: 'badge-dir' },
};

async function loadOffers() {
  const box = document.getElementById('offersBox');
  if (!box) return;
  let data;
  try { data = await api('/shop/' + SH.shopId + '/offers'); } catch (e) { return; }
  const rows = (data.offers || []).map((o) => {
    const st = OFFER_STATUS[o.status] || OFFER_STATUS.pending;
    return `<div class="offer-item">
        <span class="offer-badge">${icon('star')} ${esc(o.label)}</span>
        <b>${esc(o.title)}</b>
        <span class="muted small">${icon('clock')} لحد ${esc(o.expires_at)}</span>
        <span class="badge ${st.cls}">${st.label}</span>
      </div>`;
  }).join('');
  box.innerHTML = `
    <div class="section-title">${icon('star')} عروض المحل <small>العرض بيظهر بعد موافقة الإدارة</small></div>
    <form class="offer-form" id="offerForm">
      <input name="title" required placeholder="عنوان العرض — مثال: خصم ٢٠٪ على الكشري">
      <div class="row2">
        <select name="kind">
          <option value="percent">خصم بالنسبة المئوية</option>
          <option value="price">سعر ثابت (ج.م)</option>
        </select>
        <input name="value" inputmode="decimal" required placeholder="القيمة">
      </div>
      <input name="expires_at" type="date" required>
      <button class="btn btn-primary" type="submit">${icon('plus')} ابعت العرض للمراجعة</button>
    </form>
    ${rows || '<p class="muted small">مفيش عروض لسه.</p>'}
  `;
  const form = document.getElementById('offerForm');
  if (form) form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    try {
      await api('/shop/' + SH.shopId + '/offers', {
        method: 'POST',
        body: JSON.stringify({
          title: fd.get('title'),
          kind: fd.get('kind'),
          value: Number(fd.get('value')),
          expires_at: fd.get('expires_at'),
        }),
      });
      toast('العرض اتبعت، مستني موافقة الإدارة');
      loadOffers();
    } catch (err) { toast(err.message, true); }
  };
}


/* ---------------- موقع المحل ---------------- */

let shopLocMap = null, shopLocMarker = null;

async function loadLocation() {
  const box = document.getElementById('locBox');
  if (!box) return;
  const shop = (SH.boot.shops || []).find((s) => s.id === SH.shopId) || {};
  box.innerHTML = `
    <div class="section-title">${icon('pin')} موقع المحل</div>
    <p class="muted small">${shop.has_location ? 'الموقع محدد — المندوب والعميل بيوصلوا بالاتجاهات.' : 'لسه محددتش الموقع. حدده عشان المندوب يلاقي المحل.'}</p>
    <div class="map-box map-pin" id="shopLocMap"></div>
    <div class="pin-line">
      <span class="muted small" id="shopLocLabel"></span>
      <button class="btn btn-ghost btn-sm" id="shopLocGeo">${icon('pin')} موقعي الحالي</button>
    </div>
    <button class="btn btn-primary" id="shopLocSave" style="margin-top:9px">${icon('check')} احفظ الموقع</button>`;
  if (typeof L === 'undefined') return;
  const center = shop.lat != null && shop.lng != null ? [shop.lat, shop.lng] : [31.41667, 31.82139];
  shopLocMap = L.map('shopLocMap', { zoomControl: false }).setView(center, shop.has_location ? 16 : 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(shopLocMap);
  L.control.zoom({ position: 'bottomleft' }).addTo(shopLocMap);
  [150, 500, 1000, 1800].forEach((t) => setTimeout(() => shopLocMap && shopLocMap.invalidateSize(), t));
  /* الخريطة بتترسم وهي مخفية جوه التبويب — بنعيد حساب الحجم أول ما تظهر */
  const mapEl = document.getElementById('shopLocMap');
  if (mapEl && window.IntersectionObserver) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && shopLocMap) setTimeout(() => shopLocMap.invalidateSize(), 80);
      });
    }, { threshold: 0.15 });
    io.observe(mapEl);
  }
  window.addEventListener('scroll', () => { if (shopLocMap) shopLocMap.invalidateSize(); }, { passive: true });
  shopLocMarker = L.marker(center, {
    draggable: true,
    icon: L.divIcon({
      className: 'map-pin-icon',
      html: '<span class="pin pin-drop">' + icon('pin', 'ic-lg') + '</span>',
      iconSize: [34, 40], iconAnchor: [17, 40],
    }),
  }).addTo(shopLocMap);
  const label = (ll) => {
    const el = document.getElementById('shopLocLabel');
    if (el) el.textContent = ll.lat.toFixed(5) + ' , ' + ll.lng.toFixed(5);
  };
  shopLocMarker.on('dragend', () => label(shopLocMarker.getLatLng()));
  shopLocMap.on('click', (e) => { shopLocMarker.setLatLng(e.latlng); label(e.latlng); });
  label(shopLocMarker.getLatLng());
  document.getElementById('shopLocGeo').onclick = () => {
    if (!navigator.geolocation) { toast('جهازك مش بيدعم تحديد الموقع', true); return; }
    navigator.geolocation.getCurrentPosition((pos) => {
      const ll = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      shopLocMarker.setLatLng(ll); shopLocMap.setView(ll, 16); label(ll);
    }, () => toast('مقدرناش نجيب موقعك', true), { timeout: 8000 });
  };
  document.getElementById('shopLocSave').onclick = async () => {
    const ll = shopLocMarker.getLatLng();
    try {
      await api('/shops/' + SH.shopId + '/location', {
        method: 'POST',
        body: JSON.stringify({ lat: ll.lat, lng: ll.lng, by: 'صاحب المحل' }),
      });
      toast('الموقع اتحفظ');
      SH.boot = await api('/bootstrap');
      loadLocation();
    } catch (err) { toast(err.message, true); }
  };
  setTimeout(() => shopLocMap.invalidateSize(), 150);
}

/* ---------------- بيانات المحل ---------------- */

async function loadProfile() {
  const box = document.getElementById('profileBox');
  if (!box) return;
  const shop = (SH.boot.shops || []).find((s) => s.id === SH.shopId) || {};
  box.innerHTML = `
    <div class="section-title">${icon('edit')} بيانات المحل</div>
    <form class="offer-form" id="profileForm">
      <input name="name" value="${esc(shop.name || '')}" placeholder="اسم المحل" required>
      <input name="phone" value="${esc(shop.phone || '')}" placeholder="تليفون المحل" required>
      <input name="address" value="${esc(shop.address || '')}" placeholder="العنوان بالتفصيل" required>
      <input name="hours" value="${esc(shop.hours || '')}" placeholder="مواعيد العمل">
      <button class="btn btn-primary" type="submit">${icon('check')} احفظ التعديلات</button>
    </form>
    <div class="section-title">${icon('bag')} صور المحل</div>
    <div class="photo-grid" id="shopPhotoGrid"></div>
    <label class="btn btn-ghost btn-sm photo-pick">${icon('plus')} ضيف صور
      <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden id="shopPhotoInput">
    </label>
    <p class="muted small">أول صورة هي الغلاف اللي بتظهر على كارت المحل في الرئيسية.</p>`;
  document.getElementById('profileForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await api('/shop/' + SH.shopId + '/profile', {
        method: 'POST',
        body: JSON.stringify({
          name: f.name.value.trim(),
          phone: f.phone.value.trim(),
          address: f.address.value.trim(),
          hours: f.hours.value.trim(),
        }),
      });
      toast('بيانات المحل اتحدثت');
      SH.boot = await api('/bootstrap');
      loadProfile();
    } catch (err) { toast(err.message, true); }
  };
}

/* ---------------- صور المحل ---------------- */
async function loadPhotos() {
  const grid = document.getElementById('shopPhotoGrid');
  if (!grid) return;
  let shop = {};
  try {
    shop = await api('/shops/' + encodeURIComponent(SH.shopId));
  } catch (err) {
    grid.innerHTML = '<p class="muted small">مش قادر أجيب الصور</p>';
    return;
  }
  const photos = (shop.shop && shop.shop.photos) || [];
  grid.innerHTML = photos.length
    ? photos.map((ph, i) => `
      <div class="ph-thumb${i === 0 || ph.kind === 'cover' ? ' is-cover' : ''}">
        <img src="${esc(ph.url)}" alt="">
        ${ph.kind === 'cover' ? '<span class="ph-tag">غلاف</span>' : ''}
        <button type="button" class="ph-x" data-del="${esc(ph.id)}" aria-label="شيل">×</button>
      </div>`).join('')
    : '<p class="muted small">مفيش صور لسه — ضيف صورة غلاف وصور للمكان.</p>';

  const input = document.getElementById('shopPhotoInput');
  if (input) {
    input.onchange = async () => {
      const files = Array.from(input.files || []).slice(0, 8);
      const images = [];
      for (const file of files) {
        if (file.size > 2.2 * 1024 * 1024) { toast('صورة كبيرة: ' + file.name, true); continue; }
        const data = await new Promise((res) => {
          const fr = new FileReader();
          fr.onload = () => res(String(fr.result));
          fr.readAsDataURL(file);
        });
        images.push({ data, kind: images.length === 0 && !photos.length ? 'cover' : 'place' });
      }
      if (!images.length) return;
      try {
        await api('/shop/' + SH.shopId + '/photos', { method: 'POST', body: JSON.stringify({ images }) });
        toast('الصور اتحفظت');
        loadPhotos();
      } catch (err) { toast(err.message, true); }
      input.value = '';
    };
  }
  grid.onclick = async (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    try {
      await api('/shop/' + SH.shopId + '/photo-remove', { method: 'POST', body: JSON.stringify({ photo_id: btn.dataset.del }) });
      toast('الصورة اتشالت');
      loadPhotos();
    } catch (err) { toast(err.message, true); }
  };
}

const _loadProfile = loadProfile;
loadProfile = async function () {
  await _loadProfile.apply(this, arguments);
  loadPhotos();
};
