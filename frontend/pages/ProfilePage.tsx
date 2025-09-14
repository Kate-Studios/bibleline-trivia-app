import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '../contexts/AuthContext';
import { User, Crown, Zap, Target, Calendar, MessageSquare, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUser } from '@clerk/clerk-react';
import { supabase } from '../lib/supabaseClient';

interface GameStats {
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  averageScore: number;
  favoriteCategory: string;
  currentStreak: number;
}

interface SupabaseUserStats {
  id: string;
  email: string;
  created_at: string;
  // Add other fields as needed
}

export function ProfilePage() {
  const { user: appUser, isSignedIn, refreshUser, getAuthenticatedBackend } = useAuth();
  const { user: clerkUser } = useUser();
  const backend = getAuthenticatedBackend();
  const [stats, setStats] = useState<GameStats | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!appUser || !isSignedIn) return;

      setIsLoading(true);
      try {
        // Load game stats from backend
        const [statsResponse] = await Promise.all([
          backend.game.getGameStats(),
          refreshUser()
        ]);
        setStats(statsResponse);

        // Test Supabase connection by getting current user
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) {
          console.log('Supabase auth error (expected for now):', error.message);
        } else if (user) {
          console.log('Supabase user found:', user);
          setSupabaseUser(user as any);
        } else {
          console.log('No Supabase user session found');
        }

        // Test Supabase by attempting to fetch from a hypothetical user_stats table
        try {
          const { data, error } = await supabase
            .from('user_stats')
            .select('*')
            .eq('user_id', appUser.id)
            .single();
          
          if (error) {
            console.log('Supabase query error (expected if table doesn\'t exist):', error.message);
          } else {
            console.log('Supabase user_stats data:', data);
          }
        } catch (supabaseError) {
          console.log('Supabase connection test completed. Error expected if no tables exist yet:', supabaseError);
        }

      } catch (error) {
        console.error('Failed to load profile data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (isSignedIn && appUser) {
      loadData();
    }
  }, [appUser, isSignedIn, backend, refreshUser]);

  if (!isSignedIn) {
    return <div className="text-center text-slate-400">Please log in to view your profile.</div>;
  }

  if (isLoading || !appUser || !clerkUser) return (
    <div className="text-center text-slate-400">Loading profile...</div>
  );

  const currentLevel = Math.floor(appUser.xp / 100);
  const xpForNextLevel = (currentLevel + 1) * 100;
  const xpProgress = ((appUser.xp % 100) / 100) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <img src={clerkUser.imageUrl} alt={clerkUser.username || 'User'} className="w-24 h-24 rounded-full border-2 border-sky-400" />
            {appUser.isPremium && (
              <Crown className="absolute -top-2 -right-2 h-8 w-8 text-yellow-400" />
            )}
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center justify-center gap-2 text-slate-100">
            {appUser.username}
            {appUser.isPremium && (
              <Badge variant="secondary" className="bg-yellow-900/50 border-yellow-700 text-yellow-300">
                Premium
              </Badge>
            )}
          </h1>
          <p className="text-slate-400">{appUser.email}</p>
          <p className="text-sm text-slate-400">
            Member since {new Date(appUser.createdAt).toLocaleDateString()}
          </p>
          {supabaseUser && (
            <p className="text-xs text-green-400">
              ✓ Supabase connected (User ID: {supabaseUser.id.substring(0, 8)}...)
            </p>
          )}
        </div>
      </div>

      {/* XP and Level */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-slate-100">
            <Zap className="h-5 w-5 text-sky-400" />
            <span>Experience & Level</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold text-slate-100">Level {currentLevel}</p>
              <p className="text-sm text-slate-400">{appUser.xp} XP total</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Next level</p>
              <p className="font-medium text-slate-200">{xpForNextLevel - appUser.xp} XP to go</p>
            </div>
          </div>
          <div className="space-y-2">
            <Progress value={xpProgress} className="w-full [&>div]:bg-sky-500 bg-slate-700" />
            <div className="flex justify-between text-xs text-slate-400">
              <span>{appUser.xp % 100} XP</span>
              <span>100 XP</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Game Statistics */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Target className="h-5 w-5 text-green-400" />
              <span>Game Stats</span>
            </CardTitle>
            <CardDescription className="text-slate-400">Your trivia performance overview</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <div className="h-4 bg-slate-700 rounded animate-pulse"></div>
                <div className="h-4 bg-slate-700 rounded animate-pulse"></div>
                <div className="h-4 bg-slate-700 rounded animate-pulse"></div>
              </div>
            ) : stats ? (
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-slate-400">Games Played</span>
                  <span className="font-medium text-slate-200">{stats.totalGamesPlayed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Correct Answers</span>
                  <span className="font-medium text-slate-200">{stats.totalCorrectAnswers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Average Score</span>
                  <span className="font-medium text-slate-200">{stats.averageScore.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Favorite Category</span>
                  <Badge variant="outline" className="border-slate-600 text-slate-300">{stats.favoriteCategory}</Badge>
                </div>
              </div>
            ) : (
              <p className="text-slate-400">No game data available yet. Play some games to see your stats!</p>
            )}
          </CardContent>
        </Card>

        {/* Streak Card */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-slate-100">
              <Calendar className="h-5 w-5 text-orange-400" />
              <span>Current Streak</span>
            </CardTitle>
            <CardDescription className="text-slate-400">Keep up your daily scripture study!</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="text-4xl font-bold text-orange-400">{appUser.streak}</div>
              <p className="text-slate-400">
                {appUser.streak === 1 ? 'day' : 'days'} in a row
              </p>
              {appUser.streak > 0 && (
                <div className="text-sm text-slate-400">
                  {appUser.streak >= 7 ? "Amazing dedication! 🔥" 
                   : appUser.streak >= 3 ? "Keep it up! 💪"
                   : "Great start! ⭐"}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100">Quick Actions</CardTitle>
          <CardDescription className="text-slate-400">Jump into your next activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link to="/game" className="flex flex-col items-center p-4 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <Zap className="h-8 w-8 text-sky-400 mb-2" />
              <span className="text-sm font-medium text-slate-200">Play Game</span>
            </Link>
            <Link to="/badges" className="flex flex-col items-center p-4 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <Trophy className="h-8 w-8 text-green-400 mb-2" />
              <span className="text-sm font-medium text-slate-200">View Badges</span>
            </Link>
            <Link to="/chat" className="flex flex-col items-center p-4 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <MessageSquare className="h-8 w-8 text-blue-400 mb-2" />
              <span className="text-sm font-medium text-slate-200">Chat</span>
            </Link>
            <Link to="/premium" className="flex flex-col items-center p-4 rounded-lg border border-slate-700 bg-slate-800/50 hover:bg-slate-700/50 transition-colors">
              <Crown className="h-8 w-8 text-yellow-400 mb-2" />
              <span className="text-sm font-medium text-slate-200">Premium</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
