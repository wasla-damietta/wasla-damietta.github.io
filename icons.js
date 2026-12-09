/* وصلة — أيقونات SVG مرسومة جوه التطبيق.
   مفيش خط أيقونات، مفيش صور، مفيش أي طلب على النت: كل أيقونة مسار جوه الصفحة.
   الستايل واحد: مربع 24×24، خط 1.7، أطراف مدوّرة، واللون بيورث من النص (currentColor). */

(function () {
  const P = {
    /* ---------- التصنيفات ---------- */
    fork: '<path d="M7 3v6.4a2.2 2.2 0 0 0 4.4 0V3"/><path d="M9.2 11.6V21"/><path d="M17.4 3c-1.6 1.3-2.4 3.3-2.4 5.5 0 1.7.8 2.7 2.4 2.7s2.4-1 2.4-2.7c0-2.2-.8-4.2-2.4-5.5Z"/><path d="M17.4 11.2V21"/>',
    flame: '<path d="M12 20.8c3.6 0 6-2.3 6-5.3 0-2.3-1.2-3.9-2.6-5.3C14 8.9 13.3 6.5 13.6 3c-2.5 1.6-4.3 4-4.3 6.2 0 1.4.4 2.3 1 2.9-1.5.6-2.6 1.9-2.6 3.6 0 2.8 1.3 5.1 4.3 5.1Z"/>',
    fish: '<path d="M3.4 12c2.6-3.6 6-5.2 9.1-5.2 3.4 0 6 2.2 7 5.2-1 3-3.6 5.2-7 5.2-3.1 0-6.5-1.6-9.1-5.2Z"/><path d="M3.4 12c-1 .8-1.6 1.9-1.9 3.1 1.4.2 2.7 0 3.8-.7"/><circle cx="16.6" cy="10.7" r=".9" fill="currentColor" stroke="none"/>',
    drumstick: '<path d="M16 3.8a4.1 4.1 0 0 1 4.2 4.2c0 2.4-1.6 3.6-3.4 4.3l-7.2 7.2a3.3 3.3 0 0 1-4.7-4.7l7.2-7.2c.7-1.8 1.9-3.8 3.9-3.8Z"/><path d="M7.4 15.4l1.6 1.6"/>',
    pizza: '<path d="M12 3.2c3.6 0 6.9 1.3 8.9 3.4L12 20.8 3.1 6.6C5.1 4.5 8.4 3.2 12 3.2Z"/><circle cx="12" cy="9" r="1.1" fill="currentColor" stroke="none"/><circle cx="9.3" cy="12.6" r="1.1" fill="currentColor" stroke="none"/><circle cx="14.9" cy="12.9" r="1.1" fill="currentColor" stroke="none"/>',
    cake: '<path d="M4.2 20.6v-6.2c0-1.1.9-2 2-2h11.6c1.1 0 2 .9 2 2v6.2"/><path d="M2.6 20.6h18.8"/><path d="M8.6 12.4V9.8"/><path d="M15.4 12.4V9.8"/><circle cx="8.6" cy="7.6" r="1.1"/><circle cx="15.4" cy="7.6" r="1.1"/>',
    bread: '<path d="M4 12.6c0-2.5 2-4.5 4.5-4.5h7c2.5 0 4.5 2 4.5 4.5s-2 4.5-4.5 4.5h-7C6 17.1 4 15.1 4 12.6Z"/><path d="M9.2 9.3 7.9 15.9"/><path d="M13.6 9.3 12.3 15.9"/>',
    cup: '<path d="M4.6 7.6h10.8v5.2a5.4 5.4 0 0 1-10.8 0V7.6Z"/><path d="M15.4 8.8h1.7a2.6 2.6 0 0 1 0 5.2h-1.7"/><path d="M8 4.6V2.9"/><path d="M11.9 4.6V2.9"/>',
    glass: '<path d="M7.4 7.2h9.2l-1.2 11.2a2 2 0 0 1-2 1.8h-2.8a2 2 0 0 1-2-1.8L7.4 7.2Z"/><path d="M7 7.2h10"/><path d="M12.6 7.2 15 2.8"/>',
    basket: '<path d="M3.6 9.4h16.8l-1.6 8.5a2.4 2.4 0 0 1-2.3 1.9H7.5a2.4 2.4 0 0 1-2.3-1.9L3.6 9.4Z"/><path d="M8.7 9.4 12 3.8l3.3 5.6"/>',
    pill: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.6"/><path d="M12 8.2v7.6"/><path d="M8.2 12h7.6"/>',
    nut: '<path d="M12 3.4a8.6 8.6 0 1 0 0 17.2 8.6 8.6 0 0 0 0-17.2Z"/><path d="M12 3.4c-2.5 3-2.5 6.3 0 8.6s2.5 5.6 0 8.6"/>',
    meat: '<path d="M3.4 20.6 6.5 17.5"/><path d="M6.5 17.5 16.9 5.4a2.5 2.5 0 0 1 3.7 3.3L10.5 20.1l-4-2.6Z"/><path d="M14.6 8.4l2 1.7"/>',
    jar: '<path d="M8 8.4h8v10.1a2.5 2.5 0 0 1-2.5 2.5h-3A2.5 2.5 0 0 1 8 18.5V8.4Z"/><path d="M9.2 8.4V5.6c0-.7.5-1.2 1.2-1.2h3.2c.7 0 1.2.5 1.2 1.2v2.8"/><path d="M8 13.2h8"/>',
    milk: '<path d="M9 3.2h6v3l1.8 3.3v9.1A2.4 2.4 0 0 1 14.4 21H9.6a2.4 2.4 0 0 1-2.4-2.4V9.5L9 6.2v-3Z"/><path d="M7.2 12.6h9.6"/>',
    google: '<path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" fill="currentColor" stroke="none"/><path d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="currentColor" stroke="none"/><path d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6Z" fill="currentColor" stroke="none"/><path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.7 9.4 6 12 6Z" fill="currentColor" stroke="none"/>',
    facebook: '<path d="M13.9 21v-7.4h2.5l.4-2.9h-2.9V8.8c0-.8.2-1.4 1.4-1.4h1.6V4.8c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2h-2.5v2.9h2.5V21h3.2Z" fill="currentColor" stroke="none"/>',
    apple: '<path d="M16.2 12.6c0-2.1 1.7-3.1 1.8-3.2-1-1.4-2.5-1.6-3-1.7-1.3-.1-2.5.8-3.1.8-.6 0-1.6-.8-2.7-.8-1.4 0-2.7.8-3.4 2.1-1.5 2.5-.4 6.2 1 8.2.7 1 1.6 2.1 2.7 2.1 1.1 0 1.5-.7 2.8-.7s1.7.7 2.8.7 1.8-1 2.5-2c.8-1.2 1.1-2.3 1.1-2.4-.1 0-2.4-.9-2.5-3.1Z" fill="currentColor" stroke="none"/><path d="M14.1 6.3c.6-.7 1-1.7.9-2.7-.9 0-2 .6-2.6 1.3-.6.7-1 1.6-.9 2.6 1 .1 2-.5 2.6-1.2Z" fill="currentColor" stroke="none"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.8 7 8.2 6 8.2-6"/>',
    mobile: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.6"/><path d="M10.6 18.4h2.8"/>',
    dish: '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.4"/>',
    sandwich: '<path d="M3.6 9.6c0-2.4 3.8-4.2 8.4-4.2s8.4 1.8 8.4 4.2H3.6Z"/><path d="M3.6 12.6h16.8"/><path d="M3.6 15.6h16.8"/><path d="M4.6 18.4c0-1.2 3.3-2 7.4-2s7.4.8 7.4 2H4.6Z"/>',
    water: '<path d="M12 3.4c3.1 3.7 5.6 6.6 5.6 9.5A5.6 5.6 0 0 1 6.4 12.9c0-2.9 2.5-5.8 5.6-9.5Z"/>',
    ice: '<path d="M8.4 9.4a3.6 3.6 0 1 1 7.2 0c0 1.4-.7 2.2-1.5 3l-1 6.2a1.4 1.4 0 0 1-1.4 1.2h-.8a1.4 1.4 0 0 1-1.4-1.2l-1-6.2c-.8-.8-1.5-1.6-1.5-3Z"/><path d="M8.8 9.6h6.4"/>',
    rice: '<path d="M3.4 12.4h17.2c0 4-3.6 7.2-8.6 7.2s-8.6-3.2-8.6-7.2Z"/><path d="M7.4 9.4c0-1.6 2-2.8 4.6-2.8s4.6 1.2 4.6 2.8"/>',
    oil: '<path d="M9.4 3.6h5.2v3l1.6 2.4v9.4a2 2 0 0 1-2 2h-4.4a2 2 0 0 1-2-2V9L9.4 6.6v-3Z"/><path d="M8 12.6h8"/>',
    flower: '<circle cx="12" cy="9" r="2.6"/><path d="M12 6.4c0-2 1-3.4 2.6-3.4s2.4 1.6 2.4 3.2-1 3-2.4 3"/><path d="M12 6.4c0-2-1-3.4-2.6-3.4S7 4.6 7 6.2s1 3 2.4 3"/><path d="M14.6 9.6c1.9.6 3 2 2.6 3.6-.4 1.6-2 2-3.5 1.6"/><path d="M9.4 9.6C7.5 10.2 6.4 11.6 6.8 13.2c.4 1.6 2 2 3.5 1.6"/><path d="M12 14.4V20.6"/>',
    gift: '<rect x="3.6" y="8.6" width="16.8" height="11.8" rx="2"/><path d="M3.6 12.6h16.8"/><path d="M12 8.6v11.8"/><path d="M12 8.6C10.6 5.4 9 4 7.4 4.4 6 4.7 5.4 6 6 7.2c.5 1 2 1.4 6 1.4Z"/><path d="M12 8.6c1.4-3.2 3-4.6 4.6-4.2 1.4.3 2 1.6 1.4 2.8-.5 1-2 1.4-6 1.4Z"/>',
    baby: '<path d="M9.6 3.4h4.8v2.6l1.6 2.2v10.4a2.4 2.4 0 0 1-2.4 2.4h-3.2a2.4 2.4 0 0 1-2.4-2.4V8.2L9.6 6V3.4Z"/><path d="M9.4 4.6h5.2"/><path d="M7.6 12.2h8.8"/>',
    tools: '<path d="M14.6 3.6a4.6 4.6 0 0 0-3.9 7l-6.2 6.2a1.9 1.9 0 0 0 2.7 2.7l6.2-6.2a4.6 4.6 0 0 0 5.6-6.6l-2.6 2.6-2.6-.7-.7-2.6 2.6-2.6a4.6 4.6 0 0 0-1.1-.2Z"/>',
    book: '<path d="M4.2 4.6h6c1.2 0 1.8.6 1.8 1.8v13c0-1.2-.6-1.8-1.8-1.8h-6V4.6Z"/><path d="M19.8 4.6h-6c-1.2 0-1.8.6-1.8 1.8v13c0-1.2.6-1.8 1.8-1.8h6V4.6Z"/>',
    shirt: '<path d="M8.6 3.6 12 6l3.4-2.4 4 2.4-1.8 3.6-1.6-.8v9.8H7.6V8.8l-1.6.8L4.2 6l4.4-2.4Z"/>',
    shoe: '<path d="M3.4 17.4v-4.2l3.6-.8 3.2-3.2 2.6 1.6 2 3.2 5.8 1.6v1.8H3.4Z"/><path d="M3.4 17.4h17.2"/>',
    pet: '<circle cx="7.4" cy="9.4" r="1.9"/><circle cx="12" cy="7.2" r="1.9"/><circle cx="16.6" cy="9.4" r="1.9"/><path d="M12 11.6c2.8 0 5.2 2.4 5.2 4.6 0 1.6-1.2 2.4-2.8 2.4-1 0-1.6-.4-2.4-.4s-1.4.4-2.4.4c-1.6 0-2.8-.8-2.8-2.4 0-2.2 2.4-4.6 5.2-4.6Z"/>',
    veg: '<path d="M4.6 19.4c-1.2-5.6 2.6-11.4 8-12.6 1.6 5.8-2.4 11.6-8 12.6Z"/><path d="M12.6 6.8c1-2.2 3-3.4 5.6-3.4-.2 2.8-1.6 4.6-4 5.4"/>',
    fruit: '<path d="M12 7.6c2.6-1.8 5.6-.6 6.6 2 1 2.8-.6 7.6-3 9.4-1.2.8-2.4.8-3.6 0-1.2.8-2.4.8-3.6 0-2.4-1.8-4-6.6-3-9.4 1-2.6 4-3.8 6.6-2Z"/><path d="M12 7.6V4.6"/><path d="M12 4.6c1.4-1.2 3-1.2 4-.4-.8 1.2-2.4 1.6-4 .4Z"/>',
    ball: '<circle cx="12" cy="12" r="8.4"/><path d="M6.2 6.4c2.4 2 9.2 2 11.6 0"/><path d="M6.2 17.6c2.4-2 9.2-2 11.6 0"/>',

    /* ---------- واجهة ---------- */
    search: '<circle cx="11" cy="11" r="6.4"/><path d="M15.8 15.8 21 21"/>',
    cart: '<path d="M2.8 3.6h2.4l2.6 10.8h9.6L20 7.2H6.2"/><circle cx="9.4" cy="19.4" r="1.5"/><circle cx="17" cy="19.4" r="1.5"/>',
    phone: '<path d="M6.3 3.6 9 3.2l1.7 4.2-2 1.6a11.4 11.4 0 0 0 6.3 6.3l1.6-2 4.2 1.7-.4 2.7a2.4 2.4 0 0 1-2.6 2C10.9 18.7 5.4 13.2 4.3 6.2a2.4 2.4 0 0 1 2-2.6Z"/>',
    scooter: '<circle cx="5.8" cy="17.6" r="2.6"/><circle cx="18.2" cy="17.6" r="2.6"/><path d="M8.4 17.6h7.2"/><path d="M15.6 17.6 13.4 7.6H10.8"/><path d="M18.2 17.6 16.9 10.4h-2.1"/>',
    home: '<path d="M4 10.6 12 3.6l8 7"/><path d="M6.2 9.4V20a.9.9 0 0 0 .9.9h9.8a.9.9 0 0 0 .9-.9V9.4"/><path d="M9.8 20.9v-5.4h4.4v5.4"/>',
    location: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.6v3.2M12 18.2v3.2M2.6 12h3.2M18.2 12h3.2"/><circle cx="12" cy="12" r="8.4" opacity=".35"/>',
    pin: '<path d="M12 20.8c4.2-4.6 6.3-7.7 6.3-10.4A6.3 6.3 0 0 0 5.7 10.4c0 2.7 2.1 5.8 6.3 10.4Z"/><circle cx="12" cy="10.4" r="2.3"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 2"/>',
    store: '<path d="M4.2 9.4h15.6v10.2a1 1 0 0 1-1 1H5.2a1 1 0 0 1-1-1V9.4Z"/><path d="M3 9.4 5 4h14l2 5.4"/><path d="M9.6 20.6v-6h4.8v6"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 2.9v2.5M12 18.6v2.5M4.6 12H2.1M21.9 12h-2.5M6.5 6.5 4.7 4.7M19.3 19.3l-1.8-1.8M17.5 6.5l1.8-1.8M4.7 19.3l1.8-1.8"/>',
    user: '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20.4c0-3.7 3.2-5.8 7.2-5.8s7.2 2.1 7.2 5.8"/>',
    check: '<path d="M4.6 12.6 9.4 17.4 19.4 6.6"/>',
    x: '<path d="M5.8 5.8 18.2 18.2M18.2 5.8 5.8 18.2"/>',
    hourglass: '<path d="M6.6 3.4h10.8"/><path d="M6.6 20.6h10.8"/><path d="M8 3.4v3.2c0 2 4 3.4 4 5.4s-4 3.4-4 5.4v3.2"/><path d="M16 3.4v3.2c0 2-4 3.4-4 5.4s4 3.4 4 5.4v3.2"/>',
    chef: '<path d="M7 20.6v-5a3.7 3.7 0 0 1-1.6-6.8A4.3 4.3 0 0 1 12 5.1a4.3 4.3 0 0 1 6.6 3.7A3.7 3.7 0 0 1 17 15.6v5H7Z"/>',
    bag: '<path d="M5.4 8.2h13.2l-1 11.2a1.6 1.6 0 0 1-1.6 1.4H8a1.6 1.6 0 0 1-1.6-1.4L5.4 8.2Z"/><path d="M9 8.2V6.4a3 3 0 0 1 6 0v1.8"/>',
    party: '<path d="M3.4 20.6 8.8 8.2l7 7L3.4 20.6Z"/><path d="M14.6 3.6l.7 2.6"/><path d="M18.4 6.4l2.6.7"/><path d="M16.6 10.6l2.2 1.6"/>',
    receipt: '<path d="M6 3.4h12v17.2l-3-1.8-3 1.8-3-1.8-3 1.8V3.4Z"/><path d="M9.2 8.2h5.6"/><path d="M9.2 12.2h5.6"/>',
    cash: '<rect x="2.8" y="6.4" width="18.4" height="11.2" rx="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.4 9.8v4.4"/><path d="M17.6 9.8v4.4"/>',
    note: '<path d="M5.4 3.6h9l4.2 4.2v12.6H5.4V3.6Z"/><path d="M14 3.6v4.6h4.4"/><path d="M8.4 12.6h7"/><path d="M8.4 16.2h4.6"/>',
    arrow: '<path d="M9.4 5.4 16 12l-6.6 6.6"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20.4 4.6v4.6h-4.6"/>',
    edit: '<path d="M15.6 4.4a2.3 2.3 0 0 1 3.2 3.2L8.4 18l-4 1 1-4L15.6 4.4Z"/>',
    trash: '<path d="M4.6 6.6h14.8"/><path d="M9.4 6.6V4.4h5.2v2.2"/><path d="M6.6 6.6 7.8 20a1.4 1.4 0 0 0 1.4 1.2h5.6A1.4 1.4 0 0 0 16.2 20l1.2-13.4"/>',
    toggle: '<rect x="2.6" y="7" width="18.8" height="10" rx="5"/><circle cx="16.6" cy="12" r="2.6"/>',
    chart: '<path d="M4 20.4h16"/><path d="M7.4 20.4v-6.2"/><path d="M12 20.4V8.4"/><path d="M16.6 20.4v-9.2"/>',
    list: '<path d="M8.4 6.4h11.2"/><path d="M8.4 12h11.2"/><path d="M8.4 17.6h11.2"/><circle cx="4.6" cy="6.4" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="4.6" cy="17.6" r="1.1" fill="currentColor" stroke="none"/>',
    alert: '<path d="M12 4.2 21 19.8H3L12 4.2Z"/><path d="M12 9.8v4.4"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
    star: '<path d="m12 3.6 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.6l-5.4 2.9 1-6.1L3.2 10.1l6.1-.9L12 3.6Z"/>',
    ban: '<circle cx="12" cy="12" r="8.4"/><path d="M6.2 17.8 17.8 6.2"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
  };

  const CAT = {
    'cat-rest': 'fork',
    'cat-grill': 'flame',
    'cat-seafood': 'fish',
    'cat-chicken': 'drumstick',
    'cat-pizza': 'pizza',
    'cat-sweets': 'cake',
    'cat-bakery': 'bread',
    'cat-cafe': 'cup',
    'cat-drinks': 'glass',
    'cat-grocery': 'basket',
    'cat-pharmacy': 'pill',
    'cat-nuts': 'nut',
    'cat-butcher': 'meat',
    'cat-spice': 'jar',
    'cat-dairy': 'milk',
  };

  function icon(name, cls) {
    const body = P[name] || P.store;
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
      'aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  /* الأيقونة بقت جاية مع التصنيف نفسه (cat.icon) — عشان الإدارة تقدر تغيّرها.
     لو اتبعت نص (id) بنرجع لخريطة الأيقونات القديمة. */
  function catIcon(ref, cls) {
    let name = '';
    if (ref && typeof ref === 'object') name = ref.icon || CAT[ref.id] || '';
    else name = CAT[ref] || '';
    return icon(name || 'store', cls);
  }

  const ICON_NAMES = [
    'fork', 'flame', 'fish', 'drumstick', 'pizza', 'cake', 'bread', 'cup', 'glass',
    'basket', 'pill', 'nut', 'meat', 'jar', 'milk', 'sandwich', 'water', 'ice', 'rice',
    'oil', 'flower', 'gift', 'baby', 'tools', 'book', 'shirt', 'shoe', 'pet', 'veg',
    'fruit', 'ball', 'dish', 'chef', 'bag', 'store', 'star', 'cart', 'scooter',
  ];

  function paint(root) {
    const scope = root || document;
    const nodes = scope.querySelectorAll('[data-icon]');
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      if (el.getAttribute('data-painted') === '1') continue;
      el.innerHTML = icon(el.getAttribute('data-icon'));
      el.setAttribute('data-painted', '1');
    }
  }

  window.icon = icon;
  window.catIcon = catIcon;
  window.iconPaint = paint;
  window.ICON_NAMES = ICON_NAMES;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { paint(); });
  } else {
    paint();
  }
})();
