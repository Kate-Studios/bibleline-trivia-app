// The Clerk publishable key, to initialize Clerk.
// This is loaded from the VITE_CLERK_PUBLISHABLE_KEY environment variable.
// You can get this key from your Clerk Dashboard.
export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "";

// Log for debugging (remove in production)
if (import.meta.env.DEV) {
  console.log('Clerk publishable key loaded:', clerkPublishableKey ? 'Yes' : 'No');
  if (!clerkPublishableKey) {
    console.error('VITE_CLERK_PUBLISHABLE_KEY is missing from environment variables');
  }
}
