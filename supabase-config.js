const SUPABASE_URL = "https://uiemecdqmqxcvsgeregg.supabase.co";

const SUPABASE_ANON_KEY = "DAN_PUBLISHABLE_KEY_CUA_BAN_VAO_DAY";

window.moneyflowSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
);
