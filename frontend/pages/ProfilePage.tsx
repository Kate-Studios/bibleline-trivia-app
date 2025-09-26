import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/AuthContext';
import { User, Crown, Zap, Target, Calendar } from 'lucide-react';
import { LevelProgressCard } from '../components/LevelProgressCard';
import backend from '~backend/client';

import type { UserProfile } from '~backend/auth/auth';

export function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;
      
      try {
        const response = await backend.auth.getProfile();
        setProfile(response);
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, [user]);

  if (!user) {
    return (
      <div className="text-center text-slate-400 py-12">
        <User className="h-16 w-16 mx-auto mb-4 text-slate-500" />
        <h2 className="text-xl font-semibold mb-2">Please log in</h2>
        <p>You need to be signed in to view your profile.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="text-center text-slate-400 py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
        <p>Loading profile...</p>
      </div>
    );
  }

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const days = Math.floor(diffInHours / 24);
    return `${days}d ago`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 bg-sky-600 rounded-full flex items-center justify-center">
              <User className="h-12 w-12 text-white" />
            </div>
            {profile?.isPremium && (
              <Crown className="absolute -top-2 -right-2 h-8 w-8 text-yellow-400" />
            )}
          </div>
        </div>
        
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {profile?.username || user?.username || 'User'}
          </h1>
          <p className="text-muted-foreground">@{profile?.username || 'user'}</p>
          {profile?.isPremium && (
            <Badge className="mt-2 bg-yellow-600 text-yellow-100">
              <Crown className="h-3 w-3 mr-1" />
              Premium Member
            </Badge>
          )}
        </div>
      </div>

      {/* Level Progress */}
      <LevelProgressCard />

      {/* Stats Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Zap className="h-4 w-4 mr-2" />
              Experience
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{profile?.xp || 0}</div>
            <p className="text-xs text-muted-foreground">Level {profile?.level || 1}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Target className="h-4 w-4 mr-2" />
              Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{profile?.streak || 0}</div>
            <p className="text-xs text-muted-foreground">days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Member Since
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold text-foreground">
              {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'Unknown'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Account</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-foreground">{profile?.isPremium ? 'Premium' : 'Free'}</div>
            <p className="text-xs text-muted-foreground">Plan</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground">Recent Activity</CardTitle>
          <CardDescription className="text-muted-foreground">
            Your latest Bible trivia sessions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-2">
              No recent activity to display. Start playing to see your progress here!
            </p>
            {profile?.lastPlayedAt && (
              <p className="text-xs text-muted-foreground">
                Last played: {formatTimeAgo(new Date(profile.lastPlayedAt))}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}