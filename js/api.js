/* ==========================================================================
   Caffeine — api.js
   The only file that talks to the C backend over HTTP.
   Each function returns a Promise with the useful part of the JSON response.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = (window.Caffeine = window.Caffeine || {});

  const NETWORK_MESSAGE =
    'We could not reach the Caffeine server. Make sure caffeine.exe is running, then try again.';

  /**
   * Send one request and turn errors into friendly Error objects.
   * - `error.status` holds the HTTP status code (when there was a response).
   * - `error.isNetworkError` is true when the server could not be reached.
   */
  async function request(path, options) {
    const settings = Object.assign({ method: 'GET' }, options || {});
    const headers = Object.assign({ Accept: 'application/json' }, settings.headers || {});
    if (settings.body) {
      headers['Content-Type'] = 'application/json';
    }

    let response;
    try {
      response = await fetch(path, {
        method: settings.method,
        headers: headers,
        body: settings.body
      });
    } catch (networkError) {
      const error = new Error(NETWORK_MESSAGE);
      error.isNetworkError = true;
      throw error;
    }

    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (parseError) {
      data = null;
    }

    if (!response.ok) {
      const message =
        data && typeof data.error === 'string'
          ? data.error
          : 'The request failed (HTTP ' + response.status + '). Please try again.';
      const error = new Error(message);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    if (data === null) {
      const error = new Error('The server sent an unexpected response.');
      error.status = response.status;
      throw error;
    }

    return data;
  }

  /**
   * GET /api/products
   * filters: { category?, search?, featured? } — all optional.
   */
  async function getProducts(filters) {
    const options = filters || {};
    const params = new URLSearchParams();
    if (options.category) params.set('category', options.category);
    if (options.search) params.set('search', options.search);
    if (options.featured) params.set('featured', '1');
    const query = params.toString();
    const data = await request('/api/products' + (query ? '?' + query : ''));
    return Array.isArray(data.products) ? data.products : [];
  }

  /** GET /api/products/:id */
  async function getProduct(id) {
    const data = await request('/api/products/' + encodeURIComponent(String(id)));
    return data.product;
  }

  /** GET /api/orders (used by the demo; newest orders are returned first). */
  async function getOrders() {
    const data = await request('/api/orders');
    return { orders: Array.isArray(data.orders) ? data.orders : [], count: data.count || 0 };
  }

  /**
   * POST /api/orders
   * `payload` contains only customer details, options, quantities and product IDs.
   * The C server ignores any price fields and calculates the real total itself.
   */
  async function placeOrder(payload) {
    const data = await request('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return data.order;
  }

  Caffeine.api = {
    request: request,
    getProducts: getProducts,
    getProduct: getProduct,
    getOrders: getOrders,
    placeOrder: placeOrder
  };
})();
