(function () {
  var hash = location.hash;
  if (!hash || hash === '#') hash = '#shop';
  location.replace('apparel.html' + hash);
})();
