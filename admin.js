/* وصلة — لوحة الإدارة
   فيها: طلبات التسجيل (موافقة/رفض)، الطلبات، المحلات (دليل وشركاء)، المناطق، الأصناف. */

const A = {
  data: null,
  pending: null,
  tab: 'pending',
  shopFilter: 'all',
  shopQuery: '',
  markazFilter: 'all',
};

const TABS = [
  ['pending', 'التسجيل'],
  ['orders', 'الطلبات'],
  ['shops', 'المحلات'],
  ['zones', 'المناطق'],
  ['products', 'الأصناف'],
  ['cats', 'التصنيفات'],
  ['reports', 'البلاغات'],
  ['offers', 'العروض'],
];

const money = egp;

function catOf(id) {
  const c = (A.data.categories || []).find((x) => x.id === id);
  return c || { name: '—', icon: 'store' };
}

/* ألوان تايلز التصنيفات (نفس ألوان العميل) */
function catTone(id) {
  const tones = ['t1', 't2', 't3', 't4', 't5', 't6'];
  let n = 0;
  const str = String(id || '');
  for (let i = 0; i < str.length; i++) n += str.charCodeAt(i);
  return tones[n % tones.length];
}

function adminRootCats() {
  return (A.data.categories || []).filter((c) => !c.parent_id).sort((a, b) => (a.sort || 0) - (b.sort || 0));
}

function adminKids(id) {
  return (A.data.categories || []).filter((c) => c.parent_id === id).sort((a, b) => (a.sort || 0) - (b.sort || 0));
}

function catPath(id) {
  const c = catOf(id);
  if (!c.parent_id) return c.name;
  return catOf(c.parent_id).name + ' › ' + c.name;
}

function shopsInCat(id) {
  const ids = [id].concat(adminKids(id).map((k) => k.id));
  return (A.data.shops || []).filter((s) => ids.indexOf(s.category_id) !== -1).length;
}

function zoneOf(id) {
  return (A.data.zones || []).find((z) => z.id === id) || null;
}

/* ---------------- تحميل ---------------- */

async function load() {
  A.data = await api('/admin/overview');
  A.pending = await api('/admin/pending');
  A.reports = await api('/admin/reports');
  A.offers = await api('/admin/offers');
  render();
}

/* ---------------- الرسم ---------------- */

function render() {
  const s = A.data.stats || {};
  const c = A.data.counts || {};
  setHTML('stats', `
    <div class="stat"><b>${A.pending.total}</b><span>مستني المراجعة</span></div>
    <div class="stat"><b>${c.partners || 0}</b><span>محل شريك (بيوصّل)</span></div>
    <div class="stat"><b>${c.directory || 0}</b><span>محل في الدليل</span></div>
    <div class="stat"><b>${s.orders_today || 0}</b><span>طلبات النهاردة</span></div>
    <div class="stat"><b>${s.app_opens || 0}</b><span>جهاز فتح التطبيق</span></div>
    <div class="stat"><b>${s.apk_downloads || 0}</b><span>تحميل APK</span></div>
  `);
  setHTML('tabs', TABS.map(([id, label]) => {
    const openReports = (A.reports && A.reports.counts && A.reports.counts.open) || 0;
    const pendingOffers = (A.offers && A.offers.counts && A.offers.counts.pending) || 0;
    const badge = id === 'pending' && A.pending.total
      ? `<span class="tab-badge">${A.pending.total}</span>`
      : (id === 'reports' && openReports ? `<span class="tab-badge">${openReports}</span>`
        : (id === 'offers' && pendingOffers ? `<span class="tab-badge">${pendingOffers}</span>` : ''));
    return `<button class="tab ${A.tab === id ? 'on' : ''}" data-tab="${id}">${label}${badge}</button>`;
  }).join(''));
  document.getElementById('tabs').onclick = (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    A.tab = b.dataset.tab;
    render();
  };

  if (A.tab === 'pending') return renderPending();
  if (A.tab === 'orders') return renderOrders();
  if (A.tab === 'shops') return renderShops();
  if (A.tab === 'zones') return renderZones();
  if (A.tab === 'reports') return renderReports();
  if (A.tab === 'offers') return renderOffersAdmin();
  if (A.tab === 'cats') return renderCategories();
  return renderProducts();
}

/* ---------------- طلبات التسجيل ---------------- */

function renderPending() {
  const claims = A.pending.claims || [];
  const shops = A.pending.shops || [];
  const none = !claims.length && !shops.length;
  setHTML('main', `
    <h2 class="sec-title">طلبات محلات موجودة في الدليل (صاحب المحل بيدّعي إنه بتاعه)</h2>
    ${claims.length ? claims.map(claimCard).join('') : '<p class="muted small">مفيش طلبات.</p>'}

    <h2 class="sec-title">محلات جديدة سجلت ومستنية الموافقة</h2>
    ${shops.length ? shops.map(pendingShopCard).join('') : '<p class="muted small">مفيش طلبات.</p>'}

    ${none ? `<div class="empty"><div class="empty-emoji">${icon('check','ic-xl')}</div><p>مفيش حاجة مستنية المراجعة.</p></div>` : ''}
  `);
  document.getElementById('main').onclick = async (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const { act, kind, id } = btn.dataset;
    btn.disabled = true;
    try {
      const path = kind === 'claim' ? `/admin/claims/${id}/${act}` : `/admin/shops/${id}/${act}`;
      await api(path, { method: 'POST', body: '{}' });
      toast(act === 'approve' ? 'اتوافق عليه — بقى شريك وبيوصّل' : 'اترفض');
      await load();
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false;
    }
  };
}

