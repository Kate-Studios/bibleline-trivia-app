// The Clerk publishable key, to initialize Clerk.
// This is loaded from the VITE_CLERK_PUBLISHABLE_KEY environment variable.
// You can get this key from your Clerk Dashboard.
// In your local environment, you should create a `frontend/.env.local` file
// and add the following line:
// VITE_CLERK_PUBLISHABLE_KEY=your_publishable_key_here

export const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "";

// Log for debugging (remove in production)
if (import.meta.env.DEV) {
  console.log('Clerk publishable key loaded:', clerkPublishableKey ? 'Yes' : 'No');
  console.log('Environment variables:', import.meta.env);
}
