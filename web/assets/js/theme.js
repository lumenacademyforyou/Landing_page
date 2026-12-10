// Theme switch for the site. The inline snippet in each page's <head> applies the saved choice before first paint;
// this adds the button to the header, swaps the logo cut, and follows the device when no choice is saved.
(function () {
  var KEY = 'scored-theme';
  var root = document.documentElement;
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  var LOGO_DARK = 'assets/brand/scored-wordmark-reversed.png';

  function apply(theme) {
    root.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#081a36' : '#0F2E5C');
    document.querySelectorAll('.brand-logo-img').forEach(function (img) {
      if (!img.dataset.lightSrc) img.dataset.lightSrc = img.getAttribute('src');
      img.setAttribute('src', theme === 'dark' ? LOGO_DARK : img.dataset.lightSrc);
    });
    var btn = document.querySelector('.theme-btn');
    if (btn) btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-btn';
  btn.innerHTML =
    '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
    '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  btn.title = 'Switch theme';
  btn.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(KEY, next);
    apply(next);
  });
  var actions = document.querySelector('.nav-actions');
  if (actions) actions.insertBefore(btn, actions.firstChild);

  media.addEventListener('change', function (e) { if (!localStorage.getItem(KEY)) apply(e.matches ? 'dark' : 'light'); });
  apply(root.dataset.theme === 'dark' ? 'dark' : 'light');
})();
