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
      var nextText = en ? el.getAttribute('data-en') : el.getAttribute('data-nl');
      if (el.textContent !== nextText) el.textContent = nextText;
    });
    document.querySelectorAll('[data-en-placeholder]').forEach(function (el) {
      if (!el.hasAttribute('data-nl-placeholder')) el.setAttribute('data-nl-placeholder', el.getAttribute('placeholder') || '');
      el.setAttribute('placeholder', en ? el.getAttribute('data-en-placeholder') : el.getAttribute('data-nl-placeholder'));
    });
    document.querySelectorAll('a[title], button[title], [role="button"][title]').forEach(function (el) {
      if (!el.getAttribute('aria-label') && el.getAttribute('title')) el.setAttribute('aria-label', el.getAttribute('title'));
      el.removeAttribute('title');
    });
    document.querySelectorAll('[data-en-alt]').forEach(function (el) {
      if (!el.hasAttribute('data-nl-alt')) el.setAttribute('data-nl-alt', el.getAttribute('alt') || '');
      var nextAlt = en ? el.getAttribute('data-en-alt') : el.getAttribute('data-nl-alt');
      if (el.getAttribute('alt') !== nextAlt) el.setAttribute('alt', nextAlt);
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
    document.dispatchEvent(new CustomEvent('thp-lang', { detail: root.lang }));
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !/placeholder|example\.com|jouw@|your@/i.test(value);
  }

  document.addEventListener('DOMContentLoaded', function () {
    apply(lang());

    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) langBtn.addEventListener('click', function () { apply(lang() === 'en' ? 'nl' : 'en'); });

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
        if (e.target.closest('a') && window.matchMedia('(max-width: 1099px)').matches) closeNav();
      });
    }

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
      var reveal = document.querySelectorAll('main .section');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        });
      }, { threshold: 0.12 });
      reveal.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.92) return;
        el.classList.add('reveal');
        io.observe(el);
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
