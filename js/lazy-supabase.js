/* Loads the Supabase browser build only when a page asks for it. */
window.thpLoadSupabase = function () {
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    return Promise.resolve(window.supabase);
  }
  if (window.__thpSb) return window.__thpSb;
  window.__thpSb = new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.src = 'vendor/supabase-2.120.0.js?v=24';
    s.async = true;
    s.onload = function () { resolve(window.supabase); };
    s.onerror = function () { reject(new Error('supabase')); };
    document.head.appendChild(s);
  });
  return window.__thpSb;
};