function claimCard(c) {
  const s = c.shop || {};
  const cat = catOf(s.category_id);
  return `
    <article class="pend-card">
      <div class="pend-head">
        <span class="pick-emoji">${catIcon(catOf(s.category_id), 'ic-md')}</span>
        <div>
          <b>${esc(c.shop_name || s.name)}</b>
          <div class="muted small">${esc(cat.name)} · ${esc(s.area || '')}${s.markaz ? ' · ' + esc(s.markaz) : ''}</div>
          <div class="muted small">${esc(s.address || '')}</div>
        </div>
        <span class="badge badge-claim">يدّعي ملكية محل في الدليل</span>
      </div>
      <div class="pend-facts">
        <div><span>صاحب المحل</span><b>${esc(c.owner_name)}</b></div>
        <div><span>موبايله</span><b dir="ltr">${esc(c.owner_phone)}</b></div>
        <div><span>تليفون المحل في الدليل</span><b dir="ltr">${esc(s.phone || '—')}</b></div>
        <div><span>وقت الطلب</span><b>${esc(clockTime(c.submitted_at))}</b></div>
      </div>
      ${c.note ? `<div class="pend-note">«${esc(c.note)}»</div>` : ''}
      <div class="pend-actions">
        <button class="btn btn-primary" data-act="approve" data-kind="claim" data-id="${c.id}">موافقة — يبقى شريك</button>
        <button class="btn btn-ghost" data-act="reject" data-kind="claim" data-id="${c.id}">رفض</button>
      </div>
    </article>`;
}

function pendingShopCard(s) {
  const cat = catOf(s.category_id);
  return `
    <article class="pend-card">
      <div class="pend-head">
        <span class="pick-emoji">${catIcon(s.category_id, 'ic-md')}</span>
        <div>
          <b>${esc(s.name)}</b>
          <div class="muted small">${esc(cat.name)} · ${esc(s.area || '')}${s.markaz ? ' · ' + esc(s.markaz) : ''}</div>
          <div class="muted small">${esc(s.address || '')}</div>
        </div>
        <span class="badge badge-new">محل جديد</span>
      </div>
      <div class="pend-facts">
        <div><span>صاحب المحل</span><b>${esc(s.owner_name || '—')}</b></div>
        <div><span>موبايله</span><b dir="ltr">${esc(s.owner_phone || '—')}</b></div>
        <div><span>تليفون المحل</span><b dir="ltr">${esc(s.phone || '—')}</b></div>
        <div><span>المواعيد</span><b>${esc(s.hours || 'مش مكتوبة')}</b></div>
      </div>
      <div class="pend-actions">
        <button class="btn btn-primary" data-act="approve" data-kind="shop" data-id="${s.id}">موافقة — ينزل للعملاء</button>
        <button class="btn btn-ghost" data-act="reject" data-kind="shop" data-id="${s.id}">رفض</button>
      </div>
    </article>`;
}

/* ---------------- الطلبات ---------------- */

function renderOrders() {
  const orders = A.data.orders || [];
  setHTML('main', `
    <h2 class="sec-title">الطلبات (${orders.length})</h2>
    ${orders.length ? orders.map((o) => `
      <article class="ord-card">
        <div class="ord-head">
          <b>${codeTag(o.code)}</b>
          ${statusPill(o.status)}
        </div>
        <div class="muted small">${esc(o.shop_name)} · ${esc(o.customer_name)} · ${esc(o.customer_phone)}</div>
        <div class="muted small">${o.items.map((i) => esc(i.name) + ' ×' + i.qty).join('، ')}</div>
        <div class="ord-foot"><span>${money(o.total)} كاش</span><span class="muted small">${esc(o.zone_name || '')} · ${esc(clockTime(o.created_at))}</span></div>
      </article>`).join('') : '<p class="muted small">مفيش طلبات لسه.</p>'}
  `);
}

/* ---------------- المحلات ---------------- */

