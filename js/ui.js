/* ==========================================================================
   Caffeine — ui.js
   Shared interface behaviour that runs on every page:
   - active navigation link + mobile menu
   - cart counter and "Hi, Name" header button
   - Sign In and Search dialogs (native <dialog> elements)
   - toast notifications, favourite toggles, scroll reveal
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = (window.Caffeine = window.Caffeine || {});
  const utils = Caffeine.utils;
  const store = Caffeine.store;
  const api = Caffeine.api;
  const qs = utils.qs;
  const qsa = utils.qsa;
  const escapeHtml = utils.escapeHtml;
  const formatINR = utils.formatINR;

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const ICONS = {
    close:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.2-3.2"/></svg>'
  };

  let lastUnits = null;
  let signinDefaultLabel = 'Sign In';

  // Search dialog caches the menu once so typing feels instant.
  let searchProducts = [];
  let searchState = 'idle'; // idle | loading | ready | error

  /* ======================================================================
     Header
     ====================================================================== */

  function syncNav() {
    const page = document.body.getAttribute('data-page') || '';
    const activeMap = {
      home: 'home',
      shop: 'shop',
      product: 'shop',
      about: 'about',
      facilities: 'facilities',
      cart: ''
    };
    const active = activeMap[page] || '';

    qsa('.primary-nav a').forEach(function (link) {
      const isActive = link.getAttribute('data-nav') === active;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function closeMobileMenu() {
    const nav = qs('#primary-nav');
    const toggle = qs('.menu-toggle');
    if (!nav || !toggle) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
  }

  function wireMobileMenu() {
    const nav = qs('#primary-nav');
    const toggle = qs('.menu-toggle');
    if (!nav || !toggle) return;

    toggle.addEventListener('click', function () {
      const isOpen = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMobileMenu();
    });

    document.addEventListener('click', function (event) {
      if (!nav.classList.contains('is-open')) return;
      if (!event.target.closest('#primary-nav') && !event.target.closest('.menu-toggle')) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeMobileMenu();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeMobileMenu();
    });
  }

  function getCustomerFirstName() {
    const customer = store.getCustomer();
    if (!customer) return '';
    const firstName = customer.name.trim().split(/\s+/)[0] || 'Friend';
    return firstName.length > 9 ? firstName.slice(0, 8) + '\u2026' : firstName;
  }

  /** Keep the cart badge and Sign In button in step with localStorage. */
  function syncHeader() {
    const units = store.getCartTotals().units;

    qsa('[data-cart-count]').forEach(function (badge) {
      badge.textContent = String(units);
      badge.classList.toggle('is-zero', units === 0);
      if (lastUnits !== null && lastUnits !== units) {
        badge.classList.remove('is-bumping');
        void badge.offsetWidth; // restart the small bump animation
        badge.classList.add('is-bumping');
      }
    });
    lastUnits = units;

    qsa('[data-cart-link]').forEach(function (link) {
      link.setAttribute(
        'aria-label',
        units === 0 ? 'Open cart, empty' : 'Open cart, ' + units + (units === 1 ? ' item' : ' items')
      );
    });

    const firstName = getCustomerFirstName();
    qsa('[data-open-signin]').forEach(function (button) {
      if (firstName) {
        button.textContent = 'Hi, ' + firstName;
        button.setAttribute('aria-label', 'Signed in as ' + firstName + ' — open account');
      } else {
        button.textContent = signinDefaultLabel;
        button.setAttribute('aria-label', 'Open sign in');
      }
    });
  }

  /* ======================================================================
     Toast messages
     ====================================================================== */

  function toast(message, type) {
    const region = qs('#toast-region');
    if (!region) return;
    const item = document.createElement('div');
    item.className = 'toast' + (type === 'error' ? ' toast--error' : '');
    item.textContent = message;
    region.appendChild(item);
    window.setTimeout(function () {
      item.classList.add('is-leaving');
      window.setTimeout(function () {
        item.remove();
      }, 260);
    }, 3400);
  }

  /* ======================================================================
     Native <dialog> helpers + overlay markup
     ====================================================================== */

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close();
    } else {
      dialog.removeAttribute('open');
    }
  }

  function injectOverlays() {
    if (qs('#signin-modal')) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML =
      '<dialog class="modal" id="signin-modal" aria-labelledby="signin-title">' +
        '<div class="modal__inner">' +
          '<button type="button" class="modal__close" data-close-dialog aria-label="Close sign in dialog">' + ICONS.close + '</button>' +
          '<span class="eyebrow eyebrow--plain">Demo account</span>' +
          '<h2 class="modal__title" id="signin-title">Welcome to Caffeine</h2>' +
          '<p class="modal__text">Sign in for a personal touch. This is a demonstration account: your details stay in this browser and are only used to pre-fill checkout.</p>' +
          '<form id="signin-form" novalidate>' +
            '<div class="field">' +
              '<label for="signin-name">Full name</label>' +
              '<input id="signin-name" name="name" type="text" autocomplete="name" maxlength="80" placeholder="e.g. Ananya Rao" required>' +
            '</div>' +
            '<div class="field">' +
              '<label for="signin-email">Email</label>' +
              '<input id="signin-email" name="email" type="email" autocomplete="email" maxlength="120" placeholder="you@example.com" required>' +
            '</div>' +
            '<div class="field">' +
              '<label for="signin-phone">Phone</label>' +
              '<input id="signin-phone" name="phone" type="tel" autocomplete="tel" maxlength="20" placeholder="98765 43210" required>' +
            '</div>' +
            '<p class="field-error" id="signin-error" role="alert" hidden></p>' +
            '<div class="modal__actions">' +
              '<button type="submit" class="btn btn--dark">Save my details</button>' +
              '<button type="button" class="text-link" id="signin-clear" hidden>Sign out</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</dialog>' +
      '<dialog class="modal modal--search" id="search-modal" aria-labelledby="search-title">' +
        '<div class="modal__inner">' +
          '<button type="button" class="modal__close" data-close-dialog aria-label="Close search dialog">' + ICONS.close + '</button>' +
          '<span class="eyebrow eyebrow--plain">Find your cup</span>' +
          '<h2 class="modal__title" id="search-title">Search the menu</h2>' +
          '<form class="search-form" id="search-form" role="search">' +
            ICONS.search +
            '<label class="sr-only" for="site-search">Search coffees</label>' +
            '<input id="site-search" name="q" type="search" placeholder="Try \u201Ccaramel\u201D, \u201Ccold\u201D or \u201Cmocha\u201D\u2026" autocomplete="off" maxlength="80">' +
            '<button type="submit" class="btn btn--dark btn--sm">Search</button>' +
          '</form>' +
          '<div class="search-results" id="search-results" aria-live="polite"></div>' +
        '</div>' +
      '</dialog>' +
      '<div class="toast-region" id="toast-region" role="status" aria-live="polite"></div>';

    while (wrapper.firstElementChild) {
      document.body.appendChild(wrapper.firstElementChild);
    }
  }

  function wireDialogChrome() {
    qsa('dialog.modal').forEach(function (dialog) {
      // Clicking the dark backdrop (the dialog element itself) closes it.
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeDialog(dialog);
      });
      qsa('[data-close-dialog]', dialog).forEach(function (button) {
        button.addEventListener('click', function () {
          closeDialog(dialog);
        });
      });
    });
  }

  /* ======================================================================
     Sign In (demo account)
     ====================================================================== */

  function openSigninDialog() {
    const dialog = qs('#signin-modal');
    const form = qs('#signin-form');
    if (!dialog || !form) return;

    const customer = store.getCustomer();
    form.reset();
    if (customer) {
      form.elements.name.value = customer.name;
      form.elements.email.value = customer.email;
      form.elements.phone.value = customer.phone;
    }
    const errorBox = qs('#signin-error');
    errorBox.textContent = '';
    errorBox.hidden = true;
    qs('#signin-clear').hidden = !customer;

    openDialog(dialog);
    window.setTimeout(function () {
      (customer ? form.elements.name : form.elements.name).focus();
    }, 40);
  }

  function wireSignin() {
    const dialog = qs('#signin-modal');
    const form = qs('#signin-form');
    const errorBox = qs('#signin-error');
    if (!dialog || !form) return;

    function showError(message) {
      errorBox.textContent = message;
      errorBox.hidden = !message;
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const phone = form.elements.phone.value.trim();
      const digits = phone.replace(/[\s+-]/g, '');

      if (name.length < 2 || name.length > 80) {
        showError('Please enter your full name (between 2 and 80 characters).');
        form.elements.name.focus();
        return;
      }
      if (email.length > 120 || !EMAIL_PATTERN.test(email)) {
        showError('Please enter a valid email address, such as you@example.com.');
        form.elements.email.focus();
        return;
      }
      if (!/^\d{10,15}$/.test(digits)) {
        showError('Please enter a phone number with 10 to 15 digits.');
        form.elements.phone.focus();
        return;
      }

      store.saveCustomer({ name: name, email: email, phone: phone });
      showError('');
      closeDialog(dialog);
      toast('Welcome, ' + getCustomerFirstName() + '. Your details are saved in this browser.');
    });

    qs('#signin-clear').addEventListener('click', function () {
      store.clearCustomer();
      form.reset();
      qs('#signin-clear').hidden = true;
      showError('');
      closeDialog(dialog);
      toast('You have been signed out.');
    });

    qsa('[data-open-signin]').forEach(function (button) {
      button.addEventListener('click', openSigninDialog);
    });
  }

  /* ======================================================================
     Search dialog
     ====================================================================== */

  function searchResultHTML(product) {
    return (
      '<a class="search-result" href="product.html?id=' + Number(product.id) + '">' +
        '<img src="' + escapeHtml(product.image) + '" alt="" width="58" height="58" loading="lazy">' +
        '<span class="search-result__body">' +
          '<strong>' + escapeHtml(product.name) + '</strong>' +
          '<span>' + escapeHtml(product.category) + ' \u00B7 ' + escapeHtml(product.short_description) + '</span>' +
        '</span>' +
        '<span class="search-result__price">' + formatINR(product.price) + '</span>' +
      '</a>'
    );
  }

  function quickSearchHTML() {
    return ['Caramel', 'Cold Coffee', 'Mocha', 'Espresso']
      .map(function (term) {
        return '<button type="button" data-search-term="' + escapeHtml(term) + '">' + escapeHtml(term) + '</button>';
      })
      .join('');
  }

  function renderSearchResults(term) {
    const container = qs('#search-results');
    if (!container) return;
    const input = qs('#site-search');
    const query = String(term || '').trim();

    if (searchState === 'loading' || searchState === 'idle') {
      container.innerHTML = '<p class="search-empty">Loading the menu\u2026</p>';
      return;
    }

    if (searchState === 'error') {
      container.innerHTML =
        '<p class="search-empty">We could not load the menu right now.<br>' +
        '<button type="button" class="text-link" data-search-retry>Try again</button></p>';
      return;
    }

    if (!query) {
      const favourites = searchProducts.filter(function (product) {
        return product.is_featured;
      }).slice(0, 4);
      container.innerHTML =
        '<p class="search-results__label">Popular searches</p>' +
        '<div class="search-quick">' + quickSearchHTML() + '</div>' +
        '<p class="search-results__label">Guest favourites</p>' +
        favourites.map(searchResultHTML).join('');
      return;
    }

    const needle = query.toLowerCase();
    const matches = searchProducts
      .filter(function (product) {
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
      })
      .slice(0, 5);

    if (!matches.length) {
      container.innerHTML =
        '<p class="search-empty">No coffees match \u201C' + escapeHtml(query) + '\u201D. ' +
        'Try \u201Clatte\u201D, \u201Ccaramel\u201D or \u201Ccold\u201D.</p>' +
        '<div class="search-quick" style="justify-content:center">' + quickSearchHTML() + '</div>';
      return;
    }

    container.innerHTML =
      '<p class="search-results__label">' + matches.length + (matches.length === 1 ? ' coffee' : ' coffees') + ' found</p>' +
      matches.map(searchResultHTML).join('');
    if (input) input.setAttribute('aria-label', matches.length + ' search results');
  }

  function requestSearchProducts() {
    if (searchState === 'loading' || searchState === 'ready') return;
    searchState = 'loading';
    renderSearchResults(qs('#site-search') ? qs('#site-search').value : '');
    api
      .getProducts()
      .then(function (products) {
        searchProducts = products;
        searchState = 'ready';
        const input = qs('#site-search');
        if (input && qs('#search-modal').open) renderSearchResults(input.value);
      })
      .catch(function () {
        searchState = 'error';
        renderSearchResults(qs('#site-search') ? qs('#site-search').value : '');
      });
  }

  function openSearchDialog() {
    const dialog = qs('#search-modal');
    const input = qs('#site-search');
    if (!dialog || !input) return;

    openDialog(dialog);
    if (searchState === 'idle') requestSearchProducts();
    else renderSearchResults(input.value);
    window.setTimeout(function () {
      input.focus();
      input.select();
    }, 40);
  }

  function wireSearch() {
    const dialog = qs('#search-modal');
    const form = qs('#search-form');
    const input = qs('#site-search');
    const results = qs('#search-results');
    if (!dialog || !form || !input || !results) return;

    qsa('[data-open-search]').forEach(function (button) {
      button.addEventListener('click', openSearchDialog);
    });

    input.addEventListener('input', function () {
      if (searchState === 'idle') requestSearchProducts();
      else renderSearchResults(input.value);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const term = input.value.trim();
      if (!term) {
        input.focus();
        return;
      }
      closeDialog(dialog);
      Caffeine.navigate('shop.html?search=' + encodeURIComponent(term));
    });

    results.addEventListener('click', function (event) {
      const quick = event.target.closest('[data-search-term]');
      if (quick) {
        input.value = quick.getAttribute('data-search-term') || '';
        renderSearchResults(input.value);
        input.focus();
        return;
      }
      const retry = event.target.closest('[data-search-retry]');
      if (retry) {
        searchState = 'idle';
        requestSearchProducts();
      }
    });
  }

  /* ======================================================================
     Favourites
     ====================================================================== */

  function syncFavouriteButtons(animate) {
    qsa('[data-favorite]').forEach(function (button) {
      const id = Number(button.getAttribute('data-favorite'));
      const name = button.getAttribute('data-favorite-name') || 'this coffee';
      const isSaved = store.isFavourite(id);
      button.setAttribute('aria-pressed', String(isSaved));
      button.setAttribute(
        'aria-label',
        isSaved ? 'Remove ' + name + ' from favourites' : 'Save ' + name + ' to favourites'
      );
      if (animate && isSaved) {
        button.classList.remove('is-popping');
        void button.offsetWidth;
        button.classList.add('is-popping');
      }
    });
  }

  function wireFavourites() {
    document.addEventListener('click', function (event) {
      const button = event.target.closest ? event.target.closest('[data-favorite]') : null;
      if (!button) return;
      event.preventDefault();
      const id = Number(button.getAttribute('data-favorite'));
      if (!Number.isInteger(id) || id <= 0) return;
      const name = button.getAttribute('data-favorite-name') || 'Coffee';
      // toggleFavourite() saves to localStorage and fires caffeine:favourites-changed.
      const isNowSaved = store.toggleFavourite(id);
      toast(isNowSaved ? 'Saved ' + name + ' to your favourites.' : 'Removed ' + name + ' from favourites.');
    });

    window.addEventListener('caffeine:favourites-changed', function () {
      syncFavouriteButtons(true);
    });
  }

  /* ======================================================================
     Gentle scroll-reveal animation
     ====================================================================== */

  function initScrollReveal() {
    if (Caffeine.prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const elements = qsa('[data-reveal]');
    if (!elements.length) return;

    elements.forEach(function (element) {
      element.classList.add('reveal-init');
    });

    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    elements.forEach(function (element) {
      observer.observe(element);
    });
  }

  /* ======================================================================
     Keep tabs in sync + initialise everything
     ====================================================================== */

  function wireStorageSync() {
    window.addEventListener('storage', function (event) {
      if (event.key === store.KEYS.cart) {
        window.dispatchEvent(new CustomEvent('caffeine:cart-changed'));
      } else if (event.key === store.KEYS.favourites) {
        window.dispatchEvent(new CustomEvent('caffeine:favourites-changed'));
      } else if (event.key === store.KEYS.customer) {
        window.dispatchEvent(new CustomEvent('caffeine:customer-changed'));
      }
    });
  }

  function init() {
    const firstSignin = qs('[data-open-signin]');
    if (firstSignin) signinDefaultLabel = firstSignin.textContent.trim() || 'Sign In';

    syncNav();
    wireMobileMenu();
    injectOverlays();
    wireDialogChrome();
    wireSignin();
    wireSearch();
    wireFavourites();
    wireStorageSync();
    initScrollReveal();

    window.addEventListener('caffeine:cart-changed', syncHeader);
    window.addEventListener('caffeine:customer-changed', syncHeader);

    syncHeader();
    syncFavouriteButtons(false);
  }

  Caffeine.ui = {
    toast: toast,
    syncHeader: syncHeader,
    syncFavouriteButtons: syncFavouriteButtons,
    openSignin: openSigninDialog,
    openSearch: openSearchDialog
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
