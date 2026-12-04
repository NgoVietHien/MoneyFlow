const SUPABASE_URL = "https://uiemecdqmqxcvsgeregg.supabase.co/auth/v1/signup";

const SUPABASE_ANON_KEY = "sb_publishable_xQChRqmPJ6mQPEPZJbIeZg_M3LhhdtU";

window.moneyflowSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
);
