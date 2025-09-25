import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { User, Crown, Zap, Target, Calendar } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface UserProfile {
  id: string;
  email: string;
  username: string;
  full_name?: string;
  xp: number;
  streak: number;
  is_premium: boolean;
  last_played_at?: string;
  created_at: string;
}

export function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();
          
        if (error) {
          console.error('Error loading profile:', error);
        } else {
          setProfile(data);
        }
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

  const currentLevel = Math.floor((profile?.xp || 0) / 100);
  const xpForNextLevel = (currentLevel + 1) * 100;
  const xpProgress = (((profile?.xp || 0) % 100) / 100) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 bg-sky-600 rounded-full flex items-center justify-center">
              <User className="h-12 w-12 text-white" />
            </div>
            {profile?.is_premium && (
              <Crown className="absolute -top-2 -right-2 h-8 w-8 text-yellow-400" />
            )}
          </div>
        </div>
        
        <div>
          <h1 className="text-3xl font-bold text-slate-100">
            {profile?.full_name || profile?.username || user.email}
          </h1>
          <p className="text-slate-400">@{profile?.username || 'user'}</p>
          {profile?.is_premium && (
            <Badge className="mt-2 bg-yellow-600 text-yellow-100">
              <Crown className="h-3 w-3 mr-1" />
              Premium Member
            </Badge>
          )}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center">
              <Zap className="h-4 w-4 mr-2" />
              Experience
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">{profile?.xp || 0}</div>
            <p className="text-xs text-slate-400">Level {currentLevel}</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center">
              <Target className="h-4 w-4 mr-2" />
              Streak
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-100">{profile?.streak || 0}</div>
            <p className="text-xs text-slate-400">days</p>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400 flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Member Since
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold text-slate-100">
              {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'Unknown'}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Account</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-slate-100">{profile?.is_premium ? 'Premium' : 'Free'}</div>
            <p className="text-xs text-slate-400">Plan</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100">Recent Activity</CardTitle>
          <CardDescription className="text-slate-400">
            Your latest Bible trivia sessions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-slate-400 text-center py-8">
            No recent activity to display. Start playing to see your progress here!
          </p>
        </CardContent>
      </Card>
    </div>
  );
}