function renderShops() {
  const q = A.shopQuery.trim().toLowerCase();
  const shops = (A.data.shops || []).filter((s) => {
    if (A.shopFilter !== 'all' && s.kind !== A.shopFilter) return false;
    if (A.markazFilter !== 'all' && s.markaz !== A.markazFilter) return false;
    if (!q) return true;
    return (s.name + ' ' + (s.area || '') + ' ' + (s.address || '')).toLowerCase().includes(q);
  });
  const markazes = [...new Set((A.data.shops || []).map((s) => s.markaz).filter(Boolean))];
  setHTML('main', `
    <h2 class="sec-title">المحلات (${shops.length} من ${(A.data.shops || []).length})</h2>
    <div class="admin-filters">
      <select id="fKind">
        <option value="all" ${A.shopFilter === 'all' ? 'selected' : ''}>الكل</option>
        <option value="partner" ${A.shopFilter === 'partner' ? 'selected' : ''}>شركاء (بيوصّلوا)</option>
        <option value="directory" ${A.shopFilter === 'directory' ? 'selected' : ''}>دليل بس</option>
      </select>
      <select id="fMarkaz">
        <option value="all">كل المراكز</option>
        ${markazes.map((m) => `<option value="${esc(m)}" ${A.markazFilter === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}
      </select>
      <input id="fQuery" type="search" placeholder="دوّر باسم المحل" value="${esc(A.shopQuery)}">
    </div>
    <div class="admin-shops">
      ${shops.slice(0, 300).map((s) => {
        const cat = catOf(s.category_id);
        return `<div class="admin-shop-row">
          <div class="asr-main">
            <b>${esc(s.name)}</b>
            ${s.is_demo ? '<span class="badge badge-demo">تجريبي</span>' : ''}
            ${s.status === 'pending' ? '<span class="badge badge-new">مستني موافقة</span>' : ''}
            ${s.status === 'rejected' ? '<span class="badge badge-demo">مرفوض</span>' : ''}
            <div class="muted small">${esc(cat.name)} · ${esc(s.area || '')}${s.markaz ? ' · ' + esc(s.markaz) : ''} · <span dir="ltr">${esc(s.phone || 'مفيش رقم')}</span></div>
          </div>
          <div class="asr-side">
            ${s.kind === 'partner' ? `<span class="badge badge-partner">${icon('scooter')} بيوصّل</span>` : '<span class="badge badge-dir">دليل</span>'}
            <button class="mini-toggle" data-loc="${s.id}" title="تعديل موقع المحل">${icon('pin')} ${s.has_location ? 'الموقع' : 'حدد الموقع'}</button>
            ${s.kind === 'partner' ? `<button class="mini-toggle" data-toggle="${s.id}">${s.is_open ? 'مفتوح' : 'مقفول'}</button>` : ''}
          </div>
        </div>`;
      }).join('')}
    </div>
  `);
  document.getElementById('fKind').onchange = (e) => { A.shopFilter = e.target.value; renderShops(); };
  document.getElementById('fMarkaz').onchange = (e) => { A.markazFilter = e.target.value; renderShops(); };
  document.getElementById('fQuery').oninput = (e) => { A.shopQuery = e.target.value; renderShops(); };
  document.getElementById('main').onclick = async (e) => {
    const loc = e.target.closest('[data-loc]');
    if (loc) {
      const shop = (A.data.shops || []).find((x) => x.id === loc.dataset.loc);
      if (shop) openLocEditor(shop);
      return;
    }
    const b = e.target.closest('[data-toggle]');
    if (!b) return;
    try {
      await api('/admin/shops/' + b.dataset.toggle + '/toggle', { method: 'POST', body: '{}' });
      await load();
    } catch (err) { toast(err.message, true); }
  };
}

/* ---------------- المناطق ---------------- */

function renderZones() {
  const zones = A.data.zones || [];
  const groups = new Map();
  zones.forEach((z) => {
    if (!groups.has(z.markaz)) groups.set(z.markaz, []);
    groups.get(z.markaz).push(z);
  });
  setHTML('main', `
    <h2 class="sec-title">مناطق التوصيل (${zones.length} منطقة في ${groups.size} مركز)</h2>
    <p class="muted small">كل منطقة ليها سعر توصيل ووقت متوقع. عدّل السعر هنا وبيتطبق على طول.</p>
    ${[...groups.entries()].map(([markaz, zs]) => `
      <h3 class="zone-group">${esc(markaz)} <span class="muted small">(${zs.length})</span></h3>
      <table class="mini-table">
        <thead><tr><th>المنطقة</th><th>التوصيل (ج.م)</th><th>الوقت (دقيقة)</th></tr></thead>
        <tbody>
          ${zs.map((z) => `<tr>
            <td>${esc(z.area || z.name)}</td>
            <td><input class="price-input" data-fee="${z.id}" value="${z.fee}" inputmode="decimal"></td>
            <td><input class="price-input" data-eta="${z.id}" value="${z.eta_minutes}" inputmode="numeric"></td>
          </tr>`).join('')}
        </tbody>
      </table>`).join('')}
  `);
  document.getElementById('main').onchange = async (e) => {
    const fee = e.target.dataset.fee;
    const eta = e.target.dataset.eta;
    if (!fee && !eta) return;
    const id = fee || eta;
    const body = {};
    if (fee) body.fee = Number(e.target.value);
    if (eta) body.eta_minutes = Number(e.target.value);
    try {
      await api('/admin/zones/' + id, { method: 'PATCH', body: JSON.stringify(body) });
      toast('اتحفظ');
      A.data = await api('/admin/overview');
    } catch (err) { toast(err.message, true); }
  };
}

/* ---------------- الأصناف ---------------- */

function renderProducts() {
  const all = A.data.products || [];
  const q = (A.pQuery || '').trim().toLowerCase();
  const products = all.filter((p) => {
    if (A.pShop && A.pShop !== 'all' && p.shop_id !== A.pShop) return false;
    if (!q) return true;
    return (p.name + ' ' + (p.shop_name || '')).toLowerCase().includes(q);
  });
  const partners = (A.data.shops || []).filter((s) => s.kind === 'partner');

  setHTML('main', `
    <h2 class="sec-title">الأصناف (${products.length} من ${all.length})</h2>
    <p class="muted small">من هنا تضيف صنف جديد لأي محل شريك، أو تعدّل الاسم والسعر وتوقّف الصنف مؤقتًا.</p>
    <div class="admin-filters">
      <select id="pShop">
        <option value="all">كل المحلات</option>
        ${partners.map((s) => `<option value="${esc(s.id)}" ${A.pShop === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
      </select>
      <input id="pQuery" type="search" placeholder="دوّر باسم الصنف" value="${esc(A.pQuery || '')}">
    </div>
    <button class="btn btn-primary btn-block" id="btnAddProduct" type="button">${icon('plus')} إضافة صنف جديد</button>
    <div class="prod-admin-list">
      ${products.length ? products.map((p) => `
        <article class="prod-admin-row">
          <div class="prod-admin-main">
            <b>${esc(p.name)} ${p.placeholder ? '<span class="badge badge-demo">مبدئي</span>' : ''}</b>
            <span class="muted small">${esc(p.shop_name)}${p.description ? ' · ' + esc(p.description) : ''}</span>
            <span class="badge ${p.available === false ? 'badge-demo' : 'badge-open'}">${p.available === false ? 'متوقف' : 'متاح'}</span>
          </div>
          <div class="prod-admin-side">
            <input class="price-input" data-price="${p.id}" value="${p.price}" inputmode="decimal" aria-label="السعر">
            <button class="mini-toggle" data-pedit="${p.id}" type="button">${icon('edit')} تعديل</button>
            <button class="mini-toggle" data-pdel="${p.id}" type="button">${icon('trash')} حذف</button>
          </div>
        </article>`).join('') : '<p class="muted small">مفيش أصناف مطابقة.</p>'}
    </div>
  `);

  document.getElementById('pShop').onchange = (e) => { A.pShop = e.target.value; renderProducts(); };
  document.getElementById('pQuery').oninput = (e) => { A.pQuery = e.target.value; renderProducts(); };
  document.getElementById('btnAddProduct').onclick = () => openProductEditor(null);
  document.getElementById('main').onchange = async (e) => {
    const id = e.target.dataset.price;
    if (!id) return;
    try {
      await api('/admin/products/' + id, { method: 'PATCH', body: JSON.stringify({ price: Number(e.target.value) }) });
      toast('السعر اتعدّل');
      A.data = await api('/admin/overview');
    } catch (err) { toast(err.message, true); }
  };
  document.getElementById('main').onclick = async (e) => {
    const ed = e.target.closest('[data-pedit]');
    const del = e.target.closest('[data-pdel]');
    if (ed) {
      const p = (A.data.products || []).find((x) => x.id === ed.dataset.pedit);
      if (p) openProductEditor(p);
      return;
    }
    if (del) {
      const p = (A.data.products || []).find((x) => x.id === del.dataset.pdel);
      if (!p) return;
      if (!confirm('تحذف «' + p.name + '» من منيو ' + p.shop_name + '؟')) return;
      try {
        await api('/admin/products/' + p.id, { method: 'DELETE' });
        toast('الصنف اتحذف');
        await load();
      } catch (err) { toast(err.message, true); }
    }
  };
}

/* نافذة إضافة/تعديل صنف */
function openProductEditor(product) {
  const partners = (A.data.shops || []).filter((s) => s.kind === 'partner');
  const isEdit = !!product;
  let ov = document.getElementById('formModal');
  if (ov) ov.remove();
  ov = document.createElement('div');
  ov.id = 'formModal';
  ov.className = 'admin-modal show';
  ov.innerHTML = `
    <div class="admin-modal-card">
      <div class="admin-modal-head">
        <b>${isEdit ? 'تعديل صنف' : 'إضافة صنف جديد'}</b>
        <button class="sess-btn" id="pmClose" type="button">إلغاء</button>
      </div>
      <div class="err" id="pmErr"></div>
      <label class="field"><span>المحل</span>
        <select id="pmShop">
          ${partners.map((s) => `<option value="${esc(s.id)}" ${(product && product.shop_id === s.id) ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        </select>
      </label>
      <label class="field"><span>اسم الصنف</span><input id="pmName" value="${esc(product ? product.name : '')}" placeholder="مثال: طبق كشري وسط"></label>
      <label class="field"><span>وصف قصير (اختياري)</span><input id="pmDesc" value="${esc(product && product.description ? product.description : '')}" placeholder="مثال: يكفي شخص واحد"></label>
      <label class="field"><span>السعر (ج.م)</span><input id="pmPrice" inputmode="decimal" value="${product ? product.price : ''}" placeholder="45"></label>
      <label class="field"><span>الحالة</span>
        <select id="pmAvail">
          <option value="1" ${!product || product.available !== false ? 'selected' : ''}>متاح للطلب</option>
          <option value="0" ${product && product.available === false ? 'selected' : ''}>متوقف مؤقتًا</option>
        </select>
      </label>
      <button class="btn btn-primary btn-block" id="pmSave" type="button">${icon('check')} ${isEdit ? 'احفظ التعديل' : 'ضيف الصنف'}</button>
    </div>`;
  document.body.appendChild(ov);
  const err = ov.querySelector('#pmErr');
  const show = (m) => { err.textContent = m; err.classList.add('show'); };
  ov.querySelector('#pmClose').onclick = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#pmSave').onclick = async () => {
    const body = {
      shop_id: ov.querySelector('#pmShop').value,
      name: ov.querySelector('#pmName').value.trim(),
      description: ov.querySelector('#pmDesc').value.trim(),
      price: Number(ov.querySelector('#pmPrice').value),
      available: ov.querySelector('#pmAvail').value === '1',
    };
    if (body.name.length < 2) return show('اكتب اسم الصنف');
    if (!Number.isFinite(body.price) || body.price <= 0) return show('اكتب سعر صح');
    const btn = ov.querySelector('#pmSave');
    btn.disabled = true;
    try {
      if (isEdit) await api('/admin/products/' + product.id, { method: 'PATCH', body: JSON.stringify(body) });
      else await api('/admin/products', { method: 'POST', body: JSON.stringify(body) });
      ov.remove();
      toast(isEdit ? 'الصنف اتعدّل' : 'الصنف اتضاف للمنيو');
      await load();
    } catch (e2) {
      btn.disabled = false;
      show(e2.message);
    }
  };
}

/* ---------------- التصنيفات: أيقونات + تصنيف جوه تصنيف ---------------- */

function renderCategories() {
  const roots = adminRootCats();
  const total = (A.data.categories || []).length;
  const row = (c, isChild) => `
    <article class="cat-admin-row${isChild ? ' child' : ''}">
      <span class="cat-admin-icon ${catTone(c.id)}">${catIcon(c, 'ic-md')}</span>
      <div class="cat-admin-main">
        <b>${esc(c.name)}</b>
        <span class="muted small">${isChild ? 'جوه ' + esc(catOf(c.parent_id).name) : 'تصنيف رئيسي'} · ${shopsInCat(c.id)} محل${isChild ? '' : ' · ' + adminKids(c.id).length + ' تصنيف فرعي'}</span>
      </div>
      <div class="cat-admin-actions">
        <button class="mini-toggle" data-cicon="${c.id}" type="button">${icon('star')} الأيقونة</button>
        <button class="mini-toggle" data-cedit="${c.id}" type="button">${icon('edit')} تعديل</button>
        ${isChild ? '' : `<button class="mini-toggle" data-cadd="${c.id}" type="button">${icon('plus')} تصنيف جواه</button>`}
        <button class="mini-toggle" data-cdel="${c.id}" type="button">${icon('trash')}</button>
      </div>
    </article>`;

  setHTML('main', `
    <h2 class="sec-title">التصنيفات (${total})</h2>
    <p class="muted small">تقدر تغيّر أيقونة أي تصنيف، وتضيف تصنيف جوه تصنيف (مستويين). الأيقونة بتظهر للعميل في الرئيسية وفي شاشة التصنيف.</p>
    <button class="btn btn-primary btn-block" id="btnAddCat" type="button">${icon('plus')} إضافة تصنيف رئيسي</button>
    <div class="cat-admin-list">
      ${roots.map((c) => row(c, false) + adminKids(c.id).map((k) => row(k, true)).join('')).join('')}
    </div>
  `);

  document.getElementById('btnAddCat').onclick = () => openCategoryEditor(null, null, false);
  document.getElementById('main').onclick = async (e) => {
    const iconBtn = e.target.closest('[data-cicon]');
    const editBtn = e.target.closest('[data-cedit]');
    const addBtn = e.target.closest('[data-cadd]');
    const delBtn = e.target.closest('[data-cdel]');
    if (iconBtn) { openCategoryEditor(catOf(iconBtn.dataset.cicon), null, true); return; }
    if (editBtn) { const c = catOf(editBtn.dataset.cedit); openCategoryEditor(c, null, false); return; }
    if (addBtn) { openCategoryEditor(null, addBtn.dataset.cadd, false); return; }
    if (delBtn) {
      const c = catOf(delBtn.dataset.cdel);
      if (!confirm('تحذف تصنيف «' + c.name + '»؟')) return;
      try {
        await api('/admin/categories/' + c.id, { method: 'DELETE' });
        toast('التصنيف اتحذف');
        await load();
      } catch (err) { toast(err.message, true); }
    }
  };
}

/* نافذة إضافة/تعديل تصنيف — فيها اختيار الأيقونة */
function openCategoryEditor(cat, parentId, iconOnly) {
  const isEdit = !!cat;
  const roots = adminRootCats().filter((c) => !isEdit || c.id !== cat.id);
  const currentIcon = (cat && cat.icon) || 'store';
  let picked = currentIcon;
  let ov = document.getElementById('formModal');
  if (ov) ov.remove();
  ov = document.createElement('div');
  ov.id = 'formModal';
  ov.className = 'admin-modal show';
  ov.innerHTML = `
    <div class="admin-modal-card">
      <div class="admin-modal-head">
        <b>${iconOnly ? 'أيقونة «' + esc(cat.name) + '»' : (isEdit ? 'تعديل تصنيف' : 'إضافة تصنيف')}</b>
        <button class="sess-btn" id="cmClose" type="button">إلغاء</button>
      </div>
      <div class="err" id="cmErr"></div>
      ${iconOnly ? '' : `
      <label class="field"><span>اسم التصنيف</span><input id="cmName" value="${esc(cat ? cat.name : '')}" placeholder="مثال: مشويات"></label>
      <label class="field"><span>مكانه</span>
        <select id="cmParent">
          <option value="">تصنيف رئيسي</option>
          ${roots.map((c) => `<option value="${esc(c.id)}" ${(cat && cat.parent_id === c.id) || parentId === c.id ? 'selected' : ''}>جوه ${esc(c.name)}</option>`).join('')}
        </select>
      </label>`}
      <div class="field"><span>الأيقونة</span>
        <div class="icon-picker" id="cmIcons">
          ${(window.ICON_NAMES || ['store']).map((n) => `<button class="icon-pick${n === currentIcon ? ' on' : ''}" type="button" data-iconname="${n}" title="${n}">${icon(n)}</button>`).join('')}
        </div>
      </div>
      <button class="btn btn-primary btn-block" id="cmSave" type="button">${icon('check')} احفظ</button>
    </div>`;
  document.body.appendChild(ov);
  const err = ov.querySelector('#cmErr');
  const show = (m) => { err.textContent = m; err.classList.add('show'); };
  ov.querySelector('#cmClose').onclick = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  ov.querySelector('#cmIcons').onclick = (e) => {
    const b = e.target.closest('[data-iconname]');
    if (!b) return;
    picked = b.dataset.iconname;
    ov.querySelectorAll('.icon-pick').forEach((el) => el.classList.toggle('on', el === b));
  };
  ov.querySelector('#cmSave').onclick = async () => {
    const btn = ov.querySelector('#cmSave');
    btn.disabled = true;
    try {
      if (iconOnly) {
        await api('/admin/categories/' + cat.id, { method: 'PATCH', body: JSON.stringify({ icon: picked }) });
      } else if (isEdit) {
        const name = ov.querySelector('#cmName').value.trim();
        if (name.length < 2) { btn.disabled = false; return show('اكتب اسم التصنيف'); }
        await api('/admin/categories/' + cat.id, {
          method: 'PATCH',
          body: JSON.stringify({ name, icon: picked, parent_id: ov.querySelector('#cmParent').value || '' }),
        });
      } else {
        const name = ov.querySelector('#cmName').value.trim();
        if (name.length < 2) { btn.disabled = false; return show('اكتب اسم التصنيف'); }
        await api('/admin/categories', {
          method: 'POST',
          body: JSON.stringify({ name, icon: picked, parent_id: ov.querySelector('#cmParent').value || '' }),
        });
      }
      ov.remove();
      toast('التصنيفات اتحدثت');
      await load();
    } catch (e2) {
      btn.disabled = false;
      show(e2.message);
    }
  };
}

load().catch((err) => {
  setHTML('main', `<div class="empty"><p>مش قادر أجيب البيانات: ${esc(err.message)}</p></div>`);
});


/* ---------------- البلاغات ---------------- */

function renderReports() {
  const data = A.reports || { reports: [], counts: { all: 0, open: 0 } };
  const list = data.reports;
  const rows = list.map((r) => `
    <article class="req-card ${r.status === 'handled' ? 'done' : ''}">
      <div class="req-head">
        <b>${esc(r.shop_name)}</b>
        <span class="badge ${r.status === 'handled' ? 'badge-open' : 'badge-demo'}">${r.status === 'handled' ? 'اتظبط' : 'جديد'}</span>
      </div>
      <div class="req-meta">
        <span class="pill">${icon('alert')} ${esc(r.reason_label)}</span>
        ${r.order_code ? `<span class="pill">${icon('receipt')} ${esc(r.order_code)}</span>` : ''}
        <span class="pill">${icon('clock')} ${esc(relTime(r.created_at))}</span>
      </div>
      ${r.note ? `<div class="req-note">${esc(r.note)}</div>` : ''}
      <div class="muted small">من: ${esc(r.reporter_name || 'مش معروف')}${r.reporter_phone ? ' · ' + esc(r.reporter_phone) : ''}</div>
      <div class="muted small">المحل: ${esc(r.shop_phone || 'رقم مش منشور')}${r.shop_area ? ' · ' + esc(r.shop_area) : ''}</div>
      ${r.status === 'handled'
        ? `<div class="muted small">اتظبط ${esc(relTime(r.handled_at))}</div>`
        : `<button class="btn btn-primary btn-sm" data-handle="${r.id}">${icon('check')} اتظبط</button>`}
    </article>`).join('');

  setHTML('main', `
    <div class="list-head">
      <span><b>${data.counts.all}</b> بلاغ</span>
      <span class="list-head-hint">${data.counts.open} لسه مفتوح</span>
    </div>
    ${list.length ? rows : `<div class="empty"><div class="empty-emoji">${icon('check', 'ic-xl')}</div><p>مفيش بلاغات.</p></div>`}
  `);
  const panel = document.getElementById('main');
  if (panel) panel.onclick = async (e) => {
    const b = e.target.closest('[data-handle]');
    if (!b) return;
    b.disabled = true;
    try {
      await api('/admin/reports/' + encodeURIComponent(b.dataset.handle) + '/handle', { method: 'POST', body: JSON.stringify({}) });
      toast('البلاغ اتعلّم كمتظبط');
      await load();
    } catch (err) {
      toast(err.message, true);
      b.disabled = false;
    }
  };
}


/* ---------------- العروض في الإدارة ---------------- */

function renderOffersAdmin() {
  const data = A.offers || { offers: [], counts: { all: 0, pending: 0, approved: 0 } };
  const rows = (data.offers || []).map((o) => {
    const st = o.status === 'approved' ? 'badge-open' : o.status === 'rejected' ? 'badge-dir' : 'badge-demo';
    const label = o.status === 'approved' ? 'معتمد' : o.status === 'rejected' ? 'مرفوض' : 'مستني موافقة';
    return `<article class="req-card">
      <div class="req-head">
        <b>${esc(o.title)}</b>
        <span class="badge ${st}">${label}</span>
      </div>
      <div class="req-meta">
        <span class="pill">${icon('star')} ${esc(o.label)}</span>
        <span class="pill">${icon('store')} ${esc(o.shop_name)}</span>
        <span class="pill">${icon('clock')} لحد ${esc(o.expires_at)}</span>
      </div>
      ${o.status === 'pending'
        ? `<button class="btn btn-primary btn-sm" data-offer-ok="${o.id}">${icon('check')} وافق</button>
           <button class="btn btn-ghost btn-sm" data-offer-no="${o.id}">${icon('x')} ارفض</button>`
        : ''}
    </article>`;
  }).join('');

  setHTML('main', `
    <div class="list-head">
      <span><b>${data.counts.all}</b> عرض</span>
      <span class="list-head-hint">${data.counts.pending} مستني موافقة · ${data.counts.approved} معتمد</span>
    </div>
    ${rows || `<div class="empty"><div class="empty-emoji">${icon('star', 'ic-xl')}</div><p>مفيش عروض لسه.</p></div>`}
  `);
  const main = document.getElementById('main');
  if (main) main.onclick = async (e) => {
    const ok = e.target.closest('[data-offer-ok]');
    const no = e.target.closest('[data-offer-no]');
    const id = ok ? ok.dataset.offerOk : no ? no.dataset.offerNo : null;
    if (!id) return;
    try {
      await api('/admin/offers/' + id + '/' + (ok ? 'approve' : 'reject'), { method: 'POST', body: '{}' });
      toast(ok ? 'العرض اتوافق عليه وبيظهر للعملاء' : 'العرض اترفض');
      await load();
    } catch (err) { toast(err.message, true); }
  };
}

/* ---------------- تعديل موقع المحل ---------------- */

function openLocEditor(shop) {
  let ov = document.getElementById('locOverlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'locOverlay';
    document.body.appendChild(ov);
  }
  ov.className = 'overlay show';
  ov.innerHTML = `<div class="sheet show" style="position:fixed;bottom:0;left:0;right:0;max-height:88vh;overflow:auto;z-index:60">
      <div class="sheet-head"><b>${icon('pin')} موقع ${esc(shop.name)}</b><button class="sheet-close" id="locClose">${icon('x')}</button></div>
      <div class="sheet-body">
        <p class="muted small">اسحب الدبوس أو دوس على المكان اللي المحل فيه بالظبط. ده اللي المندوب والعميل هيوصلوا بيه.</p>
        <div class="map-box map-pin" id="locMap"></div>
        <div class="pin-line">
          <span class="muted small" id="locLabel"></span>
          <button class="btn btn-ghost btn-sm" id="locGeo">${icon('pin')} موقعي الحالي</button>
        </div>
        <button class="btn btn-primary" id="locSave" style="margin-top:10px">${icon('check')} احفظ الموقع</button>
      </div>
    </div>`;
  const close = () => { ov.className = 'overlay'; ov.innerHTML = ''; };
  document.getElementById('locClose').onclick = close;
  const center = shop.lat != null && shop.lng != null ? [shop.lat, shop.lng] : [31.41667, 31.82139];
  const map = L.map('locMap', { zoomControl: false }).setView(center, shop.has_location ? 16 : 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(map);
  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  const marker = L.marker(center, {
    draggable: true,
    icon: L.divIcon({
      className: 'map-pin-icon',
      html: '<span class="pin pin-drop">' + icon('pin', 'ic-lg') + '</span>',
      iconSize: [34, 40], iconAnchor: [17, 40],
    }),
  }).addTo(map);
  const label = (ll) => {
    const el = document.getElementById('locLabel');
    if (el) el.textContent = ll.lat.toFixed(5) + ' , ' + ll.lng.toFixed(5);
  };
  marker.on('dragend', () => label(marker.getLatLng()));
  map.on('click', (e) => { marker.setLatLng(e.latlng); label(e.latlng); });
  label(marker.getLatLng());
  document.getElementById('locGeo').onclick = () => {
    if (!navigator.geolocation) { toast('جهازك مش بيدعم تحديد الموقع', true); return; }
    navigator.geolocation.getCurrentPosition((pos) => {
      const ll = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      marker.setLatLng(ll); map.setView(ll, 16); label(ll);
    }, () => toast('مقدرناش نجيب موقعك', true), { timeout: 8000 });
  };
  document.getElementById('locSave').onclick = async () => {
    const ll = marker.getLatLng();
    try {
      await api('/shops/' + shop.id + '/location', {
        method: 'POST',
        body: JSON.stringify({ lat: ll.lat, lng: ll.lng, by: 'الإدارة' }),
      });
      close();
      toast('موقع المحل اتحدث');
      await load();
    } catch (err) { toast(err.message, true); }
  };
  setTimeout(() => map.invalidateSize(), 150);
}

/* ------------------------------------------------------------------ */
/*  جلسة الإدارة: خروج + تغيير كلمة السر                                */
/* ------------------------------------------------------------------ */
(function adminSession() {
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function buildModal() {
    const wrap = document.createElement('div');
    wrap.className = 'admin-modal';
    wrap.id = 'adminModal';
    wrap.innerHTML = `
      <div class="admin-modal-card">
        <div class="admin-modal-head">
          <b>تغيير كلمة سر الإدارة</b>
          <button class="sess-btn" id="mmClose" type="button">إلغاء</button>
        </div>
        <div class="err" id="mmErr"></div>
        <label class="field"><span>كلمة السر الحالية</span><input id="mmCur" type="password" autocomplete="current-password"></label>
        <label class="field"><span>كلمة السر الجديدة (٦ حروف أو أرقام على الأقل)</span><input id="mmNew" type="password" autocomplete="new-password"></label>
        <label class="field"><span>تأكيد كلمة السر الجديدة</span><input id="mmNew2" type="password" autocomplete="new-password"></label>
        <button class="btn btn-primary" id="mmSave" type="button" style="margin-top:6px">احفظ</button>
        <p class="muted small" style="margin-top:10px">بعد الحفظ هتخرج وتدخل تاني بكلمة السر الجديدة.</p>
      </div>`;
    document.body.appendChild(wrap);
    return wrap;
  }

  ready(() => {
    const row = document.querySelector('.topbar-row');
    if (!row) return;
    const box = document.createElement('div');
    box.className = 'sess-box';
    box.innerHTML = '<button class="sess-btn" id="btnPass" type="button">كلمة السر</button>' +
                    '<button class="sess-btn" id="btnOut" type="button">خروج</button>';
    row.appendChild(box);

    document.getElementById('btnOut').onclick = async () => {
      try { await fetch('/api/admin/logout', { method: 'POST' }); } catch (e) {}
      location.replace('/admin');
    };

    document.getElementById('btnPass').onclick = () => {
      const modal = document.getElementById('adminModal') || buildModal();
      modal.classList.add('show');
      const err = modal.querySelector('#mmErr');
      err.classList.remove('show');
      modal.querySelector('#mmCur').value = '';
      modal.querySelector('#mmNew').value = '';
      modal.querySelector('#mmNew2').value = '';
      modal.querySelector('#mmCur').focus();
      modal.querySelector('#mmClose').onclick = () => modal.classList.remove('show');
      modal.querySelector('#mmSave').onclick = async () => {
        const cur = modal.querySelector('#mmCur').value;
        const n1 = modal.querySelector('#mmNew').value;
        const n2 = modal.querySelector('#mmNew2').value;
        const show = (msg) => { err.textContent = msg; err.classList.add('show'); };
        if (n1.length < 6) return show('كلمة السر الجديدة لازم ٦ حروف أو أرقام على الأقل');
        if (n1 !== n2) return show('كلمة السر الجديدة مش متطابقة');
        try {
          const res = await fetch('/api/admin/password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ current: cur, next: n1 }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || 'مش عارف أغيّرها');
          modal.querySelector('.admin-modal-card').innerHTML =
            '<b>اتغيرت ✅</b><p class="muted small">هتدخل تاني بكلمة السر الجديدة بعد لحظة…</p>';
          setTimeout(() => location.replace('/admin'), 1400);
        } catch (ex) { show(ex.message); }
      };
    };
  });
})();
