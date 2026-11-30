/* Publieke config voor de website. De anon / publishable key hoort in de browser;
   data wordt beperkt met RLS. Zet hier NOOIT een service-role of secret key.

   PLACEHOLDERS — laat de waarden leeg tot je ze invult.
   supabaseUrl   https://JOUW-PROJECT.supabase.co
   supabaseKey   publieke anon key of publishable key (sb_publishable_…)
   contactEmail  optioneel, voor de mailto-fallback als Supabase leeg is
*/
window.THP_CONFIG = {
  supabaseUrl: "",
  supabaseKey: "",
  contactEmail: ""
};
