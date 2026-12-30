/* ==========================================================================
   Caffeine — home.js
   Loads the four featured coffees from the C backend into the Home page.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = window.Caffeine;
  const api = Caffeine.api;
  const cards = Caffeine.cards;
  const ui = Caffeine.ui;

  async function loadFeaturedCoffees() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;

    cards.renderSkeletons(grid, 4);

    try {
      const products = await api.getProducts({ featured: true });
      if (!products.length) {
        grid.innerHTML = cards.statePanelHTML({
          title: 'Fresh pots are brewing',
          text: 'Our featured coffees will be back shortly. In the meantime, the full menu is ready for you.',
          actionLabel: 'View the full menu',
          actionHref: 'shop.html'
        });
        return;
      }
      cards.renderProducts(grid, products.slice(0, 4));
      ui.syncFavouriteButtons(false);
    } catch (error) {
      grid.innerHTML = cards.statePanelHTML({
        title: 'We could not load the featured coffees',
        text: error.message,
        actionLabel: 'Open the full menu',
        actionHref: 'shop.html'
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadFeaturedCoffees);
  } else {
    loadFeaturedCoffees();
  }
})();
