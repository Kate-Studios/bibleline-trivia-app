// Configuration for the frontend application

// Clerk configuration
export const clerkPublishableKey = process.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_test_bWFueS1jYWxmLTc4LmNsZXJrLmFjY291bnRzLmRldiQ';

export const config = {
  // Clerk configuration (already in use)
  clerk: {
    publishableKey: clerkPublishableKey
  },
  
  // Error logging configuration
  errorLogging: {
    enabled: true,
    logToConsole: true,
    sendToBackend: true
  },
  
  // Supabase configuration for PCSM plugin
  supabase: {
    // Your Supabase project URL - replace with your actual URL
    url: process.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co',
    // Your Supabase anon public key - replace with your actual key
    anonKey: process.env.VITE_SUPABASE_ANON_KEY || 'your-supabase-anon-key'
  },
  
  // PCSM Plugin configuration
  pcsm: {
    // Base URL for PCSM edge functions
    baseUrl: process.env.VITE_SUPABASE_URL ? `${process.env.VITE_SUPABASE_URL}/functions/v1` : 'https://your-project.supabase.co/functions/v1'
  }
};