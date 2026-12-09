/* وصلة — الدخول والتسجيل: جوجل / فيسبوك / آبل / إيميل / موبايل
   الوضع التجريبي: طول ما مفاتيح المزوّدين فاضية في config/auth.json،
   أي مزوّد بيدخلك بحساب تجريبي بدل ما يفتح شاشة المزوّد الحقيقية. */

const AU = { cfg: null, step: 'choose', name: '', phone: '', code: '', error: '' };

function currentAccount() {
  try { return JSON.parse(localStorage.getItem('wasla_customer') || '{}'); } catch (e) { return {}; }
}

function saveAccount(c) {
  const prev = currentAccount();
  const merged = Object.assign({}, prev, {
    name: c.name || prev.name || '',
    phone: c.phone || prev.phone || '',
    email: c.email || prev.email || '',
    provider: c.provider || prev.provider || '',
    id: c.id || prev.id || '',
  });
  localStorage.setItem('wasla_customer', JSON.stringify(merged));
  return merged;
}

function nextUrl() {
  const p = new URLSearchParams(location.search);
  const next = p.get('next');
  if (next === 'shop') return '/register';
  return '/';
}

function finish(c, msg) {
  saveAccount(c);
  toast(msg || 'أهلاً بيك');
  setTimeout(() => { location.href = nextUrl(); }, 700);
}

function render() {
  const view = document.getElementById('view');
  if (AU.step === 'choose') {
    const p = AU.cfg.providers || {};
    const btn = (key, ic) => `
      <button class="auth-btn" data-provider="${key}">
        <span class="auth-ico">${icon(ic)}</span>
        <span>الدخول بـ ${esc(p[key].label)}</span>
        ${p[key].demo ? '<span class="auth-demo">تجريبي</span>' : ''}
      </button>`;
    view.innerHTML = `
      <section class="auth-hero">
        <div class="auth-logo">${icon('scooter', 'ic-xl')}</div>
        <h1>أهلاً بيك في وصلة</h1>
        <p class="muted">دخول واحد يكفي: تقدر تطلب كزبون، وتسجل محلك كصاحب محل بنفس الحساب.</p>
      </section>
      <section class="auth-card">
        ${btn('google', 'google')}
        ${btn('facebook', 'facebook')}
        ${btn('apple', 'apple')}
        <div class="auth-or"><span>أو</span></div>
        <button class="auth-btn" id="goEmail"><span class="auth-ico">${icon('mail')}</span><span>الدخول بالإيميل</span></button>
        <button class="auth-btn" id="goPhone"><span class="auth-ico">${icon('mobile')}</span><span>الدخول بالموبايل</span></button>
        ${AU.error ? `<p class="auth-err">${esc(AU.error)}</p>` : ''}
      </section>
      <p class="muted small center auth-note">كل المزوّدين شغالين دلوقتي في وضع تجريبي من غير مفاتيح.<br>مكان المفاتيح: <code dir="ltr">config/auth.json</code><br>والخطوات: <code dir="ltr">AUTH.md</code></p>
      <p class="center"><a class="btn btn-ghost" href="/">${icon('store')} رجوع للرئيسية</a></p>`;
    view.querySelectorAll('[data-provider]').forEach((b) => {
      b.onclick = () => loginProvider(b.dataset.provider);
    });
    document.getElementById('goEmail').onclick = () => { AU.step = 'email'; render(); };
    document.getElementById('goPhone').onclick = () => { AU.step = 'phone'; render(); };
    return;
  }

  if (AU.step === 'email') {
    view.innerHTML = `
      <section class="auth-hero"><h1>الدخول بالإيميل</h1><p class="muted">اكتب إيميلك، ولو أول مرة هنعمل حساب جديد على طول.</p></section>
      <form class="form" id="emailForm">
        <label class="field"><span>الإيميل</span><input name="email" type="email" required placeholder="name@example.com" dir="ltr"></label>
        <label class="field"><span>اسمك (اختياري)</span><input name="name" placeholder="الاسم"></label>
        <button class="btn btn-primary" type="submit">${icon('check')} كمّل</button>
        <button class="btn btn-ghost" type="button" id="back">رجوع</button>
      </form>`;
    document.getElementById('emailForm').onsubmit = sendEmail;
    document.getElementById('back').onclick = () => { AU.step = 'choose'; render(); };
    return;
  }

  if (AU.step === 'phone') {
    view.innerHTML = `
      <section class="auth-hero"><h1>الدخول بالموبايل</h1><p class="muted">اسمك ورقمك، وبعدها كود تحقق ٤ أرقام.</p></section>
      <form class="form" id="phoneForm">
        <label class="field"><span>اسمك</span><input name="name" required placeholder="الاسم بالكامل"></label>
        <label class="field"><span>موبايلك</span><input name="phone" inputmode="tel" required placeholder="01012345678"></label>
        <button class="btn btn-primary" type="submit">${icon('check')} ابعت الكود</button>
        <button class="btn btn-ghost" type="button" id="back">رجوع</button>
      </form>`;
    document.getElementById('phoneForm').onsubmit = sendPhone;
    document.getElementById('back').onclick = () => { AU.step = 'choose'; render(); };
    return;
  }

  view.innerHTML = `
    <section class="auth-hero"><h1>أكد رقمك</h1><p class="muted">الكود اتبعت على <span dir="ltr">${esc(AU.phone)}</span></p></section>
    <form class="form" id="codeForm">
      ${AU.code ? `<div class="loc-note">كود التجربة: <b dir="ltr">${esc(AU.code)}</b> — مفيش SMS متوصلة في النسخة دي.</div>` : ''}
      <label class="field"><span>الكود</span><input name="code" inputmode="numeric" required placeholder="1234"></label>
      <button class="btn btn-primary" type="submit">${icon('check')} أكد وادخل</button>
      <button class="btn btn-ghost" type="button" id="back">رجوع</button>
    </form>`;
  document.getElementById('codeForm').onsubmit = verifyPhone;
  document.getElementById('back').onclick = () => { AU.step = 'choose'; render(); };
}

