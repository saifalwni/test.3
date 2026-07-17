// Injects Supabase publishable config into window.
// Included by static HTML pages so supabaseClient.js can import safely.
(function(){
  if(typeof window === 'undefined') return;
  // Publishable/anon key only (required for GitHub Pages static hosting)
  window.SUPABASE_URL = 'https://ihkhtprrdeyxfvfaecae.supabase.co';
  window.SUPABASE_ANON_KEY = 'sb_publishable_CyeXIeq4qvaIaQosMAYIBA_2aoIIG9D';
})();

