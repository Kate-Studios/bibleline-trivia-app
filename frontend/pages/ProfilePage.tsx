import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '../contexts/AuthContext';
import { User, Crown, Zap, Target, Calendar, TrendingUp } from 'lucide-react';

interface GameStats {
  totalGamesPlayed: number;
  totalCorrectAnswers: number;
  averageScore: number;
  favoriteCategory: string;
  currentStreak: number;
}

export function ProfilePage() {
  const { user, getAuthenticatedBackend, refreshUser } = useAuth();
  const [stats, setStats] = useState<GameStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      if (!user) return;
      
      try {
        const authedBackend = getAuthenticatedBackend();
        const response = await authedBackend.game.getGameStats();
        setStats(response);
      } catch (error) {
        console.error('Failed to load stats:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
    refreshUser();
  }, [user, getAuthenticatedBackend, refreshUser]);

  if (!user) return null;

  const currentLevel = Math.floor(user.xp / 100);
  const xpForNextLevel = (currentLevel + 1) * 100;
  const xpProgress = ((user.xp % 100) / 100) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="h-12 w-12 text-primary" />
            </div>
            {user.isPremium && (
              <Crown className="absolute -top-2 -right-2 h-8 w-8 text-yellow-500" />
            )}
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
            {user.username}
            {user.isPremium && <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Premium</Badge>}
          </h1>
          <p className="text-muted-foreground">{user.email}</p>
          <p className="text-sm text-muted-foreground">
            Member since {new Date(user.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* XP and Level */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Zap className="h-5 w-5 text-blue-500" />
            <span>Experience & Level</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold">Level {currentLevel}</p>
              <p className="text-sm text-muted-foreground">{user.xp} XP total</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Next level</p>
              <p className="font-medium">{xpForNextLevel - user.xp} XP to go</p>
            </div>
          </div>
          <div className="space-y-2">
            <Progress value={xpProgress} className="w-full" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{user.xp % 100} XP</span>
              <span>100 XP</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Game Statistics */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Target className="h-5 w-5 text-green-500" />
              <span>Game Stats</span>
            </CardTitle>
            <CardDescription>Your trivia performance overview</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <div className="h-4 bg-muted rounded animate-pulse"></div>
                <div className="h-4 bg-muted rounded animate-pulse"></div>
                <div className="h-4 bg-muted rounded animate-pulse"></div>
              </div>
            ) : stats ? (
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Games Played</span>
                  <span className="font-medium">{stats.totalGamesPlayed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Correct Answers</span>
                  <span className="font-medium">{stats.totalCorrectAnswers}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Average Score</span>
                  <span className="font-medium">{stats.averageScore.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Favorite Category</span>
                  <Badge variant="outline">{stats.favoriteCategory}</Badge>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">No game data available yet. Play some games to see your stats!</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="h-5 w-5 text-orange-500" />
              <span>Current Streak</span>
            </CardTitle>
            <CardDescription>Keep up your daily scripture study!</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="text-4xl font-bold text-orange-500">{user.streak}</div>
              <p className="text-muted-foreground">
                {user.streak === 1 ? 'day' : 'days'} in a row
              </p>
              {user.streak > 0 && (
                <div className="text-sm text-muted-foreground">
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
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Jump into your next activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a href="/game" className="flex flex-col items-center p-4 rounded-lg border hover:bg-accent transition-colors">
              <Zap className="h-8 w-8 text-primary mb-2" />
              <span className="text-sm font-medium">Play Game</span>
            </a>
            <a href="/badges" className="flex flex-col items-center p-4 rounded-lg border hover:bg-accent transition-colors">
              <Target className="h-8 w-8 text-green-500 mb-2" />
              <span className="text-sm font-medium">View Badges</span>
            </a>
            <a href="/chat" className="flex flex-col items-center p-4 rounded-lg border hover:bg-accent transition-colors">
              <User className="h-8 w-8 text-blue-500 mb-2" />
              <span className="text-sm font-medium">Chat</span>
            </a>
            <a href="/premium" className="flex flex-col items-center p-4 rounded-lg border hover:bg-accent transition-colors">
              <Crown className="h-8 w-8 text-yellow-500 mb-2" />
              <span className="text-sm font-medium">Premium</span>
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
