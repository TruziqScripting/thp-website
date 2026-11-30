/* Theme and language before first paint. External file so CSP can stay script-src 'self'.
   Saved choice wins. Otherwise follow prefers-color-scheme. */
(function () {
  var d = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('thp-theme'); } catch (e) {}
  var systemDark = false;
  try { systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches; } catch (e) {}
  var dark = saved === 'dark' || (saved !== 'light' && systemDark);
  if (dark) d.dataset.theme = 'dark';
  else delete d.dataset.theme;
  try {
    if (localStorage.getItem('thp-lang') === 'en') d.lang = 'en';
  } catch (e) {}
  var color = d.dataset.theme === 'dark' ? '#000000' : '#FFFFFF';
  var nodes = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < nodes.length; i++) nodes[i].setAttribute('content', color);
})();
