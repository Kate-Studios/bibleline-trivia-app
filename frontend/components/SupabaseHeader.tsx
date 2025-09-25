import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useUserProfile } from '../hooks/useSupabase';
import { Book, Crown, Zap, Users, LogOut } from 'lucide-react';

export function SupabaseHeader() {
  const { user, signOut } = useAuth();
  const { profile } = useUserProfile();

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <header className="border-b border-slate-700 bg-slate-800/95 backdrop-blur supports-[backdrop-filter]:bg-slate-800/60">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <Book className="h-8 w-8 text-sky-400" />
          <span className="text-2xl font-bold text-sky-400">BibleLine</span>
        </Link>

        <nav className="hidden md:flex items-center space-x-6">
          {user && (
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
            </>
          )}
        </nav>

        <div className="flex items-center space-x-4">
          {!user ? (
            <>
              <Link to="/auth/signin">
                <Button variant="ghost" size="sm" className="text-slate-200 hover:text-sky-400 hover:bg-slate-700">
                  Sign In
                </Button>
              </Link>
              <Link to="/auth/signup">
                <Button size="sm" className="bg-sky-600 hover:bg-sky-500 text-white">
                  Sign Up
                </Button>
              </Link>
            </>
          ) : (
            <>
              <div className="flex items-center space-x-2">
                {profile?.is_premium && (
                  <Crown className="h-4 w-4 text-yellow-400" />
                )}
                <Zap className="h-4 w-4 text-yellow-400" />
                <span className="text-sm font-medium text-slate-300">{profile?.xp ?? 0} XP</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm text-slate-300">{profile?.username || user.email}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSignOut}
                  className="text-slate-200 hover:text-sky-400 hover:bg-slate-700"
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}