/* Today's quote from public.daily_pulse_quote. Hidden when the call fails. */
(function () {
  function lang() {
    return document.documentElement.lang === 'en' ? 'en' : 'nl';
  }

  function todayAmsterdam() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Amsterdam',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function hide(block) {
    if (block) block.hidden = true;
  }

  function show(block, data) {
    if (!data || typeof data.text !== 'string' || !data.text.trim()) {
      hide(block);
      return;
    }
    var quote = block.querySelector('p');
    var foot = block.querySelector('footer');
    if (quote) quote.textContent = data.text;
    if (foot) {
      var theme = data.theme ? String(data.theme) : 'Daily Pulse';
      var count = (typeof data.no === 'number' && typeof data.total === 'number')
        ? (lang() === 'en' ? '. ' + data.no + ' of ' + data.total : '. ' + data.no + ' van ' + data.total)
        : '';
      foot.textContent = theme + count;
    }
    block.hidden = false;
  }

  function load() {
    var block = document.getElementById('daily-pulse');
    if (!block) return;
    var cfg = window.THP_CONFIG || {};
    var url = String(cfg.supabaseUrl || '').trim();
    var key = String(cfg.supabaseKey || '').trim();
    if (!url || !key || typeof window.thpLoadSupabase !== 'function') {
      hide(block);
      return;
    }
    window.thpLoadSupabase().then(function () {
      return window.supabase.createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      }).rpc('daily_pulse_quote', { p_lang: lang(), p_date: todayAmsterdam() });
    }).then(function (res) {
      if (!res || res.error) {
        hide(block);
        return;
      }
      show(block, res.data);
    }, function () {
      hide(block);
    });
  }

  document.addEventListener('DOMContentLoaded', load);
  document.addEventListener('thp-lang', load);
})();
