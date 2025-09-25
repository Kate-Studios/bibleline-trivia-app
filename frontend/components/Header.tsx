import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth as useAppAuth } from '../contexts/SupabaseAuthContext';
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { Book, Crown, Zap, Settings, Users } from 'lucide-react';

export function Header() {
  const { user } = useAppAuth();

  return (
    <header className="border-b border-slate-700 bg-slate-800/95 backdrop-blur supports-[backdrop-filter]:bg-slate-800/60">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <Book className="h-8 w-8 text-sky-400" />
          <span className="text-2xl font-bold text-sky-400">BibleLine</span>
        </Link>

        <nav className="hidden md:flex items-center space-x-6">
          <SignedIn>
            <>
              <Link to="/game" className="text-slate-200 hover:text-sky-400 transition-colors">
                Play
              </Link>
              <Link to="/badges" className="text-slate-200 hover:text-sky-400 transition-colors">
                Badges
              </Link>
              <Link to="/chat" className="text-slate-200 hover:text-sky-400 transition-colors">
                Chat
              </Link>
              <Link to="/friends" className="text-slate-200 hover:text-sky-400 transition-colors flex items-center space-x-1">
                <Users className="h-4 w-4" />
                <span>Friends</span>
              </Link>
              <Link to="/premium" className="text-slate-200 hover:text-sky-400 transition-colors flex items-center space-x-1">
                <Crown className="h-4 w-4" />
                <span>Premium</span>
              </Link>
              {process.env.NODE_ENV === 'development' && (
                <Link to="/error-logs" className="text-slate-200 hover:text-sky-400 transition-colors flex items-center space-x-1">
                  <Settings className="h-4 w-4" />
                  <span>Errors</span>
                </Link>
              )}
            </>
          </SignedIn>
        </nav>

        <div className="flex items-center space-x-4">
          <SignedOut>
            <Link to="/sign-in">
              <Button variant="ghost" size="sm" className="text-slate-200 hover:text-sky-400 hover:bg-slate-700">Login</Button>
            </Link>
            <Link to="/sign-up">
              <Button size="sm" className="bg-sky-600 hover:bg-sky-500 text-white">Sign Up</Button>
            </Link>
          </SignedOut>
          <SignedIn>
            <div className="flex items-center space-x-2">
              {user?.isPremium && (
                <Crown className="h-4 w-4 text-yellow-400" />
              )}
              <Zap className="h-4 w-4 text-yellow-400" />
              <span className="text-sm font-medium text-slate-300">{user?.xp ?? 0} XP</span>
            </div>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </div>
    </header>
  );
}
