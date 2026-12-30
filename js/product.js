/* ==========================================================================
   Caffeine — product.js
   Loads one coffee from GET /api/products/:id and powers the product detail
   page: size + temperature options, quantity stepper, live total,
   favourite heart, Add to Cart and Buy Now.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = window.Caffeine;
  const api = Caffeine.api;
  const store = Caffeine.store;
  const cards = Caffeine.cards;
  const ui = Caffeine.ui;
  const utils = Caffeine.utils;

  const MAX_QUANTITY = 20;
  const STAR = cards.ICONS.star;
  const STAR_ROW = STAR + STAR + STAR + STAR + STAR;

  let product = null;
  let selectedSize = null;
  let selectedTemperature = null;
  let quantity = 1;

  function formatTemperature(value) {
    return utils.temperatureLabel(value);
  }

  function init() {
    const skeleton = document.getElementById('product-skeleton');
    const content = document.getElementById('product-content');
    const errorBox = document.getElementById('product-error');
    if (!skeleton || !content || !errorBox) return;

    const image = document.getElementById('product-image');
    const category = document.getElementById('product-category');
    const name = document.getElementById('product-name');
    const favoriteBtn = document.getElementById('product-favorite');
    const stars = document.getElementById('product-stars');
    const ratingValue = document.getElementById('product-rating-value');
    const reviewCount = document.getElementById('product-reviews');
    const tags = document.getElementById('product-tags');
    const description = document.getElementById('product-description');
    const roastFact = document.getElementById('product-roast');
    const originFact = document.getElementById('product-origin');
    const servedFact = document.getElementById('product-served');
    const sizeOptions = document.getElementById('size-options');
    const temperatureOptions = document.getElementById('temperature-options');
    const temperatureLabelEl = document.getElementById('temperature-label');
    const temperatureHint = document.getElementById('temperature-hint');
    const qtyValue = document.getElementById('qty-value');
    const qtyDecrease = document.getElementById('qty-decrease');
    const qtyIncrease = document.getElementById('qty-increase');
    const totalEl = document.getElementById('product-total');
    const breakdown = document.getElementById('total-breakdown');
    const addToCartBtn = document.getElementById('add-to-cart');
    const buyNowBtn = document.getElementById('buy-now');

    const params = new URLSearchParams(window.location.search);
    const idParam = (params.get('id') || '').trim();

    /* ---------- Error handling ---------- */

    function showError(title, text, canRetry) {
      skeleton.hidden = true;
      content.hidden = true;
      errorBox.hidden = false;
      errorBox.innerHTML = cards.statePanelHTML({
        title: title,
        text: text,
        actionLabel: 'Browse the shop',
        actionHref: 'shop.html'
      });
      if (canRetry) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn--outline';
        retry.setAttribute('data-product-retry', '');
        retry.textContent = 'Try again';
        errorBox.querySelector('.state-panel').appendChild(retry);
      }
    }

    errorBox.addEventListener('click', function (event) {
      if (event.target.closest('[data-product-retry]')) {
        loadProduct();
      }
    });

    /* ---------- Loading ---------- */

    function loadProduct() {
      skeleton.hidden = false;
      content.hidden = true;
      errorBox.hidden = true;

      api
        .getProduct(idParam)
        .then(function (loaded) {
          product = loaded;
          renderProduct();
        })
        .catch(function (error) {
          if (error.status === 404) {
            showError(
              'We could not find that coffee',
              'It may have been taken off the menu. Explore the shop to discover your next favourite cup.',
              false
            );
          } else {
            showError('We could not load this coffee', error.message, true);
          }
        });
    }

    /* ---------- Rendering the loaded product ---------- */

    function renderProduct() {
      document.title = product.name + ' | Caffeine';
      image.src = product.image;
      image.alt = product.name + ' \u2014 ' + product.short_description;
      category.textContent = product.category;
      name.textContent = product.name;

      stars.innerHTML = STAR_ROW;
      stars.setAttribute('aria-label', 'Rated ' + Number(product.rating).toFixed(1) + ' out of 5');
      ratingValue.textContent = Number(product.rating).toFixed(1);
      reviewCount.textContent = '(' + product.review_count + ' reviews)';

      tags.innerHTML = (product.tags || [])
        .slice(0, 3)
        .map(function (tag) {
          return '<li>' + utils.escapeHtml(tag) + '</li>';
        })
        .join('');

      description.textContent = product.description;
      roastFact.textContent = product.roast_level || 'Medium';
      originFact.textContent = product.origin || 'India';

      const temperatures = Array.isArray(product.temperatures) ? product.temperatures : [];
      servedFact.textContent = temperatures.map(formatTemperature).join(' or ');

      favoriteBtn.setAttribute('data-favorite', String(product.id));
      favoriteBtn.setAttribute('data-favorite-name', product.name);
      ui.syncFavouriteButtons(false);

      // Pick sensible defaults, then build the option buttons.
      selectedSize = product.sizes.find(function (size) {
        return size.code === 'regular';
      }) || product.sizes[0];
      selectedTemperature = temperatures.indexOf('hot') !== -1 ? 'hot' : temperatures[0];
      quantity = 1;

      renderOptions();
      updateOptionStates();
      updateSummary();

      skeleton.hidden = true;
      errorBox.hidden = true;
      content.hidden = false;
    }

    function renderOptions() {
      sizeOptions.innerHTML = product.sizes
        .map(function (size) {
          return (
            '<button type="button" class="option-pill" role="radio" data-size="' + utils.escapeHtml(size.code) + '" aria-checked="false">' +
              '<strong>' + utils.escapeHtml(size.label) + '</strong>' +
              '<span>' + utils.formatINR(size.price) + '</span>' +
            '</button>'
          );
        })
        .join('');

      const temperatures = product.temperatures || [];
      temperatureOptions.innerHTML = temperatures
        .map(function (temp) {
          const note = temperatures.length === 1 ? 'Only option' : (temp === 'hot' ? 'Warm & cosy' : 'Chilled & refreshing');
          const singleClass = temperatures.length === 1 ? ' option-pill--single' : '';
          return (
            '<button type="button" class="option-pill' + singleClass + '" role="radio" data-temperature="' + utils.escapeHtml(temp) + '" aria-checked="false">' +
              '<strong>' + formatTemperature(temp) + '</strong>' +
              '<span>' + note + '</span>' +
            '</button>'
          );
        })
        .join('');

      temperatureLabelEl.textContent = temperatures.length > 1 ? 'Choose hot or iced' : 'Temperature';
      temperatureHint.textContent = temperatures.length > 1
        ? 'Both are made fresh to order.'
        : 'This coffee is served ' + formatTemperature(temperatures[0]).toLowerCase() + ' only.';
    }

    /** Update aria-checked / tabindex without rebuilding the buttons. */
    function updateOptionStates() {
      utils.qsa('[data-size]', sizeOptions).forEach(function (button) {
        const checked = button.getAttribute('data-size') === selectedSize.code;
        button.setAttribute('aria-checked', String(checked));
        button.setAttribute('tabindex', checked ? '0' : '-1');
      });
      utils.qsa('[data-temperature]', temperatureOptions).forEach(function (button) {
        const checked = button.getAttribute('data-temperature') === selectedTemperature;
        button.setAttribute('aria-checked', String(checked));
        button.setAttribute('tabindex', checked ? '0' : '-1');
      });
    }

    function updateSummary() {
      const unitPrice = Number(selectedSize.price);
      const total = unitPrice * quantity;
      qtyValue.textContent = String(quantity);
      qtyDecrease.disabled = quantity <= 1;
      qtyIncrease.disabled = quantity >= MAX_QUANTITY;
      totalEl.textContent = utils.formatINR(total);
      breakdown.textContent =
        quantity + ' \u00D7 ' + selectedSize.label + ' \u00B7 ' + formatTemperature(selectedTemperature);
    }

    /* ---------- Selecting size, temperature and quantity ---------- */

    sizeOptions.addEventListener('click', function (event) {
      const button = event.target.closest('[data-size]');
      if (!button || !product) return;
      const size = product.sizes.find(function (entry) {
        return entry.code === button.getAttribute('data-size');
      });
      if (!size) return;
      selectedSize = size;
      updateOptionStates();
      updateSummary();
    });

    temperatureOptions.addEventListener('click', function (event) {
      const button = event.target.closest('[data-temperature]');
      if (!button || !product) return;
      const temp = button.getAttribute('data-temperature');
      if (product.temperatures.indexOf(temp) === -1) return;
      selectedTemperature = temp;
      updateOptionStates();
      updateSummary();
    });

    /** Arrow keys move between options in a radio group (WAI-ARIA pattern). */
    function wireRadioKeyboard(container) {
      container.addEventListener('keydown', function (event) {
        const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
        if (keys.indexOf(event.key) === -1) return;
        const buttons = utils.qsa('[role="radio"]', container);
        if (!buttons.length) return;
        const currentIndex = buttons.indexOf(document.activeElement);
        if (currentIndex === -1) return;

        let nextIndex = currentIndex;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % buttons.length;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = buttons.length - 1;

        event.preventDefault();
        buttons[nextIndex].click();
        buttons[nextIndex].focus();
      });
    }

    wireRadioKeyboard(sizeOptions);
    wireRadioKeyboard(temperatureOptions);

    function changeQuantity(delta) {
      const next = Math.min(MAX_QUANTITY, Math.max(1, quantity + delta));
      if (next === quantity) return;
      quantity = next;
      updateSummary();
    }

    qtyDecrease.addEventListener('click', function () {
      changeQuantity(-1);
    });
    qtyIncrease.addEventListener('click', function () {
      changeQuantity(1);
    });

    /* ---------- Add to Cart / Buy Now ---------- */

    function addCurrentCoffeeToBag() {
      const result = store.addToCart(product, {
        size: selectedSize.code,
        temperature: selectedTemperature,
        quantity: quantity
      });
      ui.toast(result.message, result.ok ? 'success' : 'error');
      return result.ok;
    }

    addToCartBtn.addEventListener('click', addCurrentCoffeeToBag);

    buyNowBtn.addEventListener('click', function () {
      if (!product) return;
      // Buy Now adds the current selection to the bag and opens checkout.
      if (addCurrentCoffeeToBag()) {
        Caffeine.navigate('cart.html?checkout=1');
      }
    });

    /* ---------- Start ---------- */

    if (!/^\d+$/.test(idParam) || idParam === '0') {
      showError(
        'No coffee selected yet',
        'Pick a coffee from the shop and its details, sizes and prices will appear here.',
        false
      );
      return;
    }

    loadProduct();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
