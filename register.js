/* وصلة — تسجيل صاحب المحل
   الطريقة الأولى: محلك موجود في الدليل → اختاره وأثبت إنه بتاعك.
   الطريقة التانية: محلك مش موجود → ضيفه من الأول.
   الاتنين بيمروا على نفس فحص التكرار، وبعدها الإدارة بتراجع وتوافق. */

const R = {
  boot: null,
  mode: 'claim',
  q: '',
  selected: null,
  result: null,     // {type:'ok'|'dup'|'err', ...}
  markaz: '',
};

function catOf(id) {
  const c = (R.boot.categories || []).find((x) => x.id === id);
  return c || { name: 'محل', icon: 'store' };
}

function norm(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .toLowerCase().trim();
}

function markazes() { return R.boot.markazes || []; }

function areasOf(markaz) {
  const m = markazes().find((x) => x.name === markaz);
  return m ? m.areas : [];
}

function directoryShops() {
  const q = norm(R.q);
  return (R.boot.shops || [])
    .filter((s) => s.kind === 'directory' && !s.claimed)
    .filter((s) => {
      if (!q) return true;
      return norm([s.name, s.area, s.markaz, s.address, s.phone].join(' ')).includes(q);
    })
    .slice(0, 40);
}

/* ---------------- العرض ---------------- */

function render() {
  setHTML('view', `
    <section class="reg-intro">
      <h1>سجّل محلك في وصلة</h1>
      <p class="muted">التسجيل مجاني. بعد المراجعة، محلك يظهر للعملاء ويستقبل طلبات توصيل، والفلوس كاش عند الاستلام.</p>
    </section>

    <div class="seg" id="seg">
      <button class="${R.mode === 'claim' ? 'on' : ''}" data-mode="claim">محلي موجود في الدليل</button>
      <button class="${R.mode === 'new' ? 'on' : ''}" data-mode="new">محلي مش موجود</button>
    </div>

    ${R.result ? resultBox() : ''}

    <section id="panel">
      ${R.mode === 'claim' ? claimPanel() : newPanel()}
    </section>
  `);

  document.getElementById('seg').onclick = (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    R.mode = b.dataset.mode;
    R.result = null;
    R.selected = null;
    render();
  };

  if (R.mode === 'claim') {
    const q = document.getElementById('claimQ');
    if (q) q.oninput = (e) => {
      R.q = e.target.value;
      const list = document.getElementById('claimList');
      const shops = directoryShops();
      list.innerHTML = shops.length ? shops.map(claimRow).join('') : '<div class="empty small-empty">مفيش نتيجة. جرّب اسم تاني، أو اختار «محلي مش موجود».</div>';
    };
    document.getElementById('claimList').onclick = (e) => {
      const row = e.target.closest('[data-pick]');
      if (!row) return;
      R.selected = (R.boot.shops || []).find((s) => s.id === row.dataset.pick) || null;
      R.result = null;
      render();
    };
    const form = document.getElementById('claimForm');
    if (form) form.onsubmit = submitClaim;
    const back = document.getElementById('unpick');
    if (back) back.onclick = () => { R.selected = null; render(); };
  } else {
    const form = document.getElementById('newForm');
    if (form) form.onsubmit = submitNew;
    const mk = document.getElementById('fMarkaz');
    if (mk) mk.onchange = (e) => {
      R.markaz = e.target.value;
      const dl = document.getElementById('areaList');
      if (dl) dl.innerHTML = areasOf(R.markaz).map((a) => `<option value="${esc(a.name)}"></option>`).join('');
    };
  }
}

function resultBox() {
  const r = R.result;
  if (r.type === 'ok') {
    return `<div class="alert ok">
        <b>${esc(r.title)}</b>
        <p>${esc(r.text)}</p>
        ${r.extra ? `<p class="small">${esc(r.extra)}</p>` : ''}
        <a class="btn btn-ghost" href="/">رجوع للدليل</a>
      </div>`;
  }
  if (r.type === 'dup') {
    return `<div class="alert bad">
        <b>مش هنقدر نسجّل المحل</b>
        <p>${esc(r.text)}</p>
        ${r.shop ? `<div class="dup-card">
            <div><b>${esc(r.shop.name)}</b></div>
            <div class="muted small">${esc(r.shop.area || '')}${r.shop.markaz ? ' · ' + esc(r.shop.markaz) : ''}</div>
            ${r.shop.phone ? `<div class="muted small" dir="ltr">${esc(r.shop.phone)}</div>` : ''}
          </div>` : ''}
        <p class="small">لو ده محلك فعلاً ومسجل قبل كده، كلّم الإدارة وهي هتظبطه.</p>
      </div>`;
  }
  return `<div class="alert bad"><b>حصلت مشكلة</b><p>${esc(r.text)}</p></div>`;
}

