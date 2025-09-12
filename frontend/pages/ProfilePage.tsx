import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '../contexts/AuthContext';
import { useBackend } from '../hooks/useBackend';
import { User, Crown, Zap, Target, Calendar, MessageSquare, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';

interface GameStats {
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  averageScore: number;
  favoriteCategory: string;
  currentStreak: number;
}

export function ProfilePage() {
  const { user, isAuthenticated, refreshUser } = useAuth();
  const backend = useBackend();
  const [stats, setStats] = useState<GameStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!user || !isAuthenticated) return;

      setIsLoading(true);
      try {
        const [statsResponse] = await Promise.all([
          backend.game.getGameStats(),
          refreshUser()
        ]);
        setStats(statsResponse);
      } catch (error) {
        console.error('Failed to load profile data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [user?.id, isAuthenticated, backend, refreshUser]);

  if (!isAuthenticated) {
    return <div className="text-center text-slate-400">Please log in to view your profile.</div>;
  }

  if (!user) return null;

  const currentLevel = Math.floor(user.xp / 100);
  const xpForNextLevel = (currentLevel + 1) * 100;
  const xpProgress = ((user.xp % 100) / 100) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 bg-slate-800 border-2 border-slate-700 rounded-full flex items-center justify-center">
              <User className="h-12 w-12 text-sky-400" />
            </div>
            {user.isPremium && (
              <Crown className="absolute -top-2 -right-2 h-8 w-8 text-yellow-400" />
            )}
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center justify-center gap-2 text-slate-100">
            {user.username}
            {user.isPremium && (
              <Badge variant="secondary" className="bg-yellow-900/50 border-yellow-700 text-yellow-300">
                Premium
              </Badge>
            )}
          </h1>
          <p className="text-slate-400">{user.email}</p>
          <p className="text-sm text-slate-400">
            Member since {new Date(user.createdAt).toLocaleDateString()}
          </p>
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
              <p className="text-sm text-slate-400">{user.xp} XP total</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Next level</p>
              <p className="font-medium text-slate-200">{xpForNextLevel - user.xp} XP to go</p>
            </div>
          </div>
          <div className="space-y-2">
            <Progress value={xpProgress} className="w-full [&>div]:bg-sky-500 bg-slate-700" />
            <div className="flex justify-between text-xs text-slate-400">
              <span>{user.xp % 100} XP</span>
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
              <div className="text-4xl font-bold text-orange-400">{user.streak}</div>
              <p className="text-slate-400">
                {user.streak === 1 ? 'day' : 'days'} in a row
              </p>
              {user.streak > 0 && (
                <div className="text-sm text-slate-400">
                  {user.streak >= 7 ? "Amazing dedication! 🔥" 
                   : user.streak >= 3 ? "Keep it up! 💪"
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
