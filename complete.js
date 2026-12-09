/* وصلة — استكمال البيانات بعد الدخول
   مفيش وصول للرئيسية ولا للطلب قبل ما الاسم والموبايل والعنوان/الموقع يكتملوا. */

const CO = { acc: {}, map: null, marker: null, lat: null, lng: null };

function acc() {
  try { return JSON.parse(localStorage.getItem('wasla_customer') || '{}'); } catch (e) { return {}; }
}

function save(patch) {
  const next = Object.assign({}, acc(), patch);
  localStorage.setItem('wasla_customer', JSON.stringify(next));
  return next;
}

function render() {
  const a = CO.acc;
  const isShop = new URLSearchParams(location.search).get('next') === 'shop';
  document.getElementById('view').innerHTML = `
    <section class="auth-hero">
      <div class="auth-logo">${icon('user', 'ic-xl')}</div>
      <h1>${isShop ? 'بياناتك وبيانات محلك' : 'استكمل بياناتك'}</h1>
      <p class="muted">${isShop ? 'قبل ما تسجل محلك، محتاجين اسمك ورقمك وعنوانك.' : 'خطوة واحدة بس قبل ما تطلب: اسمك ورقمك وعنوان التوصيل.'}</p>
    </section>
    <form class="form" id="pf">
      <label class="field"><span>الاسم بالكامل</span><input name="name" required minlength="3" value="${esc(a.name || '')}" placeholder="الاسم"></label>
      <label class="field"><span>الموبايل</span><input name="phone" inputmode="tel" required value="${esc(a.phone || '')}" placeholder="01012345678"></label>
      ${a.email ? `<p class="muted small">داخل بحساب: <span dir="ltr">${esc(a.email)}</span></p>` : ''}
      <label class="field"><span>العنوان بالتفصيل</span><input name="address" required minlength="6" placeholder="مثال: دمياط — شارع الجيش، عمارة ١٢، الدور الثالث"></label>
      <div class="loc-box">
        <div class="loc-head"><b>موقعك على الخريطة</b><span class="muted small" id="coords">حرّك الدبوس</span></div>
        <div id="pinmap" class="loc-map"></div>
        <div class="loc-actions">
          <button class="btn btn-ghost" type="button" id="geo">${icon('pin')} استخدم موقعي الحالي</button>
          <a class="btn btn-ghost" id="osm" href="#" target="_blank" rel="noopener">${icon('location')} افتح الخريطة</a>
        </div>
      </div>
      <button class="btn btn-primary" type="submit">${icon('check')} احفظ وكمّل</button>
      <button class="btn btn-ghost" type="button" id="back">رجوع للرئيسية</button>
    </form>`;

  document.getElementById('pf').onsubmit = submit;
  document.getElementById('geo').onclick = useGeo;
  document.getElementById('back').onclick = () => { location.href = '/'; };
  initMap();
}

function setPin(lat, lng) {
  CO.lat = Number(lat.toFixed(5));
  CO.lng = Number(lng.toFixed(5));
  if (CO.marker) CO.marker.setLatLng([CO.lat, CO.lng]);
  document.getElementById('coords').textContent = CO.lat + ', ' + CO.lng;
  document.getElementById('osm').href = 'https://www.openstreetmap.org/?mlat=' + CO.lat + '&mlon=' + CO.lng + '#map=17/' + CO.lat + '/' + CO.lng;
}

function initMap() {
  const el = document.getElementById('pinmap');
  const lat = CO.acc.lat || 31.418,
    lng = CO.acc.lng || 31.814;
  CO.map = L.map(el, { zoomControl: true, attributionControl: false }).setView([lat, lng], 15);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(CO.map);
  const pin = L.divIcon({
    className: 'pin-wrap',
    html: '<span class="pin-mark">' + icon('pin') + '</span>',
    iconSize: [34, 34],
    iconAnchor: [17, 33],
  });
  CO.marker = L.marker([lat, lng], { draggable: true, icon: pin }).addTo(CO.map);
  CO.marker.on('dragend', () => {
    const p = CO.marker.getLatLng();
    setPin(p.lat, p.lng);
  });
  CO.map.on('click', (e) => setPin(e.latlng.lat, e.latlng.lng));
  setPin(lat, lng);
  [100, 400, 900, 1600].forEach((t) => setTimeout(() => CO.map && CO.map.invalidateSize(), t));
}

function useGeo() {
  if (!navigator.geolocation) return toast('جهازك مش بيدعم تحديد الموقع', true);
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      CO.map.setView([latitude, longitude], 17);
      CO.marker.setLatLng([latitude, longitude]);
      setPin(latitude, longitude);
      toast('تم تحديد موقعك');
    },
    () => toast('مش قادر أجيب موقعك، حرّك الدبوس بإيدك', true),
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

async function submit(e) {
  e.preventDefault();
  const f = e.target;
  const body = {
    name: f.name.value.trim(),
    phone: f.phone.value.trim(),
    email: CO.acc.email || '',
    address: f.address.value.trim(),
    lat: CO.lat,
    lng: CO.lng,
  };
  try {
    const data = await api('/customers/profile', { method: 'POST', body: JSON.stringify(body) });
    save({
      id: data.customer.id,
      name: data.customer.name,
      phone: data.customer.phone,
      email: data.customer.email || CO.acc.email || '',
      address: data.customer.address,
      lat: data.customer.lat,
      lng: data.customer.lng,
      complete: true,
    });
    toast('تم الحفظ');
    const next = new URLSearchParams(location.search).get('next');
    setTimeout(() => { location.href = next === 'shop' ? '/register' : '/'; }, 600);
  } catch (err) {
    toast(err.message, true);
  }
}

CO.acc = acc();
if (!CO.acc.id && !CO.acc.email && !CO.acc.phone) {
  location.href = '/auth';
} else {
  render();
}
