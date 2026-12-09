/* وصلة — شاشة المندوب */

const CR = { name: '', tab: 'available', available: [], mine: [], timer: null };

const CR_TABS = [
  { id: 'available', label: 'طلبات متاحة' },
  { id: 'mine', label: 'معايا' },
];

async function init() {
  CR.name = localStorage.getItem('wasla_courier') || '';
  const input = document.getElementById('courierName');
  input.value = CR.name;
  input.addEventListener('input', () => {
    CR.name = input.value.trim();
    localStorage.setItem('wasla_courier', CR.name);
    renderTabs();
  });
  renderTabs();
  await load();
  CR.timer = setInterval(load, 4000);
}

function renderTabs() {
  const counts = { available: CR.available.length, mine: CR.mine.filter((o) => o.status !== 'delivered').length };
  setHTML('tabs', CR_TABS.map((t) => `<button class="${CR.tab === t.id ? 'active' : ''}" onclick="pickTab('${t.id}')">${t.label}${counts[t.id] ? ` <span class="n">(${counts[t.id]})</span>` : ''}</button>`).join(''));
}

function pickTab(id) { CR.tab = id; renderTabs(); renderList(); }

async function load() {
  try {
    const q = CR.name ? `?courier=${encodeURIComponent(CR.name)}` : '';
    const data = await api('/courier/orders' + q);
    CR.available = data.available;
    CR.mine = data.mine;
    renderTabs();
    renderList();
  } catch (e) { /* ignore */ }
}

function renderList() {
  if (!CR.name) {
    setHTML('list', `<div class="empty card" style="margin-top:12px"><span class="big">${icon('edit','ic-xl')}</span>اكتب اسمك فوق الأول عشان تقدر تاخد طلبات.</div>`);
    return;
  }
  if (CR.tab === 'available') {
    if (!CR.available.length) {
      setHTML('list', `<div class="empty card" style="margin-top:12px"><span class="big">${icon('hourglass','ic-xl')}</span>مفيش طلبات جاهزة للتوصيل دلوقتي.<br>استنى شوية، الصفحة بتتحدّث لوحدها.</div>`);
      return;
    }
    setHTML('list', CR.available.map(availableCard).join(''));
    return;
  }
  const active = CR.mine.filter((o) => o.status !== 'delivered');
  const done = CR.mine.filter((o) => o.status === 'delivered');
  const cash = active.filter((o) => o.status === 'picked_up').reduce((s, o) => s + o.total, 0);
  const head = `<div class="card" style="padding:12px;margin:12px 0;display:flex;align-items:center;gap:10px">
      <span class="cash-ico">${icon('cash','ic-lg')}</span>
      <div style="flex:1">
        <div style="font-size:12px;color:var(--ink-2)">كاش معاك دلوقتي</div>
        <div style="font-weight:800;font-size:16px">${egp(cash)}</div>
      </div>
      <span class="pill">${active.length} طلب شغال</span>
    </div>`;
  const body = active.length || done.length
    ? active.map(mineCard).join('') + (done.length ? `<div class="section-title" style="margin:16px 0 8px">خلصت</div>` + done.map(mineCard).join('') : '')
    : `<div class="empty card"><span class="big">${icon('scooter','ic-xl')}</span>لسه ماخدتش طلبات. اختار من «طلبات متاحة».</div>`;
  setHTML('list', head + body);
}

function availableCard(o) {
  const ml = mapLink(o);
  return `<div class="card order-card">
    <div class="order-head">
      <span class="order-code">${codeTag(o.code)}</span>
      <span class="pill">${esc(o.shop_name)}</span>
      <span class="order-time">${relTime(o.created_at)}</span>
    </div>
    <div class="customer-box">
      <b>${esc(o.shop_name)}</b> — ${esc(o.zone_name || '')}<br>
      <span style="color:var(--ink-3)">يوصل لـ</span> ${esc(o.address)}
      ${ml ? `<br><a href="${ml}" target="_blank" style="color:var(--brand);font-size:12px">${icon('pin')} موقع العميل</a>` : ''}
      <br><b>${esc(o.customer_name)}</b> · ${esc(o.customer_phone)}
    </div>
    <div class="order-foot" style="margin-top:8px">
      <span class="pill" style="background:var(--brand-soft);color:var(--brand-2)">${icon('cash')} هتاخد ${egp(o.total)} كاش</span>
      <span class="pill">${o.items_count} صنف</span>
    </div>
    <div class="order-actions"><button class="btn btn-primary btn-sm" onclick="claim('${o.id}')">خد الطلب</button></div>
  </div>`;
}

function mineCard(o) {
  const ml = mapLink(o);
  let action = '';
  if (o.status === 'ready') action = `<button class="btn btn-primary btn-sm" onclick="setStatus('${o.id}','picked_up')">استلمت من المحل</button>`;
  else if (o.status === 'picked_up') action = `<button class="btn btn-primary btn-sm" onclick="setStatus('${o.id}','delivered')">تم التسليم</button>`;
  else if (o.status === 'delivered') action = `<span class="pill" style="background:var(--ok-soft);color:var(--ok)">${icon('check')} اتسلّم</span>`;
  return `<div class="card order-card">
    <div class="order-head">
      <span class="order-code">${esc(o.code)}</span>
      ${statusPill(o.status)}
      <span class="order-time">${relTime(o.created_at)}</span>
    </div>
    <div class="customer-box">
      <b>${esc(o.shop_name)}</b> → ${esc(o.address)}<br>
      <b>${esc(o.customer_name)}</b> · <a href="tel:${esc(o.customer_phone)}" style="color:var(--brand)">${esc(o.customer_phone)}</a>
      ${ml ? `<br><a href="${ml}" target="_blank" style="color:var(--brand);font-size:12px">${icon('pin')} موقع العميل</a>` : ''}
      ${o.notes ? `<div style="margin-top:4px">${icon('note')} ${esc(o.notes)}</div>` : ''}
    </div>
    <div class="order-foot" style="margin-top:8px">
      <span class="pill" style="background:var(--brand-soft);color:var(--brand-2)">${icon('cash')} ${egp(o.total)} كاش</span>
    </div>
    <div class="order-actions">${action}</div>
  </div>`;
}

async function claim(id) {
  try {
    await api(`/orders/${id}/claim`, { method: 'POST', body: JSON.stringify({ courier_name: CR.name }) });
    toast('الطلب بقى معاك');
    CR.tab = 'mine';
    await load();
  } catch (e) { toast(e.message, true); }
}

async function setStatus(id, status) {
  try {
    await api(`/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status, by: CR.name }) });
    toast(status === 'delivered' ? 'تم التسليم، تسلم إيدك' : 'اتسجل');
    await load();
  } catch (e) { toast(e.message, true); }
}

init();
