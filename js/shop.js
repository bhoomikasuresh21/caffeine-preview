/* ==========================================================================
   Caffeine — shop.js
   Fetches the full menu once, then filters it instantly by category,
   search text and saved favourites. Active filters are mirrored in the URL,
   so a search like shop.html?search=mocha can be shared or bookmarked.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = window.Caffeine;
  const api = Caffeine.api;
  const store = Caffeine.store;
  const cards = Caffeine.cards;
  const ui = Caffeine.ui;
  const utils = Caffeine.utils;

  const CATEGORIES = ['All', 'Black', 'Espresso', 'Doppio', 'Milk Coffee', 'Cold Coffee'];

  const state = {
    category: 'All',
    search: '',
    savedOnly: false
  };

  let allProducts = [];
  let loadState = 'loading'; // loading | ready | error
  let lastError = '';

  function hasActiveFilters() {
    return state.category !== 'All' || state.search.trim() !== '' || state.savedOnly;
  }

  /** Read category/search/saved from the address bar when the page opens. */
  function readStateFromUrl() {
    const params = new URLSearchParams(window.location.search);

    const requestedCategory = params.get('category');
    if (requestedCategory) {
      const match = CATEGORIES.find(function (category) {
        return category.toLowerCase() === requestedCategory.trim().toLowerCase();
      });
      if (match) state.category = match;
    }

    const search = params.get('search');
    if (search) state.search = search.slice(0, 80);

    state.savedOnly = params.get('saved') === '1';
  }

  /** Keep the address bar in step with the filters (without adding history entries). */
  function writeStateToUrl() {
    const params = new URLSearchParams();
    if (state.category !== 'All') params.set('category', state.category);
    if (state.search.trim() !== '') params.set('search', state.search.trim());
    if (state.savedOnly) params.set('saved', '1');
    const query = params.toString();
    try {
      window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : ''));
    } catch (error) {
      /* Some browsers restrict history updates on file:// — filtering still works. */
    }
  }

  /** Does a product match the current search text? */
  function productMatchesSearch(product, needle) {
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
  }

  function getFilteredProducts() {
    const needle = state.search.trim().toLowerCase();
    const favourites = store.getFavourites();

    return allProducts.filter(function (product) {
      if (state.category !== 'All' && product.category.toLowerCase() !== state.category.toLowerCase()) {
        return false;
      }
      if (state.savedOnly && favourites.indexOf(product.id) === -1) {
        return false;
      }
      if (needle && !productMatchesSearch(product, needle)) {
        return false;
      }
      return true;
    });
  }

  function init() {
    const grid = document.getElementById('shop-grid');
    if (!grid) return;

    const statusEl = document.getElementById('shop-count');
    const clearStatusBtn = document.getElementById('clear-filters');
    const searchForm = document.getElementById('shop-search-form');
    const searchInput = document.getElementById('shop-search');
    const savedToggle = document.getElementById('saved-toggle');
    const categoryButtons = utils.qsa('.filter-tab', document);

    readStateFromUrl();
    if (searchInput) searchInput.value = state.search;

    /* ---------- Rendering ---------- */

    function syncControls() {
      categoryButtons.forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.getAttribute('data-category') === state.category));
      });
      if (savedToggle) savedToggle.setAttribute('aria-pressed', String(state.savedOnly));
      if (clearStatusBtn) clearStatusBtn.hidden = !hasActiveFilters();
    }

    function renderSkeletons() {
      grid.setAttribute('aria-busy', 'true');
      cards.renderSkeletons(grid, 6);
      if (statusEl) statusEl.textContent = 'Loading the menu\u2026';
      if (clearStatusBtn) clearStatusBtn.hidden = true;
    }

    function renderError() {
      grid.setAttribute('aria-busy', 'false');
      grid.innerHTML = cards.statePanelHTML({
        title: 'We could not load the menu',
        text: lastError,
        className: 'shop-empty'
      });
      const panel = grid.querySelector('.state-panel');
      if (panel) {
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'btn btn--dark';
        retry.setAttribute('data-shop-retry', '');
        retry.innerHTML = 'Try again ' + cards.ICONS.arrow;
        panel.appendChild(retry);
      }
      if (statusEl) statusEl.textContent = 'The menu is unavailable right now.';
      if (clearStatusBtn) clearStatusBtn.hidden = true;
    }

    function renderEmpty() {
      grid.setAttribute('aria-busy', 'false');
      const noSavedYet = state.savedOnly && store.getFavourites().length === 0;
      grid.innerHTML = cards.statePanelHTML({
        title: noSavedYet ? 'No favourites saved yet' : 'No coffees match those filters',
        text: noSavedYet
          ? 'Tap the heart on any coffee and it will be kept here for your next visit.'
          : 'Try a different search or clear the filters to see the whole menu again.',
        className: 'shop-empty'
      });
      const panel = grid.querySelector('.state-panel');
      if (panel) {
        const clearButton = document.createElement('button');
        clearButton.type = 'button';
        clearButton.className = 'btn btn--outline';
        clearButton.setAttribute('data-clear-filters', '');
        clearButton.textContent = noSavedYet ? 'Show the full menu' : 'Clear all filters';
        panel.appendChild(clearButton);
      }
    }

    function render() {
      syncControls();

      if (loadState === 'loading') {
        renderSkeletons();
        return;
      }
      if (loadState === 'error') {
        renderError();
        return;
      }

      const filtered = getFilteredProducts();
      const total = allProducts.length;

      if (statusEl) {
        statusEl.innerHTML =
          'Showing <strong>' + filtered.length + '</strong> of ' + total + (total === 1 ? ' coffee' : ' coffees');
      }

      if (!filtered.length) {
        renderEmpty();
        return;
      }

      grid.setAttribute('aria-busy', 'false');
      cards.renderProducts(grid, filtered);
      ui.syncFavouriteButtons(false);
    }

    function applyFilters() {
      writeStateToUrl();
      render();
    }

    function resetFilters() {
      state.category = 'All';
      state.search = '';
      state.savedOnly = false;
      if (searchInput) searchInput.value = '';
      applyFilters();
    }

    function loadProducts() {
      loadState = 'loading';
      render();

      api
        .getProducts()
        .then(function (products) {
          allProducts = products;
          loadState = 'ready';
          render();
        })
        .catch(function (error) {
          lastError = error.message;
          loadState = 'error';
          render();
        });
    }

    /* ---------- Events ---------- */

    categoryButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        state.category = button.getAttribute('data-category') || 'All';
        applyFilters();
      });
    });

    if (savedToggle) {
      savedToggle.addEventListener('click', function () {
        state.savedOnly = !state.savedOnly;
        applyFilters();
      });
    }

    const applySearchText = function () {
      if (!searchInput) return;
      state.search = searchInput.value;
      // Avoid writing the URL while the value has not actually changed.
      applyFilters();
    };

    if (searchInput) {
      searchInput.addEventListener('input', utils.debounce(applySearchText, 130));
    }

    if (searchForm) {
      searchForm.addEventListener('submit', function (event) {
        event.preventDefault();
        applySearchText();
      });
    }

    if (clearStatusBtn) {
      clearStatusBtn.addEventListener('click', resetFilters);
    }

    grid.addEventListener('click', function (event) {
      if (event.target.closest('[data-clear-filters]')) {
        resetFilters();
        return;
      }
      if (event.target.closest('[data-shop-retry]')) {
        loadProducts();
      }
    });

    // If favourites are changed in another browser tab, refresh the Saved view.
    window.addEventListener('caffeine:favourites-changed', function () {
      if (state.savedOnly) render();
    });

    loadProducts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
