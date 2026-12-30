/* ==========================================================================
   Caffeine — about.js
   Makes the Mission / Vision / Our Values tabs interactive and keyboard
   friendly (left/right arrow keys, Home and End also work).
   ========================================================================== */
(function () {
  'use strict';

  function initAboutTabs() {
    const tabList = document.querySelector('.tab-list');
    if (!tabList) return;

    const tabs = Array.prototype.slice.call(tabList.querySelectorAll('[role="tab"]'));
    const panels = tabs.map(function (tab) {
      return document.getElementById(tab.getAttribute('aria-controls'));
    });

    function activate(index, moveFocus) {
      tabs.forEach(function (tab, tabIndex) {
        const selected = tabIndex === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        const panel = panels[tabIndex];
        if (panel) panel.hidden = !selected;
      });
      if (moveFocus && tabs[index]) tabs[index].focus();
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        activate(index, false);
      });

      tab.addEventListener('keydown', function (event) {
        let nextIndex = null;
        if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') nextIndex = 0;
        else if (event.key === 'End') nextIndex = tabs.length - 1;
        if (nextIndex !== null) {
          event.preventDefault();
          activate(nextIndex, true);
        }
      });
    });

    // Start with the first tab (Mission) selected.
    activate(0, false);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAboutTabs);
  } else {
    initAboutTabs();
  }
})();
