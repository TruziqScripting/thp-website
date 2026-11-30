(function () {
  var root = document.documentElement;

  function lang() {
    return root.lang === 'en' ? 'en' : 'nl';
  }

  function apply(next) {
    root.lang = next === 'en' ? 'en' : 'nl';
    try { localStorage.setItem('thp-lang', root.lang); } catch (e) {}
    var en = root.lang === 'en';
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (!el.hasAttribute('data-nl')) el.setAttribute('data-nl', el.textContent);
      el.textContent = en ? el.getAttribute('data-en') : el.getAttribute('data-nl');
    });
    document.querySelectorAll('[data-en-placeholder]').forEach(function (el) {
      if (!el.hasAttribute('data-nl-placeholder')) el.setAttribute('data-nl-placeholder', el.getAttribute('placeholder') || '');
      el.setAttribute('placeholder', en ? el.getAttribute('data-en-placeholder') : el.getAttribute('data-nl-placeholder'));
    });
    document.querySelectorAll('[data-en-label]').forEach(function (el) {
      if (!el.hasAttribute('data-nl-label')) el.setAttribute('data-nl-label', el.getAttribute('aria-label') || '');
      el.setAttribute('aria-label', en ? el.getAttribute('data-en-label') : el.getAttribute('data-nl-label'));
    });
    if (document.body && document.body.dataset.titleNl) {
      document.title = en ? document.body.dataset.titleEn : document.body.dataset.titleNl;
    }
    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.textContent = en ? 'NL' : 'EN';
      langBtn.setAttribute('aria-pressed', en ? 'true' : 'false');
      langBtn.setAttribute('aria-label', en ? 'Schakel naar Nederlands' : 'Switch to English');
    }
    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      var dark = root.dataset.theme === 'dark';
      themeBtn.textContent = dark ? (en ? 'Light' : 'Licht') : (en ? 'Dark' : 'Donker');
      themeBtn.setAttribute('aria-label', dark
        ? (en ? 'Switch to light' : 'Schakel naar licht')
        : (en ? 'Switch to dark' : 'Schakel naar donker'));
      themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    }
    document.dispatchEvent(new CustomEvent('thp-lang', { detail: root.lang }));
  }

  function setTheme(dark) {
    if (dark) root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    try { localStorage.setItem('thp-theme', dark ? 'dark' : 'light'); } catch (e) {}
    var color = dark ? '#000000' : '#FFFFFF';
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.setAttribute('content', color);
    });
    apply(lang());
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !/placeholder|example\.com|jouw@|your@/i.test(value);
  }

  document.addEventListener('DOMContentLoaded', function () {
    apply(lang());

    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) langBtn.addEventListener('click', function () { apply(lang() === 'en' ? 'nl' : 'en'); });
    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) themeBtn.addEventListener('click', function () { setTheme(root.dataset.theme !== 'dark'); });

    var toggle = document.getElementById('nav-toggle');
    var nav = document.getElementById('site-nav');
    function closeNav() {
      if (!nav || !toggle) return;
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
          var first = nav.querySelector('a');
          if (first) first.focus();
        }
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
          closeNav();
          if (toggle) toggle.focus();
        }
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('a') && window.matchMedia('(max-width: 979px)').matches) closeNav();
      });
    }

    var cfg = window.THP_CONFIG || {};
    var email = (cfg.contactEmail || '').trim();
    if (validEmail(email)) {
      document.querySelectorAll('[data-contact-slot]').forEach(function (slot) {
        var a = document.createElement('a');
        a.href = 'mailto:' + email;
        a.textContent = email;
        slot.replaceChildren(a);
        slot.classList.remove('placeholder');
      });
    }
  });
})();
