/* Language before first paint. The site is always light. */
(function () {
  try { localStorage.removeItem('thp-theme'); } catch (e) {}
  try {
    if (localStorage.getItem('thp-lang') === 'en') document.documentElement.lang = 'en';
  } catch (e) {}
})();
