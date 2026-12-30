/* ==========================================================================
   Caffeine — cards.js
   Builds the HTML for coffee cards and loading placeholders.
   Used by the Home page (featured coffees) and the Shop page.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = (window.Caffeine = window.Caffeine || {});
  const utils = Caffeine.utils;
  const store = Caffeine.store;
  const escapeHtml = utils.escapeHtml;
  const formatINR = utils.formatINR;

  const ICONS = {
    heart:
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
    star:
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9L12 2.6z" fill="currentColor"/></svg>',
    arrow:
      '<svg class="btn__arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    bag:
      '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 8h12l1 12H5L6 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>'
  };

  /**
   * Build one product card.
   * product comes from GET /api/products, e.g.
   * { id, name, category, price, short_description, image, rating, tags, is_featured }
   */
  function productCardHTML(product, options) {
    const settings = options || {};
    const id = Number(product.id);
    const name = escapeHtml(product.name);
    const category = escapeHtml(product.category);
    const description = escapeHtml(product.short_description);
    const image = escapeHtml(product.image);
    const rating = Number(product.rating || 0).toFixed(1);
    const saved = store.isFavourite(id);
    const ratingText = rating + ' out of 5';
    const loading = settings.eager ? 'eager' : 'lazy';
    const saveLabel = (saved ? 'Remove ' : 'Save ') + name + (saved ? ' from' : ' to') + ' favourites';

    const tags = (Array.isArray(product.tags) ? product.tags : [])
      .slice(0, 3)
      .map(function (tag) {
        return '<li class="tag">' + escapeHtml(tag) + '</li>';
      })
      .join('');

    return (
      '<article class="product-card">' +
        '<div class="product-card__media">' +
          '<a href="product.html?id=' + id + '" aria-label="View ' + name + ' details">' +
            '<img src="' + image + '" alt="' + name + ' coffee" width="600" height="450" loading="' + loading + '">' +
          '</a>' +
          (product.is_featured ? '<span class="product-card__badge">Guest favourite</span>' : '') +
          '<button type="button" class="favorite-btn" data-favorite="' + id + '" data-favorite-name="' + name + '"' +
            ' aria-pressed="' + (saved ? 'true' : 'false') + '" aria-label="' + saveLabel + '">' +
            ICONS.heart +
          '</button>' +
        '</div>' +
        '<div class="product-card__body">' +
          '<div class="product-card__heading">' +
            '<h3 class="product-card__name"><a href="product.html?id=' + id + '">' + name + '</a></h3>' +
            '<span class="product-card__rating" aria-label="Rated ' + ratingText + '">' +
              ICONS.star + '<span>' + rating + '</span>' +
            '</span>' +
          '</div>' +
          '<p class="product-card__category">' + category + '</p>' +
          '<ul class="tag-list" aria-label="Flavour notes">' + tags + '</ul>' +
          '<p class="product-card__desc">' + description + '</p>' +
          '<div class="product-card__footer">' +
            '<span class="price">' + formatINR(product.price) + '</span>' +
            '<a class="btn btn--dark btn--sm" href="product.html?id=' + id + '">View Details' + ICONS.arrow + '</a>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  /** Fill a container with a grid of product cards. */
  function renderProducts(container, products, options) {
    if (!container) return;
    container.innerHTML = products
      .map(function (product) {
        return productCardHTML(product, options);
      })
      .join('');
  }

  /** Fill a container with grey loading cards while products are fetched. */
  function renderSkeletons(container, count) {
    if (!container) return;
    const total = count || 6;
    let html = '';
    for (let index = 0; index < total; index += 1) {
      html +=
        '<div class="skeleton-card" aria-hidden="true">' +
          '<div class="skeleton skeleton--media"></div>' +
          '<div class="skeleton skeleton--line skeleton--title"></div>' +
          '<div class="skeleton skeleton--line skeleton--short"></div>' +
          '<div class="skeleton skeleton--line skeleton--tags"></div>' +
          '<div class="skeleton skeleton--line skeleton--text"></div>' +
          '<div class="skeleton skeleton--line skeleton--text"></div>' +
          '<div class="skeleton skeleton--btn"></div>' +
        '</div>';
    }
    container.innerHTML = html;
  }

  /** A friendly message panel used for empty and error states. */
  function statePanelHTML(options) {
    const settings = options || {};
    const icon = settings.icon || ICONS.bag;
    const action = settings.actionLabel
      ? '<a class="btn btn--dark" href="' + escapeHtml(settings.actionHref || '#') + '">' +
          escapeHtml(settings.actionLabel) + ICONS.arrow +
        '</a>'
      : '';
    return (
      '<div class="state-panel ' + escapeHtml(settings.className || '') + '">' +
        '<div class="state-panel__icon">' + icon + '</div>' +
        '<h2>' + escapeHtml(settings.title || 'Nothing here yet') + '</h2>' +
        '<p>' + escapeHtml(settings.text || '') + '</p>' +
        action +
      '</div>'
    );
  }

  Caffeine.cards = {
    ICONS: ICONS,
    productCardHTML: productCardHTML,
    renderProducts: renderProducts,
    renderSkeletons: renderSkeletons,
    statePanelHTML: statePanelHTML
  };
})();
