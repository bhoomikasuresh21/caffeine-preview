/* ==========================================================================
   Caffeine — store.js
   Browser-side memory for the bag (cart), favourites and demo customer.
   Everything is kept in localStorage so it survives a page refresh.
   Note: the bag is only a convenient preview. The C backend checks every
   item, looks up real prices and calculates the final total when ordering.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = (window.Caffeine = window.Caffeine || {});

  const KEYS = {
    cart: 'caffeine.cart.v1',
    favourites: 'caffeine.favourites.v1',
    customer: 'caffeine.customer.v1'
  };

  const MAX_LINE_QUANTITY = 20; // same limit as the backend
  const MAX_TOTAL_UNITS = 50; // same limit as the backend
  const VALID_SIZES = ['regular', 'medium', 'large'];
  const VALID_TEMPERATURES = ['hot', 'cold'];

  /** Read JSON from localStorage without crashing if storage is unavailable. */
  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  /** Write JSON to localStorage; returns false if the browser blocks storage. */
  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  /** Tell the rest of the page that something changed. */
  function announce(eventName) {
    window.dispatchEvent(new CustomEvent(eventName));
  }

  function makeKey(productId, size, temperature) {
    return productId + '|' + size + '|' + temperature;
  }

  function totalUnits(items) {
    return items.reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
  }

  /** Drop anything malformed that may have been left in storage. */
  function sanitizeCart(value) {
    if (!Array.isArray(value)) return [];
    return value
      .filter(function (item) {
        return (
          item &&
          Number.isInteger(Number(item.productId)) &&
          Number(item.productId) > 0 &&
          VALID_SIZES.indexOf(item.size) !== -1 &&
          VALID_TEMPERATURES.indexOf(item.temperature) !== -1 &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) >= 1 &&
          Number(item.quantity) <= MAX_LINE_QUANTITY &&
          Number.isFinite(Number(item.unitPrice)) &&
          Number(item.unitPrice) >= 0
        );
      })
      .map(function (item) {
        const productId = Number(item.productId);
        const quantity = Math.min(MAX_LINE_QUANTITY, Number(item.quantity));
        return {
          key: makeKey(productId, item.size, item.temperature),
          productId: productId,
          name: String(item.name || 'Coffee'),
          image: String(item.image || ''),
          size: item.size,
          sizeLabel: String(item.sizeLabel || item.size),
          temperature: item.temperature,
          quantity: quantity,
          unitPrice: Math.round(Number(item.unitPrice))
        };
      });
  }

  function getCart() {
    return sanitizeCart(readJson(KEYS.cart, []));
  }

  function saveCart(items) {
    writeJson(KEYS.cart, items);
    announce('caffeine:cart-changed');
  }

  /**
   * Add a coffee (with chosen size, temperature and quantity) to the bag.
   * Returns { ok, message } so callers can show a helpful toast.
   */
  function addToCart(product, options) {
    const choice = options || {};
    if (!product || !Number.isInteger(product.id)) {
      return { ok: false, message: 'That coffee is not available right now.' };
    }

    const sizes = Array.isArray(product.sizes) ? product.sizes : [];
    const sizeCode = choice.size || 'regular';
    const size = sizes.find(function (entry) {
      return entry.code === sizeCode;
    });
    if (!size) {
      return { ok: false, message: 'Please choose an available size first.' };
    }

    const temperatures = Array.isArray(product.temperatures) ? product.temperatures : [];
    const temperature = choice.temperature || temperatures[0] || 'hot';
    if (temperatures.indexOf(temperature) === -1) {
      return { ok: false, message: 'That temperature is not available for this coffee.' };
    }

    let quantity = Number.isInteger(choice.quantity) ? choice.quantity : 1;
    if (quantity < 1) quantity = 1;
    quantity = Math.min(quantity, MAX_LINE_QUANTITY);

    const cart = getCart();
    const key = makeKey(product.id, sizeCode, temperature);
    const existing = cart.find(function (item) {
      return item.key === key;
    });

    const unitsWithoutThisLine = totalUnits(cart) - (existing ? existing.quantity : 0);
    const allowed = Math.min(MAX_LINE_QUANTITY, MAX_TOTAL_UNITS - unitsWithoutThisLine);

    if (allowed <= 0) {
      return { ok: false, message: 'A single demo order can hold up to 50 cups.' };
    }
    if (unitsWithoutThisLine + quantity > MAX_TOTAL_UNITS) {
      return { ok: false, message: 'A single demo order can hold up to 50 cups.' };
    }

    if (existing) {
      const nextQuantity = Math.min(existing.quantity + quantity, allowed);
      if (nextQuantity === existing.quantity) {
        return {
          ok: false,
          message: 'You already have the maximum of ' + MAX_LINE_QUANTITY + ' of this coffee in your bag.'
        };
      }
      existing.quantity = nextQuantity;
      existing.name = product.name;
      existing.image = product.image;
      existing.sizeLabel = size.label;
      existing.unitPrice = Number(size.price);
      saveCart(cart);
      return { ok: true, message: product.name + ' quantity updated to ' + nextQuantity + '.' };
    }

    const finalQuantity = Math.min(quantity, allowed);
    cart.push({
      key: key,
      productId: product.id,
      name: product.name,
      image: product.image,
      size: sizeCode,
      sizeLabel: size.label,
      temperature: temperature,
      quantity: finalQuantity,
      unitPrice: Number(size.price)
    });
    saveCart(cart);
    return { ok: true, message: 'Added ' + finalQuantity + ' \u00D7 ' + product.name + ' to your bag.' };
  }

  /** Change the quantity of one line. Returns { ok, message? }. */
  function updateCartQuantity(key, quantity) {
    const cart = getCart();
    const item = cart.find(function (entry) {
      return entry.key === key;
    });
    if (!item) {
      return { ok: false, message: 'That item is no longer in your bag.' };
    }

    const requested = Math.trunc(Number(quantity));
    if (!Number.isFinite(requested) || requested < 1) {
      return { ok: false, message: 'Quantity must be at least 1.' };
    }
    if (requested > MAX_LINE_QUANTITY) {
      return { ok: false, message: 'You can order up to ' + MAX_LINE_QUANTITY + ' of this coffee per line.' };
    }
    const otherUnits = totalUnits(cart) - item.quantity;
    if (otherUnits + requested > MAX_TOTAL_UNITS) {
      return { ok: false, message: 'A single demo order can hold up to 50 cups.' };
    }

    item.quantity = requested;
    saveCart(cart);
    return { ok: true };
  }

  function removeFromCart(key) {
    const cart = getCart().filter(function (item) {
      return item.key !== key;
    });
    saveCart(cart);
  }

  function clearCart() {
    saveCart([]);
  }

  /** { subtotal, units } — a preview only; the server recalculates on order. */
  function getCartTotals() {
    const cart = getCart();
    return {
      subtotal: cart.reduce(function (sum, item) {
        return sum + item.unitPrice * item.quantity;
      }, 0),
      units: totalUnits(cart)
    };
  }

  /* ---------- Favourites ---------- */

  function getFavourites() {
    const saved = readJson(KEYS.favourites, []);
    if (!Array.isArray(saved)) return [];
    return saved.filter(function (id) {
      return Number.isInteger(id) && id > 0;
    });
  }

  function isFavourite(productId) {
    return getFavourites().indexOf(Number(productId)) !== -1;
  }

  function toggleFavourite(productId) {
    const id = Number(productId);
    let favourites = getFavourites();
    if (favourites.indexOf(id) === -1) {
      favourites.push(id);
    } else {
      favourites = favourites.filter(function (savedId) {
        return savedId !== id;
      });
    }
    writeJson(KEYS.favourites, favourites);
    announce('caffeine:favourites-changed');
    return favourites.indexOf(id) !== -1;
  }

  /* ---------- Demo customer (Sign In) ---------- */

  function getCustomer() {
    const saved = readJson(KEYS.customer, null);
    if (!saved || typeof saved !== 'object') return null;
    if (typeof saved.name !== 'string' || typeof saved.email !== 'string' || typeof saved.phone !== 'string') {
      return null;
    }
    return { name: saved.name, email: saved.email, phone: saved.phone };
  }

  function saveCustomer(customer) {
    const clean = {
      name: String(customer.name || '').trim(),
      email: String(customer.email || '').trim(),
      phone: String(customer.phone || '').trim()
    };
    writeJson(KEYS.customer, clean);
    announce('caffeine:customer-changed');
    return clean;
  }

  function clearCustomer() {
    try {
      window.localStorage.removeItem(KEYS.customer);
    } catch (error) {
      /* Storage can be unavailable in private modes; nothing else to do. */
    }
    announce('caffeine:customer-changed');
  }

  Caffeine.store = {
    KEYS: KEYS,
    MAX_LINE_QUANTITY: MAX_LINE_QUANTITY,
    MAX_TOTAL_UNITS: MAX_TOTAL_UNITS,
    getCart: getCart,
    addToCart: addToCart,
    updateCartQuantity: updateCartQuantity,
    removeFromCart: removeFromCart,
    clearCart: clearCart,
    getCartTotals: getCartTotals,
    getFavourites: getFavourites,
    isFavourite: isFavourite,
    toggleFavourite: toggleFavourite,
    getCustomer: getCustomer,
    saveCustomer: saveCustomer,
    clearCustomer: clearCustomer
  };
})();
