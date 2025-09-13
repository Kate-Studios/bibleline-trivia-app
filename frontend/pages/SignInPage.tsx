import { SignIn } from "@clerk/clerk-react";

export function SignInPage() {
  return (
    <div className="flex justify-center items-center py-12">
      <SignIn path="/sign-in" routing="path" signUpUrl="/sign-up" afterSignInUrl="/" />
    </div>
  );
}