async function loginProvider(provider) {
  try {
    const data = await api('/auth/demo', { method: 'POST', body: JSON.stringify({ provider }) });
    finish(data.customer, 'دخلت بحساب ' + (AU.cfg.providers[provider].label || provider) + ' التجريبي');
  } catch (err) {
    AU.error = err.message;
    render();
  }
}

async function sendEmail(e) {
  e.preventDefault();
  const f = e.target;
  try {
    const data = await api('/auth/email', {
      method: 'POST',
      body: JSON.stringify({ email: f.email.value.trim(), name: f.name.value.trim() }),
    });
    finish(data.customer, 'تم الدخول بالإيميل');
  } catch (err) { toast(err.message, true); }
}

async function sendPhone(e) {
  e.preventDefault();
  const f = e.target;
  AU.name = f.name.value.trim();
  AU.phone = f.phone.value.trim();
  try {
    const data = await api('/customers', { method: 'POST', body: JSON.stringify({ name: AU.name, phone: AU.phone }) });
    AU.code = data.dev_code || '';
    AU.step = 'code';
    render();
  } catch (err) { toast(err.message, true); }
}

async function verifyPhone(e) {
  e.preventDefault();
  const f = e.target;
  try {
    const data = await api('/customers/verify', {
      method: 'POST',
      body: JSON.stringify({ phone: AU.phone, code: f.code.value.trim() }),
    });
    finish(data.customer, 'تم التحقق، أهلاً بيك');
  } catch (err) { toast(err.message, true); }
}

(async function boot() {
  try {
    AU.cfg = await api('/auth/config');
  } catch (err) {
    AU.cfg = { providers: {} };
    AU.error = 'مش قادر أجيب إعدادات الدخول: ' + err.message;
  }
  render();
})();
