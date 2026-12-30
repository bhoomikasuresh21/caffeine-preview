/* ==========================================================================
   Caffeine — static-demo.js  (generated file for the GitHub Pages preview)
   --------------------------------------------------------------------------
   The real Caffeine website talks to a C + SQLite server running on the
   owner's computer. GitHub Pages can only host static files, so this small
   "stand-in" script lets the same website work online without that server:

   - It answers the four API calls in the browser with the same JSON shapes
     the C backend uses (menu, product detail, list orders, place order).
   - Orders are saved in the visitor's own browser (localStorage), not on a
     server, and prices are recalculated from the menu below — never from
     what the page sends.
   - It adds a slim notice at the top of the page so visitors know this is a
     public preview and where their demo orders go.

   You never need to edit this file by hand. `deploy\build-pages.js` copies
   it into the published folder and fills in the menu data.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Menu data (copied from GET /api/products by the build script) ---------- */

  // The build script (deploy\build-pages.js) fills in the real menu here.
  const MENU = {"success":true,"count":9,"products":[{"id":1,"slug":"cappuccino","name":"Cappuccino","category":"Milk Coffee","price":145,"short_description":"Velvety steamed milk folded into a bold double shot, crowned with pillowy foam.","description":"Our Cappuccino is a study in balance: a rich double shot of Chikmagalur espresso, silky steamed milk and a generous cap of fine microfoam. Every cup is finished by hand and dusted with a whisper of cocoa for a warm, lingering finish.","image":"/assets/images/product-cappuccino.jpg","rating":4.8,"review_count":214,"is_featured":true,"temperatures":["hot"],"roast_level":"Medium","origin":"Chikmagalur, India","tags":["Bold","Creamy","Classic"],"sizes":[{"code":"regular","label":"Regular","price":145},{"code":"medium","label":"Medium","price":175},{"code":"large","label":"Large","price":200}]},{"id":2,"slug":"americano","name":"Americano","category":"Black","price":140,"short_description":"Clean, bright and full-bodied - a double shot lengthened with hot water.","description":"A slower, longer way to enjoy our house espresso. Two shots are combined with gently poured hot water to open up floral and citrus notes while keeping a smooth, roasty backbone. Lovely black, or with a splash of cold milk.","image":"/assets/images/product-americano.jpg","rating":4.6,"review_count":168,"is_featured":false,"temperatures":["hot","cold"],"roast_level":"Medium-Dark","origin":"Coorg, India","tags":["Bold","Clean","Classic"],"sizes":[{"code":"regular","label":"Regular","price":140},{"code":"medium","label":"Medium","price":170},{"code":"large","label":"Large","price":195}]},{"id":3,"slug":"espresso","name":"Espresso","category":"Espresso","price":135,"short_description":"A concentrated shot with a rich crema and a deep, cocoa-like finish.","description":"Thirty millilitres of pure focus. Our espresso is ground to order and extracted for exactly the right balance of sweetness, acidity and body. Expect a thick hazelnut crema and a long, dark-chocolate finish.","image":"/assets/images/product-espresso.jpg","rating":4.7,"review_count":192,"is_featured":false,"temperatures":["hot"],"roast_level":"Dark","origin":"Chikmagalur, India","tags":["Strong","Intense","Classic"],"sizes":[{"code":"regular","label":"Regular","price":135},{"code":"medium","label":"Medium","price":165},{"code":"large","label":"Large","price":190}]},{"id":4,"slug":"latte","name":"Latte","category":"Milk Coffee","price":148,"short_description":"Silky steamed milk and mellow espresso, finished with a delicate layer of microfoam.","description":"Creamy milk coffee with a smooth finish. Our Latte pairs a mellow double shot with plenty of softly textured milk, poured into a gentle latte-art pattern. Comforting, rounded and easy to love at any hour.","image":"/assets/images/product-latte.jpg","rating":4.8,"review_count":210,"is_featured":true,"temperatures":["hot","cold"],"roast_level":"Medium","origin":"Coorg, India","tags":["Creamy","Smooth","Mellow"],"sizes":[{"code":"regular","label":"Regular","price":148},{"code":"medium","label":"Medium","price":178},{"code":"large","label":"Large","price":203}]},{"id":5,"slug":"mocha","name":"Mocha","category":"Milk Coffee","price":160,"short_description":"Espresso and steamed milk married with dark cocoa and a cloud of cream.","description":"For days that call for a little indulgence. We melt 55% dark couverture cocoa into our espresso, then fold in steamed milk and top with a soft cap of cream. Rich, chocolatey and never too sweet.","image":"/assets/images/product-mocha.jpg","rating":4.7,"review_count":156,"is_featured":false,"temperatures":["hot","cold"],"roast_level":"Medium","origin":"Chikmagalur, India","tags":["Chocolatey","Creamy","Indulgent"],"sizes":[{"code":"regular","label":"Regular","price":160},{"code":"medium","label":"Medium","price":190},{"code":"large","label":"Large","price":215}]},{"id":6,"slug":"doppio","name":"Doppio","category":"Doppio","price":155,"short_description":"Two ristretto-style shots pulled short for a syrupy body and concentrated sweetness.","description":"Doppio means double, and we take it seriously. Two tightly pulled shots deliver a syrupy, intensely aromatic cup with notes of dried fig and toasted almond. Served neat in a warm demitasse.","image":"/assets/images/product-doppio.jpg","rating":4.6,"review_count":98,"is_featured":false,"temperatures":["hot"],"roast_level":"Dark","origin":"Coorg, India","tags":["Strong","Rich","Pure"],"sizes":[{"code":"regular","label":"Regular","price":155},{"code":"medium","label":"Medium","price":185},{"code":"large","label":"Large","price":210}]},{"id":7,"slug":"cold-coffee","name":"Cold Coffee","category":"Cold Coffee","price":170,"short_description":"Slow-churned cold brew blended with milk and a touch of jaggery for a frothy finish.","description":"Our house Cold Coffee starts with 16-hour steeped cold brew, blended until frothy with chilled milk and a little organic jaggery. It is tall, creamy and refreshing, finished with a dusting of roasted cocoa.","image":"/assets/images/product-cold-coffee.jpg","rating":4.9,"review_count":248,"is_featured":true,"temperatures":["cold"],"roast_level":"Medium","origin":"Bababudangiri, India","tags":["Chilled","Frothy","Sweet"],"sizes":[{"code":"regular","label":"Regular","price":170},{"code":"medium","label":"Medium","price":200},{"code":"large","label":"Large","price":225}]},{"id":8,"slug":"caramel-macchiato","name":"Caramel Macchiato","category":"Milk Coffee","price":190,"short_description":"Velvety microfoam, vanilla-kissed milk and espresso finished with burnt caramel.","description":"A layered little ceremony in a glass. Vanilla-kissed milk is topped with dense microfoam, marked with espresso and finished with our slow-cooked burnt caramel. Stir it for sweetness in every sip, or sip through the layers.","image":"/assets/images/product-caramel-macchiato.jpg","rating":4.9,"review_count":186,"is_featured":true,"temperatures":["hot","cold"],"roast_level":"Medium","origin":"Chikmagalur, India","tags":["Caramel","Sweet","Silky"],"sizes":[{"code":"regular","label":"Regular","price":190},{"code":"medium","label":"Medium","price":220},{"code":"large","label":"Large","price":245}]},{"id":9,"slug":"flat-white","name":"Flat White","category":"Milk Coffee","price":165,"short_description":"Ristretto shots under a thin, glossy layer of steamed whole milk.","description":"Small, strong and precise. Two ristretto shots meet a thin veil of velvety steamed milk, creating a glossy surface and a cup that tastes of coffee first. A favourite of those who like their milk coffee bold.","image":"/assets/images/product-flat-white.jpg","rating":4.7,"review_count":176,"is_featured":false,"temperatures":["hot"],"roast_level":"Medium-Dark","origin":"Coorg, India","tags":["Smooth","Bold","Velvety"],"sizes":[{"code":"regular","label":"Regular","price":165},{"code":"medium","label":"Medium","price":195},{"code":"large","label":"Large","price":220}]}]};
  if (!MENU || !Array.isArray(MENU.products)) return;

  const ORDERS_KEY = 'caffeine.static.orders.v1';
  const MAX_ORDER_ITEMS = 20;
  const MAX_TOTAL_DRINKS = 50;
  const MAX_SAVED_ORDERS = 100;
  const SIZES = ['regular', 'medium', 'large'];
  const CATEGORIES = ['Black', 'Espresso', 'Doppio', 'Milk Coffee', 'Cold Coffee'];

  // The C server stores images as "/assets/...". GitHub Pages hosts the site
  // in a sub-folder (/caffeine/), so make those paths relative to the page.
  const PRODUCTS = MENU.products.map(function (product) {
    const copy = JSON.parse(JSON.stringify(product));
    if (typeof copy.image === 'string' && copy.image.charAt(0) === '/') {
      copy.image = copy.image.slice(1);
    }
    return copy;
  });

  window.Caffeine = window.Caffeine || {};
  window.Caffeine.staticDemo = true;

  /* ---------- Small helpers ---------- */

  function jsonResponse(status, payload) {
    return new Response(JSON.stringify(payload), {
      status: status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  function fail(status, message) {
    return jsonResponse(status, { success: false, error: message });
  }

  function findProduct(id) {
    for (let i = 0; i < PRODUCTS.length; i++) {
      if (Number(PRODUCTS[i].id) === Number(id)) return PRODUCTS[i];
    }
    return null;
  }

  function readOrders() {
    try {
      const raw = window.localStorage.getItem(ORDERS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function writeOrders(list) {
    try {
      window.localStorage.setItem(ORDERS_KEY, JSON.stringify(list.slice(0, MAX_SAVED_ORDERS)));
    } catch (error) {
      /* Private browsing or a full storage area: the order still shows once. */
    }
  }

  /* ---------- GET /api/products ---------- */

  function listProducts(params) {
    let list = PRODUCTS.slice();

    const category = (params.get('category') || '').trim();
    if (category) {
      const known = CATEGORIES.some(function (name) {
        return name.toLowerCase() === category.toLowerCase();
      });
      if (!known) return fail(400, 'The category filter is not valid.');
      list = list.filter(function (product) {
        return product.category.toLowerCase() === category.toLowerCase();
      });
    }

    const search = (params.get('search') || '').trim();
    if (search) {
      if (search.length > 200) return fail(400, 'The search term is too long or not valid.');
      const needle = search.toLowerCase();
      list = list.filter(function (product) {
        const haystack = [
          product.name,
          product.category,
          product.short_description,
          product.description,
          product.origin,
          (product.tags || []).join(' ')
        ]
          .join(' ')
          .toLowerCase();
        return haystack.indexOf(needle) !== -1;
      });
    }

    const featured = params.get('featured');
    if (featured !== null && featured !== '') {
      if (featured !== '1' && featured !== '0' && featured !== 'true' && featured !== 'false') {
        return fail(400, 'The featured filter is not valid.');
      }
      if (featured === '1' || featured === 'true') {
        list = list.filter(function (product) {
          return !!product.is_featured;
        });
      }
    }

    return jsonResponse(200, { success: true, count: list.length, products: list });
  }

  /* ---------- Order validation and pricing (mirrors the C backend) ---------- */

  function makeOrderId(existing) {
    const now = new Date();
    const day = String(now.getUTCFullYear()) +
      String(now.getUTCMonth() + 1).padStart(2, '0') +
      String(now.getUTCDate()).padStart(2, '0');

    const alphabet = '0123456789ABCDEF';
    for (let attempt = 0; attempt < 20; attempt++) {
      let suffix = '';
      if (window.crypto && window.crypto.getRandomValues) {
        const bytes = new Uint8Array(6);
        window.crypto.getRandomValues(bytes);
        for (let i = 0; i < bytes.length; i++) suffix += alphabet.charAt(bytes[i] % 16);
      } else {
        for (let i = 0; i < 6; i++) suffix += alphabet.charAt(Math.floor(Math.random() * 16));
      }
      const id = 'CAF-' + day + '-' + suffix;
      const taken = existing.some(function (order) {
        return order.order_id === id;
      });
      if (!taken) return id;
    }
    return 'CAF-' + day + '-' + String(Date.now()).slice(-6);
  }

  function isValidEmail(email) {
    if (email.indexOf('..') !== -1) return false;
    return /^[^\s@]+@[^\s@]+\.[A-Za-z0-9-]{2,}$/.test(email);
  }

  /** Check the posted order and build the saved order using menu prices only. */
  function buildOrder(payload, existingOrders) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { error: 'Request body must be a JSON object.' };
    }

    /* ---- customer ---- */
    const customer = payload.customer;
    if (!customer || typeof customer !== 'object' || Array.isArray(customer)) {
      return { error: 'Customer details are required.' };
    }
    if (typeof customer.name !== 'string') return { error: 'Please enter your name.' };
    const name = customer.name.trim();
    if (name.length < 2 || name.length > 80) return { error: 'Name must be between 2 and 80 characters.' };

    if (typeof customer.email !== 'string') return { error: 'Please enter your email address.' };
    const email = customer.email.trim();
    if (email.length < 3 || email.length > 119) return { error: 'Please enter a valid email address.' };
    if (!isValidEmail(email)) return { error: 'Please enter a valid email address (for example, name@example.com).' };

    if (typeof customer.phone !== 'string') return { error: 'Please enter your phone number.' };
    const phone = customer.phone.trim();
    if (phone.length < 10 || phone.length > 19 || !/^[0-9 +-]+$/.test(phone)) {
      return { error: 'Phone number must contain 10 to 15 digits.' };
    }
    const digits = phone.replace(/[^0-9]/g, '').length;
    if (digits < 10 || digits > 15) return { error: 'Phone number must contain 10 to 15 digits.' };

    /* ---- fulfilment ---- */
    const fulfillment = payload.fulfillment;
    if (fulfillment !== 'takeaway' && fulfillment !== 'dine-in') {
      return { error: 'Fulfilment must be either takeaway or dine-in.' };
    }

    /* ---- notes ---- */
    let notes = '';
    if (payload.notes !== undefined && payload.notes !== null) {
      if (typeof payload.notes !== 'string') return { error: 'Special instructions must be text.' };
      if (payload.notes.length > 300) return { error: 'Special instructions must be 300 characters or fewer.' };
      notes = payload.notes;
    }

    /* ---- items ---- */
    const items = payload.items;
    if (!Array.isArray(items)) return { error: 'Your order must include a list of items.' };
    if (items.length === 0) return { error: 'Your cart is empty. Add at least one drink.' };
    if (items.length > MAX_ORDER_ITEMS) return { error: 'An order can contain at most ' + MAX_ORDER_ITEMS + ' items.' };

    const lines = [];
    let totalUnits = 0;
    let subtotal = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const number = i + 1;

      if (!item || typeof item !== 'object' || Array.isArray(item)) return { error: 'Item ' + number + ' is not valid.' };
      if (!Number.isInteger(item.product_id) || item.product_id < 1) {
        return { error: 'Item ' + number + ' needs a valid product_id.' };
      }
      if (typeof item.size !== 'string' || SIZES.indexOf(item.size) === -1) {
        return { error: 'Item ' + number + ' needs a size of regular, medium or large.' };
      }
      if (item.temperature !== 'hot' && item.temperature !== 'cold') {
        return { error: 'Item ' + number + ' must be either hot or cold.' };
      }
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) {
        return { error: 'Item ' + number + ' quantity must be between 1 and 20.' };
      }
      totalUnits += item.quantity;
      if (totalUnits > MAX_TOTAL_DRINKS) return { error: 'An order can contain at most 50 drinks in total.' };

      const product = findProduct(item.product_id);
      if (!product) return { error: 'Item ' + number + ': product ' + item.product_id + ' was not found.' };

      const size = product.sizes.find(function (entry) {
        return entry.code === item.size;
      });
      if (!size) return { error: 'Item ' + number + ': That size is not available for ' + product.name + '.' };

      if (product.temperatures.indexOf(item.temperature) === -1) {
        const suggestion = item.temperature === 'hot'
          ? product.name + ' is not available hot. Try it cold.'
          : product.name + ' is not available cold. Try it hot.';
        return { error: 'Item ' + number + ': ' + suggestion };
      }

      const lineTotal = size.price * item.quantity;
      subtotal += lineTotal;
      lines.push({
        product_id: product.id,
        name: product.name,
        size: item.size,
        size_label: size.label,
        temperature: item.temperature,
        quantity: item.quantity,
        unit_price: size.price,
        line_total: lineTotal,
        image: product.image
      });
    }

    return {
      order: {
        order_id: makeOrderId(existingOrders),
        status: 'confirmed',
        fulfillment: fulfillment,
        notes: notes,
        customer: { name: name, email: email, phone: phone },
        items: lines,
        subtotal: subtotal,
        total: subtotal,
        currency: 'INR',
        created_at: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
      }
    };
  }

  /* ---------- Tiny API router (same paths and JSON as the C backend) ---------- */

  async function handleApi(request) {
    const url = new URL(request.url, window.location.href);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = String(request.method || 'GET').toUpperCase();

    // Allow the site to live in a sub-folder such as /caffeine/.
    const marker = path.indexOf('/api');
    const apiPath = marker >= 0 ? path.slice(marker) : path;

    if (apiPath === '/api/health') {
      if (method !== 'GET') return fail(405, 'Method not allowed for this endpoint.');
      return jsonResponse(200, {
        success: true,
        service: 'caffeine',
        status: 'ok',
        mode: 'static-demo',
        time: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
      });
    }

    if (apiPath === '/api/products') {
      if (method !== 'GET') return fail(405, 'Method not allowed for this endpoint.');
      return listProducts(url.searchParams);
    }

    const productMatch = /^\/api\/products\/([^/]+)$/.exec(apiPath);
    if (productMatch) {
      if (method !== 'GET') return fail(405, 'Method not allowed for this endpoint.');
      const rawId = decodeURIComponent(productMatch[1]);
      const product = /^[0-9]+$/.test(rawId) ? findProduct(Number(rawId)) : null;
      if (!product) return fail(404, 'Product not found.');
      return jsonResponse(200, { success: true, product: product });
    }

    if (apiPath === '/api/orders') {
      const orders = readOrders();
      if (method === 'GET') {
        return jsonResponse(200, { success: true, count: orders.length, orders: orders });
      }
      if (method === 'POST') {
        let payload;
        try {
          payload = JSON.parse(await request.text());
        } catch (error) {
          return fail(400, 'Request body must be valid JSON.');
        }
        const result = buildOrder(payload, orders);
        if (result.error) return fail(400, result.error);
        orders.unshift(result.order);
        writeOrders(orders);
        return jsonResponse(201, {
          success: true,
          message: 'Order placed successfully',
          order: result.order
        });
      }
      return fail(405, 'Method not allowed for this endpoint.');
    }

    return fail(404, 'API endpoint not found.');
  }

  /* ---------- Intercept API calls; let everything else use the real network ---------- */

  const realFetch = window.fetch ? window.fetch.bind(window) : null;

  window.fetch = function (input, init) {
    const rawUrl = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    let url = null;
    try {
      url = new URL(rawUrl, window.location.href);
    } catch (error) {
      url = null;
    }

    if (url && /(^|\/)api(\/|$)/.test(url.pathname)) {
      let request;
      try {
        request = new Request(url.href, init || {});
      } catch (error) {
        request = { url: url.href, method: (init && init.method) || 'GET', text: function () { return Promise.resolve(''); } };
      }
      return handleApi(request).catch(function () {
        return fail(500, 'Something went wrong in the public preview. Please try again.');
      });
    }

    if (realFetch) return realFetch(input, init);
    return Promise.reject(new Error('fetch is not available in this browser.'));
  };

  /* ---------- Honest notice at the top of every page ---------- */

  function addPreviewBanner() {
    if (!document.body || document.getElementById('static-demo-bar')) return;
    const bar = document.createElement('div');
    bar.id = 'static-demo-bar';
    bar.setAttribute('role', 'note');
    bar.innerHTML =
      '<strong>Public preview</strong> &middot; This online copy runs without Caffeine\'s C server, ' +
      'so demo orders are saved in <em>your browser only</em>.';
    bar.style.cssText =
      'background:#2c1b12;color:#f3e8d5;font-family:Lora,Georgia,serif;font-size:12.5px;' +
      'line-height:1.5;text-align:center;padding:8px 16px;letter-spacing:.01em;';
    document.body.insertBefore(bar, document.body.firstChild);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addPreviewBanner);
  } else {
    addPreviewBanner();
  }

  /* Expose a few helpers so tests and the browser console can inspect them. */
  window.Caffeine.preview = {
    key: ORDERS_KEY,
    getOrders: readOrders,
    clearOrders: function () {
      try {
        window.localStorage.removeItem(ORDERS_KEY);
      } catch (error) {
        /* nothing to clear */
      }
    }
  };
})();
