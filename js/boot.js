/* Language before first paint. */
(function () {
  document.documentElement.classList.add('js');
  try { localStorage.removeItem('thp-theme'); } catch (e) {}
  try {
    if (localStorage.getItem('thp-lang') === 'en') document.documentElement.lang = 'en';
  } catch (e) {}
})();
