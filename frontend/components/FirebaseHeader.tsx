import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";
import { Book, Crown, Users, LogOut } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

export function FirebaseHeader() {
  const { user, signOut } = useFirebaseAuth();
  const { toast } = useToast();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      toast({
        title: "Sign Out Failed",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <header className="border-b border-slate-700 bg-slate-800/95">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <Book className="h-8 w-8 text-sky-400" />
          <span className="text-2xl font-bold text-sky-400">
            BibleLine
          </span>
        </Link>

        <nav className="hidden md:flex items-center space-x-6">
          {user && (
            <>
              <Link to="/game">Play</Link>
              <Link to="/badges">Badges</Link>
              <Link to="/community">Community</Link>
              <Link to="/friends" className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                Friends
              </Link>
              <Link to="/premium" className="flex items-center gap-1">
                <Crown className="h-4 w-4" />
                Premium
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center space-x-4">
          {!user ? (
            <>
              <Link to="/auth/signin">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>

              <Link to="/auth/signup">
                <Button size="sm" className="bg-sky-600 text-white">
                  Sign Up
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link to="/profile" className="text-sm text-slate-300">
                {user.displayName || user.email}
              </Link>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleSignOut}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}