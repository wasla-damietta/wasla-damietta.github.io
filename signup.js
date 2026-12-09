/* وصلة — تسجيل الزبون: اسم + موبايل + تحقق بكود */

const SU = { step: 1, name: '', phone: '', code: '' };

function render() {
  const view = document.getElementById('view');
  if (SU.step === 1) {
    view.innerHTML = `
      <section class="reg-intro">
        <h1>سجّل كزبون</h1>
        <p class="muted">اسمك وموبايلك بس، وبعدها ترجع للرئيسية وتطلب عادي.</p>
      </section>
      <form class="form" id="f1">
        <label class="field"><span>اسمك</span><input name="name" required value="${esc(SU.name)}" placeholder="الاسم بالكامل"></label>
        <label class="field"><span>موبايلك</span><input name="phone" inputmode="tel" required value="${esc(SU.phone)}" placeholder="01012345678"></label>
        <button class="btn btn-primary" type="submit">${icon('check')} ابعت كود التحقق</button>
        <p class="muted small">بنستخدم رقمك عشان نوصلك الطلب ونتأكد إنك إنت صاحب الحساب.</p>
      </form>`;
    document.getElementById('f1').onsubmit = sendCode;
    return;
  }
  view.innerHTML = `
    <section class="reg-intro">
      <h1>أكد رقمك</h1>
      <p class="muted">بعتنالك كود ٤ أرقام على <span dir="ltr">${esc(SU.phone)}</span>.</p>
    </section>
    <form class="form" id="f2">
      ${SU.code ? `<div class="loc-note">كود التجربة: <b dir="ltr">${esc(SU.code)}</b> — مفيش رسايل SMS متوصلة في النسخة دي.</div>` : ''}
      <label class="field"><span>الكود</span><input name="code" inputmode="numeric" required placeholder="١٢٣٤" autocomplete="one-time-code"></label>
      <button class="btn btn-primary" type="submit">${icon('check')} أكد وسجّل</button>
      <button class="btn btn-ghost" type="button" id="back">رجوع</button>
    </form>`;
  document.getElementById('f2').onsubmit = verifyCode;
  document.getElementById('back').onclick = () => { SU.step = 1; render(); };
}

async function sendCode(e) {
  e.preventDefault();
  const f = e.target;
  SU.name = f.name.value.trim();
  SU.phone = f.phone.value.trim();
  try {
    const data = await api('/customers', { method: 'POST', body: JSON.stringify({ name: SU.name, phone: SU.phone }) });
    SU.code = data.dev_code || '';
    SU.step = 2;
    render();
  } catch (err) {
    toast(err.message, true);
  }
}

async function verifyCode(e) {
  e.preventDefault();
  const f = e.target;
  try {
    const data = await api('/customers/verify', {
      method: 'POST',
      body: JSON.stringify({ phone: SU.phone, code: f.code.value.trim() }),
    });
    localStorage.setItem('wasla_customer', JSON.stringify({ name: data.customer.name, phone: data.customer.phone }));
    toast('حسابك اتفعّل، أهلاً بيك');
    setTimeout(() => { location.href = '/'; }, 700);
  } catch (err) {
    toast(err.message, true);
  }
}

render();
