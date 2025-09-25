// Supabase configuration
// You need to set these environment variables or update them with your actual values

// Your Supabase project URL (get this from your Supabase dashboard)
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project-id.supabase.co';

// Your Supabase anon/public key (safe to use in frontend)
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key-here';

// Clerk configuration (we'll phase this out)
export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';