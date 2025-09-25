// Replace these with your actual Supabase credentials from the dashboard
export const supabaseUrl = 'https://kipkqtgyocuiuaffmzca.supabase.co'
export const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpcGtxdGd5b2N1aXVhZmZtemNhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg3NzI3MTcsImV4cCI6MjA3NDM0ODcxN30.9UzroZ0QyYdlsZyKPy_SHmB-H2JQmDwbA715XZUOpso'

// Log credentials for debugging
console.log('Supabase URL:', supabaseUrl);
console.log('Supabase Key (first 20 chars):', supabaseAnonKey.substring(0, 20) + '...');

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
