import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Book } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";

export function FirebaseForgotPasswordPage() {
  const { resetPassword } = useFirebaseAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await resetPassword(email.trim());

      setMessage(
        "If an account exists, password reset instructions will be sent."
      );
    } catch {
      setMessage(
        "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center text-sky-400">
          <Book className="mx-auto h-8 w-8" />
          <h1 className="text-2xl font-bold">BibleLine</h1>
        </div>

        <Card className="bg-slate-800 border-slate-700 text-slate-100">
          <CardHeader>
            <CardTitle>Reset Password</CardTitle>
          </CardHeader>

          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              <Label htmlFor="email">Email Address</Label>

              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-slate-700 border-slate-600"
              />

              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-sky-600 hover:bg-sky-500"
              >
                {loading ? "Sending..." : "Reset Password"}
              </Button>

              {message && <p role="status">{message}</p>}

              <Link
                to="/auth/signin"
                className="block text-center text-sky-400"
              >
                Back to Sign In
              </Link>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}