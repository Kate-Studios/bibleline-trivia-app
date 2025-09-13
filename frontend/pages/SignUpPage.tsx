import { SignUp } from "@clerk/clerk-react";

export function SignUpPage() {
  return (
    <div className="flex justify-center items-center py-12">
      <SignUp path="/sign-up" routing="path" signInUrl="/sign-in" afterSignUpUrl="/" />
    </div>
  );
}
