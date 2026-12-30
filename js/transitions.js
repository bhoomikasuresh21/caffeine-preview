/* ==========================================================================
   Caffeine — transitions.js
   Gives internal links a gentle fade-out before the next page appears.
   CSS handles the fade-in on every page load; this file only adds the exit.
   ========================================================================== */
(function () {
  'use strict';

  const Caffeine = (window.Caffeine = window.Caffeine || {});
  const prefersReducedMotion = !!(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  /** Go to another page on this site with a short leave transition. */
  function navigate(url) {
    if (prefersReducedMotion || document.body.classList.contains('is-leaving')) {
      window.location.href = url;
      return;
    }
    document.body.classList.add('is-leaving');
    window.setTimeout(function () {
      window.location.href = url;
    }, 185);
  }

  // One click listener for every internal link on the page.
  document.addEventListener('click', function (event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const link = event.target && event.target.closest ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download')) return;
    if (link.target && link.target !== '_self') return;

    const href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;

    let destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch (error) {
      return;
    }
    if (destination.origin !== window.location.origin) return;

    const current = new URL(window.location.href);
    const samePage = destination.pathname === current.pathname && destination.search === current.search;
    // In-page anchors and links to the exact same URL can use the browser default.
    if (samePage && (destination.hash || !destination.hash)) return;

    event.preventDefault();
    navigate(destination.pathname + destination.search + destination.hash);
  });

  // If the browser restores this page from its back/forward cache, undo the fade.
  window.addEventListener('pageshow', function () {
    document.body.classList.remove('is-leaving');
  });

  Caffeine.navigate = navigate;
  Caffeine.prefersReducedMotion = prefersReducedMotion;
})();
