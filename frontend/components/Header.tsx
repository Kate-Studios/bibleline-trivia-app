import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '../contexts/AuthContext';
import { Book, User, LogOut, Crown } from 'lucide-react';

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="border-b border-slate-700 bg-slate-800/95 backdrop-blur supports-[backdrop-filter]:bg-slate-800/60">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <Book className="h-8 w-8 text-sky-400" />
          <span className="text-2xl font-bold text-sky-400">BibleLine</span>
        </Link>

        <nav className="hidden md:flex items-center space-x-6">
          {isAuthenticated && (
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
              <Link to="/premium" className="text-slate-200 hover:text-sky-400 transition-colors flex items-center space-x-1">
                <Crown className="h-4 w-4" />
                <span>Premium</span>
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center space-x-4">
          {isAuthenticated ? (
            <>
              <div className="flex items-center space-x-2">
                {user?.isPremium && (
                  <Crown className="h-4 w-4 text-red-400" title="Premium Member" />
                )}
                <span className="text-sm font-medium text-slate-300">{user?.xp} XP</span>
              </div>
              <Link to="/profile">
                <Button variant="ghost" size="sm" className="flex items-center space-x-2 text-slate-200 hover:text-sky-400 hover:bg-slate-700">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">{user?.username}</span>
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="text-slate-200 hover:text-sky-400 hover:bg-slate-700">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline ml-2">Logout</span>
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm" className="text-slate-200 hover:text-sky-400 hover:bg-slate-700">Login</Button>
              </Link>
              <Link to="/signup">
                <Button size="sm" className="bg-sky-600 hover:bg-sky-500 text-white">Sign Up</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
