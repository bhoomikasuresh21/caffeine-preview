/* ==========================================================================
   Caffeine — utils.js
   Tiny shared helpers used by every other script. Loaded first.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = (window.Caffeine = window.Caffeine || {});

  /**
   * Make text safe to place inside HTML.
   * Even though our data comes from our own database, escaping everything
   * is a simple habit that prevents accidental HTML injection.
   */
  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  /** Format a whole number of rupees, e.g. 1915 -> "₹1,915". */
  function formatINR(amount) {
    const number = Math.round(Number(amount) || 0);
    return '\u20B9' + number.toLocaleString('en-IN');
  }

  /** Wait until the user has stopped typing for `wait` milliseconds. */
  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const context = this;
      const args = arguments;
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        fn.apply(context, args);
      }, wait);
    };
  }

  function qs(selector, root) {
    return (root || document).querySelector(selector);
  }

  function qsa(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /** Convert a friendly temperature code into text shown to customers. */
  function temperatureLabel(value) {
    if (value === 'hot') return 'Hot';
    if (value === 'cold') return 'Iced';
    return value || '';
  }

  Caffeine.utils = {
    escapeHtml: escapeHtml,
    formatINR: formatINR,
    debounce: debounce,
    qs: qs,
    qsa: qsa,
    temperatureLabel: temperatureLabel
  };
})();