function claimRow(s) {
  const cat = catOf(s.category_id);
  return `<button class="pick-row" data-pick="${s.id}">
      <span class="pick-emoji">${catIcon(s.category_id, 'ic-md')}</span>
      <span class="pick-body">
        <b>${esc(s.name)}</b>
        <span class="muted small">${esc(cat.name)} · ${esc(s.area || '')}${s.markaz ? ' · ' + esc(s.markaz) : ''}</span>
        <span class="muted small" dir="ltr">${esc(s.phone || 'مفيش رقم منشور')}</span>
      </span>
    </button>`;
}

function claimPanel() {
  if (R.selected) {
    const s = R.selected;
    const cat = catOf(s.category_id);
    return `
      <div class="picked">
        <div class="picked-head">
          <span class="pick-emoji">${catIcon(s.category_id, 'ic-md')}</span>
          <div>
            <b>${esc(s.name)}</b>
            <div class="muted small">${esc(cat.name)} · ${esc(s.area || '')}${s.markaz ? ' · ' + esc(s.markaz) : ''}</div>
            <div class="muted small">${esc(s.phone || 'مفيش رقم منشور')}</div>
          </div>
        </div>
        <button class="link-btn" id="unpick">مش ده المحل — اختار تاني</button>
      </div>
      <form id="claimForm" class="form">
        <label class="field"><span>اسمك (صاحب المحل أو المسؤول)</span><input name="owner_name" required placeholder="مثال: محمد السيد"></label>
        <label class="field"><span>موبايلك</span><input name="owner_phone" inputmode="tel" required placeholder="01012345678"></label>
        <label class="field"><span>ملاحظة للإدارة (اختياري)</span><input name="note" placeholder="مثال: أنا صاحب المحل، عايز أستقبل طلبات"></label>
        <button class="btn btn-primary" type="submit">ابعت طلب التسجيل</button>
        <p class="muted small">بنسجّل الرقم اللي هتكلمك عليه، والإدارة بتراجع إن المحل بتاعك قبل ما يتفتح للطلب.</p>
      </form>`;
  }
  const shops = directoryShops();
  return `
    <label class="field search-field">
      <span>دوّر على محلك في دليل دمياط</span>
      <input id="claimQ" type="search" value="${esc(R.q)}" placeholder="اسم المحل، أو الشارع، أو رقم التليفون">
    </label>
    <div class="pick-list" id="claimList">
      ${shops.length ? shops.map(claimRow).join('') : '<div class="empty small-empty">مفيش نتيجة. جرّب اسم تاني، أو اختار «محلي مش موجود».</div>'}
    </div>`;
}

