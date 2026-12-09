/* HD²LAB Contents Hub — mockup interactions (mockup only, no data layer) */
(function () {
  'use strict';

  var ALLOWED = ['overview', 'novel', 'character', 'story', 'music', 'motion'];

  function viewFromLocation() {
    var params = new URLSearchParams(window.location.search);
    var v = params.get('view') || (window.location.hash || '').replace('#', '');
    return ALLOWED.indexOf(v) >= 0 ? v : 'overview';
  }

  function render() {
    var view = viewFromLocation();
    document.body.setAttribute('data-view', view);

    // nav highlight: the tab whose type matches the view
    var map = {
      overview: 'Overview',
      novel: 'Novels',
      character: 'Characters',
      story: 'Stories',
      music: 'Music',
      motion: 'Motion'
    };
    var tabs = document.querySelectorAll('.header-nav .nav-tab');
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.classList.toggle('is-current', tab.textContent.trim() === map[view]);
    });
  }

  // theme switch — same contract as Web-HQ: localStorage['hd2-theme'], <html data-theme>
  function initTheme() {
    var button = document.getElementById('theme-toggle');
    if (!button) return;
    button.addEventListener('click', function () {
      var root = document.documentElement;
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('hd2-theme', next); } catch (e) {}
    });
  }

  window.addEventListener('popstate', render);
  document.addEventListener('DOMContentLoaded', function () {
    initTheme();
    render();
  });
})();
