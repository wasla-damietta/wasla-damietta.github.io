/* وصلة — أدوات مشتركة */

const STATUS = {
  pending:    { label: 'بانتظار قبول المحل', cls: 'st-pending',    icon: 'hourglass' },
  accepted:   { label: 'المحل قبل الطلب',    cls: 'st-accepted',   icon: 'check' },
  preparing:  { label: 'بيتحضّر في المحل',   cls: 'st-preparing',  icon: 'chef' },
  ready:      { label: 'جاهز للتوصيل',        cls: 'st-ready',      icon: 'bag' },
  picked_up:  { label: 'مع المندوب في السكة', cls: 'st-picked_up',  icon: 'scooter' },
  delivered:  { label: 'اتسلّم',              cls: 'st-delivered',  icon: 'party' },
  rejected:   { label: 'اترفض',               cls: 'st-rejected',   icon: 'x' },
};

const FLOW = ['pending', 'accepted', 'preparing', 'ready', 'picked_up', 'delivered'];

async function api(path, options) {
  const opts = Object.assign({ headers: { 'Content-Type': 'application/json' } }, options || {});
  const res = await fetch('/api' + path, opts);
  let data = {};
  try { data = await res.json(); } catch (e) { /* ignore */ }
  if (res.status === 401 && /^\/admin/.test(location.pathname)) {
    location.replace('/admin');
  }
  if (!res.ok) throw new Error(data.error || 'حصلت مشكلة، جرّب تاني');
  return data;
}


/* نسخة العرض العامة: شريط فوق بيوضّح إن التطبيق للقراءة بس */
(async function waslaDemoBanner() {
  try {
    const r = await fetch('/api/auth/config');
    if (!r.ok) return;
    const d = await r.json();
    if (!d.read_only) return;
    const st = document.createElement('style');
    st.textContent = 'html.wasla-demo body{padding-top:38px}html.wasla-demo .topbar{top:38px}';
    document.head.appendChild(st);
    document.documentElement.classList.add('wasla-demo');
    const el = document.createElement('div');
    el.textContent = 'نسخة عرض للقراءة بس — مفيش تسجيل دخول ولا طلبات';
    el.setAttribute('dir', 'rtl');
    el.style.cssText = 'position:fixed;top:0;left:0;right:0;height:38px;z-index:9999;background:#FF7A4D;color:#fff;'
      + 'font:700 12.5px/38px Cairo,system-ui,sans-serif;text-align:center;box-shadow:0 2px 10px rgba(14,16,48,.18)';
    document.body.appendChild(el);
    // أي زرار بيفتح تسجيل أو دخول بيتقفل في نسخة العرض
    document.addEventListener('click', (ev) => {
      const a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
      if (!a) return;
      if (/^\/(register|auth|complete)(\.html)?($|[?#])/.test(a.getAttribute('href') || '')) {
        ev.preventDefault();
        if (typeof toast === 'function') toast('النسخة دي للعرض بس — التسجيل والدخول مقفولين', true);
      }
    }, true);
  } catch (e) { /* مفيش نت أو السيرفر واقف */ }
})();

function num(n) {
  const v = Number(n) || 0;
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

function egp(n) { return num(n) + ' ج.م'; }

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function clockTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
  } catch (e) { return ''; }
}

function relTime(iso) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'دلوقتي';
  if (m < 60) return `من ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `من ${h} ساعة`;
  return `من ${Math.floor(h / 24)} يوم`;
}

function statusPill(status) {
  const s = STATUS[status] || { label: status, cls: '', icon: '' };
  return `<span class="status-pill ${s.cls}">${s.icon ? icon(s.icon) : ''} ${esc(s.label)}</span>`;
}

let toastTimer = null;
function toast(msg, isError) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = 'toast show' + (isError ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = 'toast'; }, 2600);
}

function mapLink(order) {
  if (!order || order.lat == null || order.lng == null) return '';
  const lat = Number(order.lat), lng = Number(order.lng);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
}

function codeTag(code) {
  return `<span dir="ltr" style="unicode-bidi:isolate">${esc(code)}</span>`;
}

function setHTML(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
  return el;
}
