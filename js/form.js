(function () {
  // Live check constraint on service_requests.service. Do not send thp-experiences.
  var SERVICES = [
    'intro-protocol',
    'the-pulse-within',
    'thp-experience',
    'coaching',
    'lifestyle',
    'events-meetups',
    'community',
    'apparel',
    'pulse'
  ];

  function t(nl, en) {
    return document.documentElement.lang === 'en' ? en : nl;
  }

  function cfg() {
    return window.THP_CONFIG || {};
  }

  function blank(value) {
    var v = (value || '').trim();
    if (!v) return true;
    return /placeholder|your[-_ ]?project|jouw-project|xxxx|changeme|vul hier|hier-invullen|sb_publishable_xxx/i.test(v);
  }

  function supabaseReady() {
    var c = cfg();
    if (blank(c.supabaseUrl) || blank(c.supabaseKey)) return false;
    try {
      var u = new URL(String(c.supabaseUrl).trim());
      return u.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  function contactEmail() {
    var email = String((cfg().contactEmail || '')).trim();
    if (blank(email)) return '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '';
    return email;
  }

  function notConfiguredText() {
    return t(
      'Het aanvraagformulier is nog niet gekoppeld. Vul in config.js de Supabase project-URL en de publieke anon key in. Tot die tijd wordt er niets opgeslagen.',
      'The request form is not connected yet. Add the Supabase project URL and the public anon key in config.js. Nothing is stored until then.'
    );
  }

  function fillNote(el, kind, text, mailto) {
    if (!el) return;
    el.hidden = false;
    el.className = 'form-note ' + kind;
    el.replaceChildren();
    var p = document.createElement('p');
    p.textContent = text;
    el.appendChild(p);
    if (mailto) {
      var a = document.createElement('a');
      a.className = 'btn btn-outline';
      a.href = mailto;
      a.textContent = t('Stuur per e-mail', 'Send by email');
      el.appendChild(a);
    }
  }

  function mailtoFor(data) {
    var email = contactEmail();
    if (!email) return '';
    var subject = 'THP aanvraag: ' + data.service;
    var body = [
      'Naam: ' + data.name,
      'E-mail: ' + data.email,
      'Dienst: ' + data.service,
      'Voorkeursdatum: ' + (data.preferred_date || 'geen'),
      '',
      data.message
    ].join('\n');
    return 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('request-form');
    if (!form) return;
    var note = document.getElementById('form-note');
    var banner = document.getElementById('config-banner');
    var params = new URLSearchParams(location.search);
    var pre = params.get('service') || params.get('dienst') || '';
    if (SERVICES.indexOf(pre) !== -1 && form.elements.service) form.elements.service.value = pre;

    var dateInput = form.elements.preferred_date;
    if (dateInput) {
      var now = new Date();
      var iso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      dateInput.min = iso;
    }

    function renderBanner() {
      if (!banner) return;
      if (supabaseReady()) {
        banner.hidden = true;
        banner.replaceChildren();
        return;
      }
      var extra = contactEmail()
        ? ''
        : ' ' + t('Er is ook nog geen contactadres in config.js.', 'No contact address is set in config.js either.');
      fillNote(banner, 'warn', notConfiguredText() + extra, '');
    }
    renderBanner();

    function fieldError(name, msg) {
      var el = form.querySelector('[data-error-for="' + name + '"]');
      var input = form.elements[name];
      if (el) el.textContent = msg || '';
      if (input && input.setAttribute) {
        if (msg) input.setAttribute('aria-invalid', 'true');
        else input.removeAttribute('aria-invalid');
      }
    }

    function validate(data) {
      var ok = true;
      ['name', 'email', 'service', 'preferred_date', 'message'].forEach(function (n) { fieldError(n, ''); });
      var name = data.name.trim();
      if (name.length < 1 || name.length > 120) {
        fieldError('name', t('Vul je naam in (maximaal 120 tekens).', 'Enter your name (120 characters maximum).'));
        ok = false;
      }
      var email = data.email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        fieldError('email', t('Vul een geldig e-mailadres in.', 'Enter a valid email address.'));
        ok = false;
      }
      if (SERVICES.indexOf(data.service) === -1) {
        fieldError('service', t('Kies een dienst.', 'Choose a service.'));
        ok = false;
      }
      if (data.preferred_date) {
        var today = new Date();
        var iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(data.preferred_date) || data.preferred_date < iso) {
          fieldError('preferred_date', t('Kies vandaag of een latere datum, of laat het veld leeg.', 'Choose today or a later date, or leave the field empty.'));
          ok = false;
        }
      }
      var message = data.message.trim();
      if (message.length < 1 || message.length > 4000) {
        fieldError('message', t('Schrijf een bericht (maximaal 4000 tekens).', 'Write a message (4000 characters maximum).'));
        ok = false;
      }
      if ((data.company || '').trim()) {
        fieldError('message', t('De aanvraag kon niet worden verstuurd.', 'The request could not be sent.'));
        ok = false;
      }
      return ok;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {
        name: form.elements.name.value,
        email: form.elements.email.value,
        service: form.elements.service.value,
        preferred_date: form.elements.preferred_date.value,
        message: form.elements.message.value,
        company: form.elements.company ? form.elements.company.value : ''
      };
      if (!validate(data)) {
        fillNote(note, 'err', t('Controleer de gemarkeerde velden.', 'Check the highlighted fields.'), '');
        var bad = form.querySelector('[aria-invalid="true"]');
        if (bad) bad.focus();
        return;
      }
      var locale = document.documentElement.lang === 'en' ? 'en' : 'nl';
      var payload = {
        name: data.name.trim(),
        email: data.email.trim(),
        service: data.service,
        preferred_date: data.preferred_date || null,
        message: data.message.trim(),
        locale: locale
      };
      if (payload.name.length < 1 || payload.name.length > 120 ||
          payload.message.length < 1 || payload.message.length > 4000 ||
          (locale !== 'nl' && locale !== 'en') ||
          SERVICES.indexOf(payload.service) === -1) {
        fillNote(note, 'err', t('Controleer de gemarkeerde velden.', 'Check the highlighted fields.'), '');
        return;
      }
      var mail = mailtoFor(payload);
      if (!supabaseReady()) {
        var tail = mail
          ? ' ' + t('Je kunt de aanvraag ook mailen.', 'You can also email the request.')
          : ' ' + t('Er is ook nog geen contactadres ingesteld.', 'No contact address is configured either.');
        fillNote(note, 'warn', notConfiguredText() + tail, mail);
        return;
      }
      if (typeof window.thpLoadSupabase !== 'function') {
        fillNote(note, 'err', t('De Supabase-client kon niet laden.', 'The Supabase client could not load.'), mail);
        return;
      }
      var btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      window.thpLoadSupabase().then(function () {
        return window.supabase.createClient(String(cfg().supabaseUrl).trim(), String(cfg().supabaseKey).trim(), {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
        }).from('service_requests').insert(payload).setHeader('Prefer', 'return=minimal');
      }).then(function (result) {
        btn.disabled = false;
        if (result && result.error) {
          fillNote(note, 'err', t('Opslaan is niet gelukt. Probeer het later opnieuw.', 'Saving did not work. Try again later.'), mail);
          return;
        }
        form.reset();
        if (dateInput) dateInput.min = dateInput.min;
        fillNote(note, 'ok', t(
          'Je aanvraag is verstuurd. Deze site stuurt geen automatische e-mailbevestiging; dat staat niet in de projectdocumentatie.',
          'Your request has been sent. This site does not send an automatic email confirmation; that is not in the project documents.'
        ), '');
      }, function () {
        btn.disabled = false;
        fillNote(note, 'err', t('Opslaan is niet gelukt. Probeer het later opnieuw.', 'Saving did not work. Try again later.'), mail);
      });
    });

    var lastNote = null;
    var originalFill = fillNote;
    fillNote = function (el, kind, text, mailto) {
      if (el === note) lastNote = { kind: kind, text: text, mailto: mailto, replay: true };
      originalFill(el, kind, text, mailto);
    };
    document.addEventListener('thp-lang', function () {
      renderBanner();
      if (!lastNote) return;
      var mail = lastNote.mailto ? mailtoFor({
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        service: form.elements.service.value,
        preferred_date: form.elements.preferred_date.value,
        message: form.elements.message.value.trim()
      }) : '';
      if (lastNote.kind === 'warn' && !supabaseReady()) {
        originalFill(note, 'warn', notConfiguredText() + (mail
          ? ' ' + t('Je kunt de aanvraag ook mailen.', 'You can also email the request.')
          : ' ' + t('Er is ook nog geen contactadres ingesteld.', 'No contact address is configured either.')), mail);
      }
    });
  });
})();
