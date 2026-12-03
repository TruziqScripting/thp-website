(function () {
  var root = document.documentElement;

  function lang() {
    return root.lang === 'en' ? 'en' : 'nl';
  }

  function menuLabel(open) {
    var en = lang() === 'en';
    if (open) return en ? 'Close menu' : 'Sluit menu';
    return 'Open menu';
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
      if (el.id === 'nav-toggle') return;
      if (!el.hasAttribute('data-nl-label')) el.setAttribute('data-nl-label', el.getAttribute('aria-label') || '');
      el.setAttribute('aria-label', en ? el.getAttribute('data-en-label') : el.getAttribute('data-nl-label'));
    });
    if (document.body && document.body.dataset.titleNl) {
      document.title = en ? document.body.dataset.titleEn : document.body.dataset.titleNl;
    }
    var langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-pressed', en ? 'true' : 'false');
      langBtn.setAttribute('aria-label', en ? 'NL / EN. Schakel naar Nederlands' : 'NL / EN. Switch to English');
    }
    var toggle = document.getElementById('nav-toggle');
    if (toggle) {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-label', menuLabel(open));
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
    var scrollY = 0;
    var locked = false;
    function mobileNav() {
      return window.matchMedia('(max-width: 1119px)').matches;
    }
    function lockScroll() {
      if (locked) return;
      scrollY = window.scrollY || window.pageYOffset || 0;
      document.body.classList.add('nav-open');
      document.body.style.position = 'fixed';
      document.body.style.top = '-' + scrollY + 'px';
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      locked = true;
    }
    function unlockScroll() {
      if (!locked) return;
      var y = scrollY;
      document.body.classList.remove('nav-open');
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.left = '';
      document.body.style.right = '';
      document.body.style.width = '';
      locked = false;
      window.scrollTo(0, y);
      requestAnimationFrame(function () { window.scrollTo(0, y); });
    }
    function setPageInert(on) {
      [document.getElementById('inhoud'), document.querySelector('.site-footer')].forEach(function (el) {
        if (!el) return;
        if (on) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
      });
    }
    function setOpen(open) {
      if (!nav || !toggle) return;
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', menuLabel(open));
      if (mobileNav()) nav.setAttribute('aria-hidden', open ? 'false' : 'true');
      else nav.removeAttribute('aria-hidden');
      setPageInert(open && mobileNav());
      if (open && mobileNav()) {
        lockScroll();
        nav.focus();
      } else {
        unlockScroll();
      }
    }
    if (toggle && nav) {
      if (!nav.hasAttribute('tabindex')) nav.setAttribute('tabindex', '-1');
      if (mobileNav()) nav.setAttribute('aria-hidden', 'true');
      toggle.addEventListener('click', function () {
        setOpen(!nav.classList.contains('is-open'));
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) {
          setOpen(false);
          toggle.focus();
        }
      });
      nav.addEventListener('click', function (e) {
        var link = e.target.closest('a');
        if (!link || !mobileNav()) return;
        var href = link.getAttribute('href') || '';
        setOpen(false);
        if (href.charAt(0) === '#') {
          var target = document.getElementById(href.slice(1));
          if (!target) return;
          e.preventDefault();
          requestAnimationFrame(function () { target.scrollIntoView(); });
        }
      });
      window.addEventListener('resize', function () {
        if (!mobileNav() && nav.classList.contains('is-open')) setOpen(false);
        if (!mobileNav()) nav.removeAttribute('aria-hidden');
        else if (!nav.classList.contains('is-open')) nav.setAttribute('aria-hidden', 'true');
      });
    }

    var tabs = Array.prototype.slice.call(document.querySelectorAll('.courses [role="tab"]'));
    function selectTab(tab) {
      tabs.forEach(function (item) {
        var on = item === tab;
        item.setAttribute('aria-selected', on ? 'true' : 'false');
        item.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(item.getAttribute('aria-controls'));
        if (panel) panel.classList.toggle('is-on', on);
      });
    }
    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { selectTab(tab); });
      tab.addEventListener('keydown', function (e) {
        var next = index;
        if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        else return;
        e.preventDefault();
        tabs[next].focus();
        selectTab(tabs[next]);
      });
    });

    var reveals = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      reveals.forEach(function (el) { el.classList.add('in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      reveals.forEach(function (el) { io.observe(el); });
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