function newPanel() {
  const cats = (R.boot.categories || []).map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const mks = markazes().map((m) => `<option value="${esc(m.name)}" ${m.name === (R.markaz || 'دمياط') ? 'selected' : ''}>${esc(m.name)}</option>`).join('');
  const areas = areasOf(R.markaz || 'دمياط');
  return `
    <form id="newForm" class="form">
      <label class="field"><span>اسم المحل</span><input name="name" required placeholder="مثال: مشويات الكيلاني"></label>
      <label class="field"><span>التصنيف</span><select name="category_id" required>${cats}</select></label>
      <label class="field"><span>المركز</span><select name="markaz" id="fMarkaz" required>${mks}</select></label>
      <label class="field"><span>المنطقة / الشارع</span>
        <input name="area" list="areaList" required placeholder="مثال: شارع الجلاء">
        <datalist id="areaList">${areas.map((a) => `<option value="${esc(a.name)}"></option>`).join('')}</datalist>
      </label>
      <label class="field"><span>العنوان بالتفصيل</span><input name="address" required placeholder="شارع، رقم، علامة مميزة"></label>
      <label class="field"><span>تليفون المحل</span><input name="phone" inputmode="tel" required placeholder="0572xxxxxx أو 010xxxxxxxx"></label>
      <label class="field"><span>مواعيد العمل (اختياري)</span><input name="hours" placeholder="مثال: ١٠ ص — ١٢ م"></label>
      <div class="field">
        <span>مكان المحل بالظبط على الخريطة (مهم للمندوب والعملاء)</span>
        <div class="map-box map-pin" id="regMap"></div>
        <div class="pin-line">
          <span class="muted small" id="regPinLabel">لسه محددتش الموقع</span>
          <button type="button" class="btn btn-ghost btn-sm" id="regGeo">${icon('pin')} موقعي الحالي</button>
        </div>
      </div>
      <div class="field">
        <span>صور المحل (صورة غلاف + صور للمكان)</span>
        <div class="photo-grid" id="regPhotoGrid"></div>
        <label class="btn btn-ghost btn-sm photo-pick">${icon('plus')} ضيف صور
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden id="regPhotoInput">
        </label>
        <p class="muted small">أول صورة بتتحول لغلاف المحل وتظهر على الكارت وفي صفحة المحل. PNG أو JPG، أقل من ٢ ميجا للصورة.</p>
      </div>
      <label class="field"><span>اسمك</span><input name="owner_name" required placeholder="صاحب المحل أو المسؤول"></label>
      <label class="field"><span>موبايلك</span><input name="owner_phone" inputmode="tel" required placeholder="01012345678"></label>
      <button class="btn btn-primary" type="submit">ابعت طلب التسجيل</button>
      <p class="muted small">بنتأكد الأول إن النشاط ده مش مسجل قبل كده (نفس التليفون، أو نفس الاسم في نفس المنطقة، أو اسم قريب في نفس التصنيف). بعدها الإدارة بتراجع وتوافق، والمحل ميظهرش للعملاء قبل الموافقة.</p>
    </form>`;
}

/* ---------------- الإرسال ---------------- */

