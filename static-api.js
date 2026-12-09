/* نسخة ستاتيك (GitHub Pages): بنجاوب على نداءات /api من ملفات JSON بدل السيرفر */
(function () {
  var realFetch = window.fetch.bind(window);
  var cache = {};
  function J(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200,
      headers: { 'content-type': 'application/json' }
    }));
  }
  function load(path) {
    if (!cache[path]) {
      cache[path] = realFetch(path).then(function (r) {
        if (!r.ok) throw new Error('nf');
        return r.json();
      });
    }
    return cache[path];
  }
  function orders() {
    try { return JSON.parse(localStorage.getItem('wasla_static_orders') || '[]'); } catch (e) { return []; }
  }
  function saveOrders(list) { localStorage.setItem('wasla_static_orders', JSON.stringify(list)); }
  function demoCustomer() {
    return {
      id: 'demo-static',
      name: 'محمد الشرقاوي',
      phone: '01000000000',
      address: 'دمياط - وسط البلد',
      profile_complete: true
    };
  }

  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    var idx = url.indexOf('/api/');
    if (idx < 0) return realFetch(input, init);
    var path = url.slice(idx + 4).split('?')[0];
    var method = ((init && init.method) || 'GET').toUpperCase();

    if (method === 'GET' && path === '/bootstrap') {
      return load('/data/bootstrap.json').then(function (d) { return J(d); });
    }
    if (method === 'GET' && /^\/shops\/[^/]+$/.test(path)) {
      var sid = path.split('/')[2];
      return load('/data/shops/' + sid + '.json').then(function (d) { return J(d); })
        .catch(function () { return J({ error: 'المحل مش موجود' }, 404); });
    }
    if (method === 'POST' && path === '/orders') {
      var body = {};
      try { body = JSON.parse((init && init.body) || '{}'); } catch (e) {}
      var list = orders();
      var code = 'D' + (1001 + list.length);
      var order = Object.assign({ id: code, code: code, created_at: new Date().toISOString(), status: 'new' }, body);
      list.push(order);
      saveOrders(list);
      return J({ ok: true, order: order, id: code, code: code });
    }
    if (method === 'GET' && path === '/auth/config') {
      return J({
        providers: {
          google: { label: 'جوجل', demo: true },
          facebook: { label: 'فيسبوك', demo: true },
          apple: { label: 'آبل', demo: true }
        },
        demo_mode: true,
        read_only: false
      });
    }
    if (method === 'POST' && (path === '/auth/demo' || path === '/auth/email' || path === '/customers' || path === '/customers/profile')) {
      var b2 = {};
      try { b2 = JSON.parse((init && init.body) || '{}'); } catch (e) {}
      var c = demoCustomer();
      if (b2.name) c.name = b2.name;
      if (b2.phone) c.phone = b2.phone;
      if (b2.address) c.address = b2.address;
      return J({ ok: true, customer: c });
    }
    if (method === 'GET' && path === '/customers/me') return J({ customer: demoCustomer() });
    if (method === 'GET' && path === '/orders') return J({ orders: orders() });
    if (method === 'GET' && /^\/orders\//.test(path)) {
      var oid = path.split('/')[2];
      var found = orders().filter(function (o) { return String(o.id) === oid || String(o.code) === oid; })[0];
      return found ? J({ order: found }) : J({ error: 'الطلب مش موجود' }, 404);
    }
    return J({ ok: true, demo: true });
  };
})();
