/* Publieke config voor de website. De anon / publishable key hoort in de browser;
   data wordt beperkt met RLS. Zet hier NOOIT een service-role of secret key.

   supabaseUrl   Supabase-project thp-command-center
   supabaseKey   publishable key (sb_publishable_…); anon mag alleen INSERT op service_requests
   contactEmail  optioneel, voor de mailto-fallback als Supabase niet bereikbaar is
*/
window.THP_CONFIG = {
  supabaseUrl: "https://jspsfhpuxuqzimhobhfv.supabase.co",
  supabaseKey: "sb_publishable_JiKTqi1h-CSCGFnQT-OyeQ_WZn5I3C2",
  contactEmail: ""
};
