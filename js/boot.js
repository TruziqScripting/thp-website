/* Theme and language before first paint. External file so CSP can stay script-src 'self'. */
(function () {
  var d = document.documentElement;
  try {
    if (localStorage.getItem('thp-theme') === 'dark') d.dataset.theme = 'dark';
  } catch (e) {}
  try {
    if (localStorage.getItem('thp-lang') === 'en') d.lang = 'en';
  } catch (e) {}
  var dark = d.dataset.theme === 'dark';
  var color = dark ? '#000000' : '#FFFFFF';
  var nodes = document.querySelectorAll('meta[name="theme-color"]');
  for (var i = 0; i < nodes.length; i++) nodes[i].setAttribute('content', color);
})();
