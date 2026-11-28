// Public Supabase project settings. The anon key is designed to be public;
// database access is protected by the Row Level Security policies in supabase/schema.sql.
window.ANIHA_CONFIG = {
  SUPABASE_URL: "YOUR_SUPABASE_PROJECT_URL",
  SUPABASE_ANON_KEY: "YOUR_SUPABASE_ANON_KEY",
  // This email is the shared account's Supabase Auth username.
  // Create this user once in Supabase Dashboard; do not put its password here.
  SHARED_LOGIN_EMAIL: "aniha-private@example.com"
};
