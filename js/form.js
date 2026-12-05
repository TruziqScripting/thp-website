(function () {
  // Offering slugs stored in applications.goal. Older ?service= values
  // still preselect the choice they now belong to.
  var GOALS = [
    'academy',
    'lifestyle',
    'movement',
    'coaching'
  ];
  var GOAL_ALIAS = {
    'intro-protocol': 'academy',
    'the-pulse-within': 'academy',
    'thp-experience': 'academy',
    'thp-experiences': 'academy',
    'events-meetups': 'movement',
    'community': 'movement'
  };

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
      'Het aanmeldformulier is nog niet gekoppeld. Vul in config.js de Supabase project-URL en de publieke anon key in. Tot die tijd wordt er niets opgeslagen.',
      'The application form is not connected yet. Add the Supabase project URL and the public anon key in config.js. Nothing is stored until then.'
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

  function goalFromQuery(value) {
    if (GOALS.indexOf(value) !== -1) return value;
    return GOAL_ALIAS[value] || '';
  }

  function sourceFromQuery(value) {
    if (GOALS.indexOf(value) !== -1 || GOAL_ALIAS[value]) {
      var source = 'website:' + value;
      if (source.length <= 40) return source;
    }
    return 'website';
  }

  function mailtoFor(data) {
    var email = contactEmail();
    if (!email) return '';
    var subject = 'THP Apply Now: ' + data.goal;
    var body = [
      'Naam: ' + data.full_name,
      'E-mail: ' + data.email,
      'Instagram: ' + (data.instagram || ''),
      'Telefoon: ' + (data.phone || ''),
      'Leeftijd: ' + (data.age == null ? '' : data.age),
      'Stad: ' + (data.city || ''),
      'Aanmelding: ' + data.goal,
      'Bron: ' + data.source,
      '',
      data.motivation
    ].join('\n');
    return 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('apply-form');
    if (!form) return;
    var note = document.getElementById('form-note');
    var banner = document.getElementById('config-banner');
    var params = new URLSearchParams(location.search);
    var queryService = params.get('service') || params.get('dienst') || '';
    var pre = goalFromQuery(queryService);
    var sourceValue = sourceFromQuery(queryService);
    if (pre && form.elements.goal) form.elements.goal.value = pre;
    if (form.elements.source) form.elements.source.value = sourceValue;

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
      var nodes = [];
      if (input && typeof input.setAttribute === 'function') nodes = [input];
      else if (input && typeof input.length === 'number') {
        for (var i = 0; i < input.length; i++) nodes.push(input[i]);
      }
      nodes.forEach(function (node) {
        if (!node || typeof node.setAttribute !== 'function') return;
        if (msg) node.setAttribute('aria-invalid', 'true');
        else node.removeAttribute('aria-invalid');
      });
    }

    function read() {
      var ageRaw = (form.elements.age.value || '').trim();
      var age = null;
      if (ageRaw) {
        if (/^\d{1,2}$/.test(ageRaw)) age = Number(ageRaw);
        else age = NaN;
      }
      return {
        full_name: form.elements.full_name.value.trim(),
        email: form.elements.email.value.trim(),
        instagram: form.elements.instagram.value.trim(),
        phone: form.elements.phone.value.trim(),
        age: age,
        ageRaw: ageRaw,
        city: form.elements.city.value.trim(),
        goal: form.elements.goal.value,
        motivation: form.elements.motivation.value.trim(),
        consent: !!(form.elements.consent && form.elements.consent.checked),
        source: sourceValue,
        company: form.elements.company ? form.elements.company.value : ''
      };
    }

    function validate(data) {
      var ok = true;
      ['full_name', 'email', 'instagram', 'phone', 'age', 'city', 'goal', 'motivation', 'consent'].forEach(function (n) {
        fieldError(n, '');
      });
      if (data.full_name.length < 2 || data.full_name.length > 120) {
        fieldError('full_name', t('Vul je volledige naam in (2 tot 120 tekens).', 'Enter your full name (2 to 120 characters).'));
        ok = false;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) || data.email.length > 200) {
        fieldError('email', t('Vul een geldig e-mailadres in.', 'Enter a valid email address.'));
        ok = false;
      }
      if (data.instagram.length > 60) {
        fieldError('instagram', t('Instagram mag maximaal 60 tekens zijn.', 'Instagram can be at most 60 characters.'));
        ok = false;
      }
      if (data.phone.length > 40) {
        fieldError('phone', t('Telefoon mag maximaal 40 tekens zijn.', 'Phone can be at most 40 characters.'));
        ok = false;
      }
      if (data.ageRaw && (typeof data.age !== 'number' || !isFinite(data.age) || data.age < 12 || data.age > 99)) {
        fieldError('age', t('Leeftijd is een geheel getal van 12 tot 99, of laat het veld leeg.', 'Age is a whole number from 12 to 99, or leave the field empty.'));
        ok = false;
      }
      if (data.city.length > 80) {
        fieldError('city', t('Stad mag maximaal 80 tekens zijn.', 'City can be at most 80 characters.'));
        ok = false;
      }
      if (GOALS.indexOf(data.goal) === -1) {
        fieldError('goal', t('Kies waar je je voor aanmeldt.', 'Choose what you are applying for.'));
        ok = false;
      }
      if (data.motivation.length < 10 || data.motivation.length > 2000) {
        fieldError('motivation', t('Schrijf waarom je wilt meedoen (minimaal 10 en maximaal 2000 tekens).', 'Write why you want to join (at least 10 and at most 2000 characters).'));
        ok = false;
      }
      if (!data.consent) {
        fieldError('consent', t('Vink aan dat Project THP je gegevens mag gebruiken om je aanmelding te beoordelen.', 'Confirm that Project THP may use your details to review your application.'));
        ok = false;
      }
      if ((data.company || '').trim()) {
        fieldError('motivation', t('De aanmelding kon niet worden verstuurd.', 'The application could not be sent.'));
        ok = false;
      }
      return ok;
    }

    function payloadFrom(data) {
      var payload = {
        full_name: data.full_name,
        email: data.email,
        motivation: data.motivation,
        consent: true,
        goal: data.goal,
        source: data.source
      };
      if (data.phone) payload.phone = data.phone;
      if (data.instagram) payload.instagram = data.instagram;
      if (data.city) payload.city = data.city;
      if (typeof data.age === 'number' && isFinite(data.age)) payload.age = data.age;
      return payload;
    }

    var lastNote = null;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = read();
      if (!validate(data)) {
        var check = {
          kind: 'err',
          nl: 'Controleer de gemarkeerde velden.',
          en: 'Check the highlighted fields.',
          mailto: false
        };
        lastNote = check;
        fillNote(note, 'err', t(check.nl, check.en), '');
        var bad = form.querySelector('[aria-invalid="true"]');
        if (bad && bad.focus) bad.focus();
        return;
      }
      var payload = payloadFrom(data);
      if (payload.full_name.length < 2 || payload.full_name.length > 120 ||
          payload.motivation.length < 10 || payload.motivation.length > 2000 ||
          payload.consent !== true ||
          payload.source.length > 40 ||
          GOALS.indexOf(payload.goal) === -1) {
        fillNote(note, 'err', t('Controleer de gemarkeerde velden.', 'Check the highlighted fields.'), '');
        return;
      }
      var mail = mailtoFor(payload);
      if (!supabaseReady()) {
        var tailNl = mail
          ? ' Je kunt de aanmelding ook mailen.'
          : ' Er is ook nog geen contactadres ingesteld.';
        var tailEn = mail
          ? ' You can also email the application.'
          : ' No contact address is configured either.';
        lastNote = { kind: 'warn', nl: notConfiguredStore().nl + tailNl, en: notConfiguredStore().en + tailEn, mailto: !!mail };
        fillNote(note, 'warn', t(lastNote.nl, lastNote.en), mail);
        return;
      }
      if (typeof window.thpLoadSupabase !== 'function') {
        lastNote = {
          kind: 'err',
          nl: 'De Supabase-client kon niet laden.',
          en: 'The Supabase client could not load.',
          mailto: !!mail
        };
        fillNote(note, 'err', t(lastNote.nl, lastNote.en), mail);
        return;
      }
      var btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      window.thpLoadSupabase().then(function () {
        return window.supabase.createClient(String(cfg().supabaseUrl).trim(), String(cfg().supabaseKey).trim(), {
          auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
        }).from('applications').insert(payload).setHeader('Prefer', 'return=minimal');
      }).then(function (result) {
        btn.disabled = false;
        if (result && result.error) {
          lastNote = {
            kind: 'err',
            nl: 'Opslaan is niet gelukt. Probeer het later opnieuw.',
            en: 'Saving did not work. Try again later.',
            mailto: !!mail
          };
          fillNote(note, 'err', t(lastNote.nl, lastNote.en), mail);
          return;
        }
        form.reset();
        if (pre && form.elements.goal) form.elements.goal.value = pre;
        if (form.elements.source) form.elements.source.value = sourceValue;
        lastNote = {
          kind: 'ok',
          nl: 'Je aanmelding is verstuurd. Deze site stuurt geen automatische e-mailbevestiging.',
          en: 'Your application has been sent. This site does not send an automatic email confirmation.',
          mailto: false
        };
        fillNote(note, 'ok', t(lastNote.nl, lastNote.en), '');
      }, function () {
        btn.disabled = false;
        lastNote = {
          kind: 'err',
          nl: 'Opslaan is niet gelukt. Probeer het later opnieuw.',
          en: 'Saving did not work. Try again later.',
          mailto: !!mail
        };
        fillNote(note, 'err', t(lastNote.nl, lastNote.en), mail);
      });
    });

    function notConfiguredStore() {
      return {
        nl: 'Het aanmeldformulier is nog niet gekoppeld. Vul in config.js de Supabase project-URL en de publieke anon key in. Tot die tijd wordt er niets opgeslagen.',
        en: 'The application form is not connected yet. Add the Supabase project URL and the public anon key in config.js. Nothing is stored until then.'
      };
    }

    document.addEventListener('thp-lang', function () {
      renderBanner();
      if (!lastNote) return;
      var data = read();
      var mail = lastNote.mailto ? mailtoFor(payloadFrom(data)) : '';
      fillNote(note, lastNote.kind, t(lastNote.nl, lastNote.en), mail);
    });
  });
})();
