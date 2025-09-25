// Replace these with your actual Supabase credentials from the dashboard
export const supabaseUrl = 'https://kipkqtgyocuiuaffmzca.supabase.co'
export const supabaseAnonKey = 'YOUR_CORRECT_ANON_KEY_HERE'

// Clerk configuration (legacy)
export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || '';

// Legacy config object for backward compatibility
export const config = {
  clerkPublishableKey,
  supabaseUrl,
  supabaseAnonKey,
  errorLogging: {
    enabled: false, // Disable for Supabase migration
    logToConsole: false,
    sendToBackend: false,
  }
};