async function post(body) {
  const res = await fetch('/api/shops/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* ignore */ }
  return { ok: res.ok, status: res.status, data };
}

async function submitClaim(e) {
  e.preventDefault();
  const f = e.target;
  const btn = f.querySelector('button[type=submit]');
  btn.disabled = true;
  const r = await post({
    mode: 'claim',
    shop_id: R.selected.id,
    owner_name: f.owner_name.value,
    owner_phone: f.owner_phone.value,
    note: f.note.value,
  });
  btn.disabled = false;
  if (r.ok) {
    R.result = {
      type: 'ok',
      title: 'طلبك وصل',
      text: `سجّلنا طلب تسجيل «${R.selected.name}» وهو مستني مراجعة الإدارة. هنكلمك على ${f.owner_phone.value} لما نخلص.`,
      extra: 'لحد ما نوافق، المحل بيفضل في الدليل من غير طلب.',
    };
    R.selected = null;
  } else if (r.status === 409) {
    R.result = { type: 'dup', text: r.data.error || 'البيانات دي مسجلة قبل كده.', shop: (r.data.duplicate || {}).shop };
  } else {
    R.result = { type: 'err', text: r.data.error || 'حصلت مشكلة، جرّب تاني.' };
  }
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function submitNew(e) {
  e.preventDefault();
  const f = e.target;
  const btn = f.querySelector('button[type=submit]');
  btn.disabled = true;
  const payload = {
    mode: 'new',
    name: f.name.value,
    category_id: f.category_id.value,
    markaz: f.markaz.value,
    area: f.area.value,
    address: f.address.value,
    phone: f.phone.value,
    hours: f.hours.value,
    owner_name: f.owner_name.value,
    owner_phone: f.owner_phone.value,
    photos: REG_PHOTOS.map((d, i) => ({ data: d, kind: i === 0 ? 'cover' : 'place' })),
  };
  if (typeof regMarker !== 'undefined' && regMarker) {
    const ll = regMarker.getLatLng();
    payload.lat = Number(ll.lat.toFixed(5));
    payload.lng = Number(ll.lng.toFixed(5));
  }
  const r = await post(payload);
  btn.disabled = false;
  if (r.ok) {
    R.result = {
      type: 'ok',
      title: 'محلك اتسجل — مستني الموافقة',
      text: `سجّلنا «${payload.name}» في ${payload.area} (${payload.markaz}). المحل مش هيظهر للعملاء غير لما الإدارة توافق، وبعدها بيتفتح له منيو وطلب وتوصيل.`,
      extra: `هنكلمك على ${payload.owner_phone}.`,
    };
  } else if (r.status === 409) {
    R.result = { type: 'dup', text: r.data.error || 'البيانات دي مسجلة قبل كده.', shop: (r.data.duplicate || {}).shop };
  } else {
    R.result = { type: 'err', text: r.data.error || 'حصلت مشكلة، جرّب تاني.' };
  }
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------- البداية ---------------- */

async function boot() {
  try {
    R.boot = await api('/bootstrap');
  } catch (err) {
    setHTML('view', `<div class="empty"><p>مش قادر أجيب البيانات: ${esc(err.message)}</p></div>`);
    return;
  }
  R.markaz = markazes().length ? markazes()[0].name : 'دمياط';
  const params = new URLSearchParams(location.search);
  const claimId = params.get('claim');
  if (claimId) {
    const shop = (R.boot.shops || []).find((s) => s.id === claimId);
    if (shop) { R.mode = 'claim'; R.selected = shop; }
  }
  render();
}

boot();


/* ---------------- خريطة تحديد موقع المحل في فورم التسجيل ---------------- */

let regMap = null, regMarker = null;

function initRegMap() {
  const el = document.getElementById('regMap');
  if (!el || typeof L === 'undefined') return;
  const m = R.markaz || 'دمياط';
  const base = (R.boot.zones || []).find((z) => z.markaz === m && z.lat != null);
  const center = base ? [base.lat, base.lng] : [31.41667, 31.82139];
  regMap = L.map(el, { zoomControl: false }).setView(center, 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(regMap);
  L.control.zoom({ position: 'bottomleft' }).addTo(regMap);
  regMarker = L.marker(center, {
    draggable: true,
    icon: L.divIcon({
      className: 'map-pin-icon',
      html: '<span class="pin pin-drop">' + icon('pin', 'ic-lg') + '</span>',
      iconSize: [34, 40], iconAnchor: [17, 40],
    }),
  }).addTo(regMap);
  const label = (ll) => {
    const el2 = document.getElementById('regPinLabel');
    if (el2) el2.textContent = 'الموقع: ' + ll.lat.toFixed(4) + ' , ' + ll.lng.toFixed(4);
  };
  regMarker.on('dragend', () => label(regMarker.getLatLng()));
  regMap.on('click', (e) => { regMarker.setLatLng(e.latlng); label(e.latlng); });
  label(regMarker.getLatLng());
  const geo = document.getElementById('regGeo');
  if (geo) geo.onclick = () => {
    if (!navigator.geolocation) { toast('جهازك مش بيدعم تحديد الموقع', true); return; }
    navigator.geolocation.getCurrentPosition((pos) => {
      const ll = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      regMarker.setLatLng(ll);
      regMap.setView(ll, 16);
      label(ll);
    }, () => toast('مقدرناش نجيب موقعك — اسحب الدبوس بإيدك', true), { timeout: 8000 });
  };
  setTimeout(() => regMap.invalidateSize(), 150);
}

const regView = document.getElementById('view');
if (regView) {
  new MutationObserver(() => {
    const el = document.getElementById('regMap');
    if (el && !el.dataset.ready) { el.dataset.ready = '1'; initRegMap(); }
  }).observe(regView, { childList: true, subtree: true });
}

/* ---------------- صور المحل في التسجيل ---------------- */
const REG_PHOTOS = [];

function paintRegPhotos() {
  const grid = document.getElementById('regPhotoGrid');
  if (!grid) return;
  grid.innerHTML = REG_PHOTOS.map((src, i) => `
    <div class="ph-thumb${i === 0 ? ' is-cover' : ''}">
      <img src="${src}" alt="">
      ${i === 0 ? '<span class="ph-tag">غلاف</span>' : ''}
      <button type="button" class="ph-x" data-rm="${i}" aria-label="شيل">×</button>
    </div>`).join('');
}

document.addEventListener('change', (e) => {
  if (!e.target || e.target.id !== 'regPhotoInput') return;
  const room = 8 - REG_PHOTOS.length;
  Array.from(e.target.files || []).slice(0, Math.max(0, room)).forEach((file) => {
    if (file.size > 2.2 * 1024 * 1024) {
      toast('الصورة كبيرة — خليها أقل من ٢ ميجا', true);
      return;
    }
    const fr = new FileReader();
    fr.onload = () => {
      REG_PHOTOS.push(String(fr.result));
      paintRegPhotos();
    };
    fr.readAsDataURL(file);
  });
  e.target.value = '';
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-rm]');
  if (!btn || !document.getElementById('regPhotoGrid')) return;
  REG_PHOTOS.splice(Number(btn.dataset.rm), 1);
  paintRegPhotos();
});
