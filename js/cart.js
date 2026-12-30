/* ==========================================================================
   Caffeine — cart.js
   Shows the bag, lets customers change quantities or remove items, and
   runs the demonstration checkout.

   Important: the browser only sends product IDs, chosen options and
   quantities to POST /api/orders. The C backend looks up every real price
   in SQLite, checks the limits, calculates the total and saves the order.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = window.Caffeine;
  const api = Caffeine.api;
  const store = Caffeine.store;
  const cards = Caffeine.cards;
  const ui = Caffeine.ui;
  const utils = Caffeine.utils;
  const escapeHtml = utils.escapeHtml;
  const formatINR = utils.formatINR;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  // True only in the GitHub Pages public preview (js/static-demo.js sets it):
  // there the order is priced in the browser instead of by the C backend.
  const isPublicPreview = !!(Caffeine && Caffeine.staticDemo);

  const ICONS = {
    trash:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    info:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    arrow:
      '<svg class="btn__arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  function formatTemperature(value) {
    return utils.temperatureLabel(value);
  }

  function formatOrderDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value || 'Just now';
    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  function init() {
    const emptyEl = document.getElementById('cart-empty');
    const filledEl = document.getElementById('cart-filled');
    const confirmationEl = document.getElementById('order-confirmation');
    const listEl = document.getElementById('cart-list');
    const form = document.getElementById('checkout-form');
    const checkoutEl = document.getElementById('checkout');
    if (!emptyEl || !filledEl || !confirmationEl || !listEl || !form) return;

    const lineCountEl = document.getElementById('cart-line-count');
    const summarySubtotal = document.getElementById('summary-subtotal');
    const summaryTotal = document.getElementById('summary-total');
    const submitBtn = document.getElementById('place-order-btn');
    const submitLabel = submitBtn ? submitBtn.querySelector('.btn__label') : null;
    const submitAmount = submitBtn ? submitBtn.querySelector('.btn__amount') : null;
    const formAlert = document.getElementById('checkout-error');

    /* ==================================================================
       Rendering the bag
       ================================================================== */

    function cartItemHTML(item) {
      const name = escapeHtml(item.name);
      const key = escapeHtml(item.key);
      const href = 'product.html?id=' + item.productId;
      const meta = escapeHtml(item.sizeLabel) + ' \u00B7 ' + escapeHtml(formatTemperature(item.temperature));
      const atMinimum = item.quantity <= 1;
      const atMaximum = item.quantity >= store.MAX_LINE_QUANTITY;

      return (
        '<li class="cart-item" data-key="' + key + '">' +
          '<a class="cart-item__media" href="' + href + '" aria-label="View ' + name + '">' +
            '<img src="' + escapeHtml(item.image) + '" alt="' + name + ' coffee" width="112" height="118" loading="lazy">' +
          '</a>' +
          '<div class="cart-item__info">' +
            '<div class="cart-item__top">' +
              '<h3 class="cart-item__name"><a href="' + href + '">' + name + '</a></h3>' +
              '<button type="button" class="remove-btn" data-action="remove" data-key="' + key + '"' +
                ' aria-label="Remove ' + name + ' from bag" title="Remove from bag">' + ICONS.trash + '</button>' +
            '</div>' +
            '<p class="cart-item__meta">' + meta + '</p>' +
            '<p class="cart-item__unit">' + formatINR(item.unitPrice) + ' each</p>' +
            '<div class="cart-item__bottom">' +
              '<div class="qty-stepper qty-stepper--sm" role="group" aria-label="Quantity for ' + name + '">' +
                '<button type="button" data-action="decrease" data-key="' + key + '"' +
                  ' aria-label="Decrease quantity of ' + name + '"' + (atMinimum ? ' disabled' : '') + '>\u2212</button>' +
                '<output aria-live="polite">' + item.quantity + '</output>' +
                '<button type="button" data-action="increase" data-key="' + key + '"' +
                  ' aria-label="Increase quantity of ' + name + '"' + (atMaximum ? ' disabled' : '') + '>+</button>' +
              '</div>' +
              '<strong class="cart-item__total">' + formatINR(item.unitPrice * item.quantity) + '</strong>' +
            '</div>' +
          '</div>' +
        '</li>'
      );
    }

    function updateSummary() {
      const cart = store.getCart();
      const totals = store.getCartTotals();

      if (lineCountEl) {
        lineCountEl.textContent = '(' + totals.units + (totals.units === 1 ? ' cup' : ' cups') + ')';
      }
      if (summarySubtotal) summarySubtotal.textContent = formatINR(totals.subtotal);
      if (summaryTotal) summaryTotal.textContent = formatINR(totals.subtotal);
      if (submitAmount) submitAmount.textContent = '\u00B7 ' + formatINR(totals.subtotal);

      return cart;
    }

    function renderCart() {
      const cart = updateSummary();
      confirmationEl.hidden = true;

      if (!cart.length) {
        filledEl.hidden = true;
        emptyEl.hidden = false;
        return;
      }

      listEl.innerHTML = cart.map(cartItemHTML).join('');
      emptyEl.hidden = true;
      filledEl.hidden = false;
    }

    /* ==================================================================
       Changing quantities / removing items
       ================================================================== */

    function findActionButton(key, action) {
      return utils.qsa('[data-action]', listEl).find(function (button) {
        return button.getAttribute('data-key') === key && button.getAttribute('data-action') === action;
      });
    }

    /** After a re-render, put keyboard/click focus back on a sensible button. */
    function restoreFocus(key, preferredAction) {
      const preferred = findActionButton(key, preferredAction);
      if (preferred && !preferred.disabled) {
        preferred.focus();
        return;
      }
      const otherAction = preferredAction === 'increase' ? 'decrease' : 'increase';
      const other = findActionButton(key, otherAction);
      if (other && !other.disabled) {
        other.focus();
        return;
      }
      const remove = findActionButton(key, 'remove');
      if (remove) remove.focus();
    }

    listEl.addEventListener('click', function (event) {
      const button = event.target.closest('[data-action]');
      if (!button) return;

      const action = button.getAttribute('data-action');
      const key = button.getAttribute('data-key');
      const item = store.getCart().find(function (entry) {
        return entry.key === key;
      });
      if (!item) return;

      if (action === 'remove') {
        store.removeFromCart(key);
        ui.toast('Removed ' + item.name + ' from your bag.');
        return;
      }

      if (action === 'increase' || action === 'decrease') {
        const delta = action === 'increase' ? 1 : -1;
        const result = store.updateCartQuantity(key, item.quantity + delta);
        if (result.ok) {
          restoreFocus(key, action);
        } else {
          ui.toast(result.message, 'error');
        }
      }
    });

    /* ==================================================================
       Checkout form
       ================================================================== */

    const fieldMap = {
      name: 'customer-name',
      email: 'customer-email',
      phone: 'customer-phone',
      notes: 'order-notes'
    };

    function setFieldError(fieldName, message) {
      const errorEl = form.querySelector('[data-error-for="' + fieldName + '"]');
      if (errorEl) {
        errorEl.textContent = message || '';
        errorEl.hidden = !message;
      }
      const inputId = fieldMap[fieldName];
      const input = inputId ? document.getElementById(inputId) : null;
      if (input) {
        if (message) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    }

    function clearFormFeedback() {
      ['name', 'email', 'phone', 'fulfillment', 'notes'].forEach(function (fieldName) {
        setFieldError(fieldName, '');
      });
      if (formAlert) {
        formAlert.textContent = '';
        formAlert.hidden = true;
      }
    }

    function showFormAlert(message) {
      if (!formAlert) return;
      formAlert.textContent = message;
      formAlert.hidden = !message;
    }

    function setSubmitting(isSubmitting) {
      if (!submitBtn) return;
      submitBtn.disabled = isSubmitting;
      submitBtn.classList.toggle('is-loading', isSubmitting);
      form.setAttribute('aria-busy', String(isSubmitting));
      if (submitLabel) submitLabel.textContent = isSubmitting ? 'Placing your order\u2026' : 'Place Demo Order';
    }

    /** Validate every field and return a clean payload, or null if invalid. */
    function readAndValidateForm() {
      clearFormFeedback();

      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const phone = form.elements.phone.value.trim();
      const notes = form.elements.notes.value.trim();
      const checkedFulfilment = form.querySelector('input[name="fulfillment"]:checked');
      const fulfillment = checkedFulfilment ? checkedFulfilment.value : '';
      const digits = phone.replace(/[\s+-]/g, '');

      let firstInvalid = null;
      function fail(fieldName, message, focusTarget) {
        setFieldError(fieldName, message);
        if (!firstInvalid) firstInvalid = focusTarget;
      }

      if (name.length < 2 || name.length > 80) {
        fail('name', 'Please enter your full name (2 to 80 characters).', form.elements.name);
      }
      if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
        fail('email', 'Please enter a valid email address, like you@example.com.', form.elements.email);
      }
      if (!/^\d{10,15}$/.test(digits)) {
        fail('phone', 'Please enter a phone number with 10 to 15 digits.', form.elements.phone);
      }
      if (fulfillment !== 'takeaway' && fulfillment !== 'dine-in') {
        fail('fulfillment', 'Please choose takeaway or dine-in.', form.querySelector('input[name="fulfillment"]'));
      }
      if (notes.length > 300) {
        fail('notes', 'Notes can be up to 300 characters long.', form.elements.notes);
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return null;
      }

      const cart = store.getCart();
      if (!cart.length) {
        showFormAlert('Your bag is empty. Add a coffee before placing a demo order.');
        return null;
      }

      // Only IDs, options and quantities are sent. No prices or totals are sent.
      return {
        customer: { name: name, email: email, phone: phone },
        fulfillment: fulfillment,
        notes: notes,
        items: cart.map(function (item) {
          return {
            product_id: item.productId,
            size: item.size,
            temperature: item.temperature,
            quantity: item.quantity
          };
        })
      };
    }

    /* ==================================================================
       Order confirmation
       ================================================================== */

    function showConfirmation(order) {
      const items = Array.isArray(order.items) ? order.items : [];
      const itemCount = items.reduce(function (sum, item) {
        return sum + Number(item.quantity || 0);
      }, 0);
      const firstName = String(order.customer && order.customer.name ? order.customer.name : 'Friend')
        .trim()
        .split(/\s+/)[0];
      const fulfillmentText = order.fulfillment === 'dine-in' ? 'Dine-in' : 'Takeaway';

      const itemsHTML = items
        .map(function (item) {
          return (
            '<li class="confirmation__item">' +
              '<span>' + Number(item.quantity) + ' \u00D7 ' + escapeHtml(item.name) +
                '<small>' + escapeHtml(item.size_label) + ' \u00B7 ' + escapeHtml(formatTemperature(item.temperature)) +
                ' \u00B7 ' + formatINR(item.unit_price) + ' each</small>' +
              '</span>' +
              '<strong>' + formatINR(item.line_total) + '</strong>' +
            '</li>'
          );
        })
        .join('');

      confirmationEl.innerHTML =
        '<div class="confirmation__icon">' + ICONS.check + '</div>' +
        '<span class="eyebrow eyebrow--plain">Demo order confirmed</span>' +
        '<h2>Thank you, ' + escapeHtml(firstName) + '!</h2>' +
        '<p class="confirmation__id"><span>Order ID</span><strong>' + escapeHtml(order.order_id) + '</strong></p>' +
        '<p class="confirmation__text">' +
          (isPublicPreview
            ? 'Your order was checked and priced in this browser by the public preview. It is saved on this device only.'
            : 'Your order was checked, priced and saved by the Caffeine C backend. Keep this order ID for your records.') +
          '</p>' +
        '<div class="confirmation__meta">' +
          '<div><span>Customer</span><strong>' + escapeHtml(order.customer.name) + '</strong></div>' +
          '<div><span>Fulfilment</span><strong>' + escapeHtml(fulfillmentText) + '</strong></div>' +
          '<div><span>Placed</span><strong>' + escapeHtml(formatOrderDate(order.created_at)) + '</strong></div>' +
        '</div>' +
        '<ul class="confirmation__items" aria-label="Items in this order">' + itemsHTML + '</ul>' +
        '<div class="confirmation__total"><span>Demo total \u00B7 ' + itemCount + (itemCount === 1 ? ' cup' : ' cups') +
          '</span><strong>' + formatINR(order.total) + '</strong></div>' +
        '<div class="notice">' + ICONS.info +
          '<p><strong>This is a demonstration order.</strong> No payment was collected and no real coffee is being prepared. ' +
          (isPublicPreview
            ? 'The order is stored only in this browser, not on a server.</p>'
            : 'The order is stored only in this project\'s local demo database.</p>') +
        '</div>' +
        '<div class="confirmation__actions">' +
          '<a class="btn btn--dark" href="shop.html">Order Again' + ICONS.arrow + '</a>' +
          '<a class="btn btn--outline" href="index.html">Back to Home</a>' +
        '</div>';

      emptyEl.hidden = true;
      filledEl.hidden = true;
      confirmationEl.hidden = false;
      confirmationEl.setAttribute('tabindex', '-1');
      confirmationEl.focus({ preventScroll: true });
      confirmationEl.scrollIntoView({
        behavior: Caffeine.prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
      });
      document.title = 'Order Confirmed | Caffeine';
    }

    form.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (submitBtn && submitBtn.disabled) return;

      const payload = readAndValidateForm();
      if (!payload) return;

      setSubmitting(true);
      try {
        const order = await api.placeOrder(payload);
        store.clearCart(); // saved order replaces the bag
        showConfirmation(order);
      } catch (error) {
        showFormAlert(error.message);
      } finally {
        setSubmitting(false);
      }
    });

    /* ==================================================================
       Demo customer details (Sign In) pre-fill
       ================================================================== */

    function prefillCustomer() {
      const customer = store.getCustomer();
      if (!customer) return;
      if (form.elements.name && !form.elements.name.value.trim()) {
        form.elements.name.value = customer.name;
        setFieldError('name', '');
      }
      if (form.elements.email && !form.elements.email.value.trim()) {
        form.elements.email.value = customer.email;
        setFieldError('email', '');
      }
      if (form.elements.phone && !form.elements.phone.value.trim()) {
        form.elements.phone.value = customer.phone;
        setFieldError('phone', '');
      }
    }

    /* ==================================================================
       Buy Now / checkout shortcut
       ================================================================== */

    function focusCheckoutIfRequested() {
      const params = new URLSearchParams(window.location.search);
      const wantsCheckout = params.get('checkout') === '1' || params.get('buy') === '1';
      if (!wantsCheckout || filledEl.hidden) return;

      // Remove the shortcut from the address bar so refreshing is clean.
      try {
        window.history.replaceState(null, '', window.location.pathname);
      } catch (error) {
        /* ignore */
      }

      window.setTimeout(function () {
        if (checkoutEl) {
          checkoutEl.scrollIntoView({
            behavior: Caffeine.prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start'
          });
        }
        const firstEmpty = ['customer-name', 'customer-email', 'customer-phone']
          .map(function (id) {
            return document.getElementById(id);
          })
          .find(function (input) {
            return input && !input.value.trim();
          });
        const target = firstEmpty || document.getElementById('customer-name');
        if (target) target.focus({ preventScroll: true });
      }, 260);
    }

    /* ==================================================================
       Events + start
       ================================================================== */

    window.addEventListener('caffeine:cart-changed', renderCart);
    window.addEventListener('caffeine:customer-changed', prefillCustomer);

    prefillCustomer();
    renderCart();
    focusCheckoutIfRequested();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
