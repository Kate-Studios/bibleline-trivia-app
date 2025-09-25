import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Trophy, Star, Crown, Users, Lock, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface BadgeType {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition_type: string;
  condition_value: number;
  created_at: string;
}

interface UserBadge {
  id: number;
  user_id: string;
  badge_id: string;
  earned_at: string;
  badge: BadgeType;
}

export function BadgesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [allBadges, setAllBadges] = useState<BadgeType[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  const loadBadges = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Load all badges
      const { data: badges, error: badgesError } = await supabase
        .from('badges')
        .select('*')
        .order('created_at', { ascending: true });

      if (badgesError) {
        throw badgesError;
      }

      setAllBadges(badges || []);

      // Load user's earned badges
      const { data: userBadgesData, error: userBadgesError } = await supabase
        .from('user_badges')
        .select(`
          *,
          badge:badges(*)
        `)
        .eq('user_id', user.id);

      if (userBadgesError) {
        throw userBadgesError;
      }

      setUserBadges(userBadgesData || []);
    } catch (error: any) {
      console.error('Failed to load badges:', error);
      toast({
        title: "Error",
        description: "Failed to load badges. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadBadges();
    }
  }, [user]);

  const isEarned = (badgeId: string) => {
    return userBadges.some(ub => ub.badge_id === badgeId);
  };

  const getEarnedDate = (badgeId: string) => {
    const userBadge = userBadges.find(ub => ub.badge_id === badgeId);
    return userBadge ? new Date(userBadge.earned_at).toLocaleDateString() : null;
  };

  const filteredBadges = allBadges.filter(badge => {
    if (activeTab === 'earned') {
      return isEarned(badge.id);
    }
    if (activeTab === 'unearned') {
      return !isEarned(badge.id);
    }
    return true; // 'all' tab
  });

  if (!user) {
    return (
      <div className="text-center text-slate-400 py-12">
        <Trophy className="h-16 w-16 mx-auto mb-4 text-slate-500" />
        <h2 className="text-xl font-semibold mb-2">Please log in</h2>
        <p>You need to be signed in to view badges.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="text-center text-slate-400 py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
        <p>Loading badges...</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Achievement Badges</h1>
        <p className="text-slate-400 max-w-2xl mx-auto">
          Earn badges by playing games, learning scripture, and engaging with the community. 
          Track your progress and show off your achievements!
        </p>
      </div>

      {/* Badge Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <CheckCircle className="h-8 w-8 text-green-400" />
              <div>
                <p className="text-2xl font-bold text-slate-100">{userBadges.length}</p>
                <p className="text-sm text-slate-400">Badges Earned</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <Trophy className="h-8 w-8 text-yellow-400" />
              <div>
                <p className="text-2xl font-bold text-slate-100">{allBadges.length}</p>
                <p className="text-sm text-slate-400">Total Available</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <Star className="h-8 w-8 text-sky-400" />
              <div>
                <p className="text-2xl font-bold text-slate-100">
                  {allBadges.length > 0 ? Math.round((userBadges.length / allBadges.length) * 100) : 0}%
                </p>
                <p className="text-sm text-slate-400">Completion</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Badge Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 bg-slate-800">
          <TabsTrigger value="all" className="data-[state=active]:bg-slate-700">
            All Badges ({allBadges.length})
          </TabsTrigger>
          <TabsTrigger value="earned" className="data-[state=active]:bg-slate-700">
            Earned ({userBadges.length})
          </TabsTrigger>
          <TabsTrigger value="unearned" className="data-[state=active]:bg-slate-700">
            Not Earned ({allBadges.length - userBadges.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {filteredBadges.length === 0 ? (
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="p-12 text-center">
                <Trophy className="h-16 w-16 mx-auto mb-4 text-slate-500" />
                <h3 className="text-xl font-semibold text-slate-300 mb-2">No badges found</h3>
                <p className="text-slate-400">
                  {activeTab === 'earned' 
                    ? "Start playing games to earn your first badge!"
                    : "No badges match your current filter."}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredBadges.map((badge) => {
                const earned = isEarned(badge.id);
                const earnedDate = getEarnedDate(badge.id);
                
                return (
                  <Card 
                    key={badge.id} 
                    className={`border transition-all duration-200 ${
                      earned 
                        ? 'bg-gradient-to-br from-yellow-900/20 to-orange-900/20 border-yellow-700' 
                        : 'bg-slate-800 border-slate-700 opacity-75'
                    }`}
                  >
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div className="text-3xl">{badge.icon}</div>
                        {earned && (
                          <CheckCircle className="h-6 w-6 text-green-400" />
                        )}
                      </div>
                      <CardTitle className={`text-lg ${earned ? 'text-yellow-300' : 'text-slate-300'}`}>
                        {badge.name}
                      </CardTitle>
                      <CardDescription className="text-slate-400">
                        {badge.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="flex items-center justify-between text-sm">
                        <Badge variant="outline" className={`${
                          earned ? 'border-yellow-600 text-yellow-300' : 'border-slate-600 text-slate-400'
                        }`}>
                          {badge.condition_type.replace('_', ' ')} {badge.condition_value}
                        </Badge>
                        {earned && earnedDate && (
                          <span className="text-green-400">Earned {earnedDate}</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}