import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useFirebaseAuth } from '../contexts/FirebaseAuthContext';
import { updateProfile } from 'firebase/auth';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Book } from 'lucide-react';

export function FirebaseSignUpPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { signUp } = useFirebaseAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (password !== confirmPassword) {
    toast({
      title: "Password Mismatch",
      description: "Passwords do not match.",
      variant: "destructive",
    });
    return;
  }

  if (password.length < 6 || !username.trim()) {
    toast({
      title: "Invalid Registration",
      description: "Enter a username and a password of at least 6 characters.",
      variant: "destructive",
    });
    return;
  }

  setIsLoading(true);

  try {
    const credential = await signUp(email, password);

    try {
      await updateProfile(credential.user, {
  displayName: username.trim(),
});

refreshUser();
         } catch {
      toast({
        title: "Account Created",
        description: "Your account was created, but your username could not be saved.",
      });
      navigate("/", { replace: true });
      return;
    }

    toast({
      title: "Welcome to BibleLine!",
      description: "Your account has been created successfully.",
    });

    navigate("/", { replace: true });
  } catch {
    toast({
      title: "Sign Up Failed",
      description: "Unable to create your account. Please try again.",
      variant: "destructive",
    });
  } finally {
    setIsLoading(false);
  }
};

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center space-x-2 text-sky-400">
            <Book className="h-8 w-8" />
            <span className="text-2xl font-bold">BibleLine</span>
          </Link>
          <p className="mt-2 text-slate-400">Start your faith journey today</p>
        </div>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-slate-100">Create Account</CardTitle>
            <CardDescription className="text-slate-400">
              Join thousands of believers growing in faith
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-slate-200">Username</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  required
                  className="bg-slate-700 border-slate-600 text-slate-200"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-200">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="bg-slate-700 border-slate-600 text-slate-200"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-200">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password"
                  required
                  className="bg-slate-700 border-slate-600 text-slate-200"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-slate-200">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  required
                  className="bg-slate-700 border-slate-600 text-slate-200"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-sky-600 hover:bg-sky-500"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-400">
                Already have an account?{' '}
                <Link to="/auth/signin" className="text-sky-400 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}