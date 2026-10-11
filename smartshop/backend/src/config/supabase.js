const { createClient } = require('@supabase/supabase-js');
const localDb = require('./localDatabase');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Check if expired / unreachable Supabase URL is configured
const isExpiredSupabase = !supabaseUrl || supabaseUrl.includes('tsdqddqzxdabkpbidrtq') || process.env.USE_LOCAL_DB === 'true';

if (isExpiredSupabase) {
  console.log('📦 SmartShop: Running in Local Persistent Database Mode (Supabase fallback active)');
  module.exports = localDb;
} else {
  try {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    module.exports = supabase;
  } catch (err) {
    console.warn('⚠️ Supabase client init failed, using local database:', err.message);
    module.exports = localDb;
  }
}
