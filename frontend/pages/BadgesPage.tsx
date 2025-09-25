import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Trophy, Star, Crown, Users, Lock, CheckCircle, Gem, Zap, Shield, Sparkles } from 'lucide-react';
import backend from '~backend/client';
import type { Badge as BadgeType, UserBadge, BadgeRarity } from '~backend/badges/badges';

export function BadgesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [allBadges, setAllBadges] = useState<BadgeType[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<BadgeRarity | 'all' | 'earned'>('all');

  const loadBadges = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      const response = await backend.badges.getBadges({});
      setAllBadges(response.allBadges);
      setUserBadges(response.userBadges);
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
    return userBadges.some(ub => ub.badgeId === badgeId);
  };

  const getEarnedDate = (badgeId: string) => {
    const userBadge = userBadges.find(ub => ub.badgeId === badgeId);
    return userBadge ? new Date(userBadge.unlockedAt).toLocaleDateString() : null;
  };

  const getRarityIcon = (rarity: BadgeRarity) => {
    switch (rarity) {
      case 'common': return <Star className="h-5 w-5" />;
      case 'uncommon': return <Gem className="h-5 w-5" />;
      case 'rare': return <Shield className="h-5 w-5" />;
      case 'epic': return <Crown className="h-5 w-5" />;
      default: return <Star className="h-5 w-5" />;
    }
  };

  const getRarityColors = (rarity: BadgeRarity, earned: boolean) => {
    const baseOpacity = earned ? '' : ' opacity-60';
    switch (rarity) {
      case 'common':
        return {
          card: earned ? 'bg-gradient-to-br from-slate-700/40 to-slate-800/40 border-slate-500' : 'bg-slate-800 border-slate-600',
          text: earned ? 'text-slate-200' : 'text-slate-400',
          badge: 'border-slate-400 text-slate-300',
          icon: 'text-slate-300'
        };
      case 'uncommon':
        return {
          card: earned ? 'bg-gradient-to-br from-green-900/30 to-emerald-900/30 border-green-600' : 'bg-slate-800 border-slate-600',
          text: earned ? 'text-green-200' : 'text-slate-400',
          badge: 'border-green-500 text-green-300',
          icon: 'text-green-400'
        };
      case 'rare':
        return {
          card: earned ? 'bg-gradient-to-br from-blue-900/30 to-indigo-900/30 border-blue-600' : 'bg-slate-800 border-slate-600',
          text: earned ? 'text-blue-200' : 'text-slate-400',
          badge: 'border-blue-500 text-blue-300',
          icon: 'text-blue-400'
        };
      case 'epic':
        return {
          card: earned ? 'bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-purple-600' : 'bg-slate-800 border-slate-600',
          text: earned ? 'text-purple-200' : 'text-slate-400',
          badge: 'border-purple-500 text-purple-300',
          icon: 'text-purple-400'
        };
      default:
        return {
          card: 'bg-slate-800 border-slate-600',
          text: 'text-slate-400',
          badge: 'border-slate-400 text-slate-300',
          icon: 'text-slate-300'
        };
    }
  };

  const getBadgesByRarity = (rarity: BadgeRarity) => {
    return allBadges.filter(badge => badge.rarity === rarity);
  };

  const getEarnedBadgesByRarity = (rarity: BadgeRarity) => {
    return userBadges.filter(ub => ub.badge.rarity === rarity);
  };

  const filteredBadges = allBadges.filter(badge => {
    if (activeTab === 'earned') {
      return isEarned(badge.id);
    }
    if (activeTab === 'common' || activeTab === 'uncommon' || activeTab === 'rare' || activeTab === 'epic') {
      return badge.rarity === activeTab;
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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3">
              <Crown className="h-8 w-8 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-slate-100">{getEarnedBadgesByRarity('epic').length}</p>
                <p className="text-sm text-slate-400">Epic Badges</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Badge Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab as any}>
        <TabsList className="grid w-full grid-cols-6 bg-slate-800">
          <TabsTrigger value="all" className="data-[state=active]:bg-slate-700">
            All ({allBadges.length})
          </TabsTrigger>
          <TabsTrigger value="earned" className="data-[state=active]:bg-slate-700">
            Earned ({userBadges.length})
          </TabsTrigger>
          <TabsTrigger value="common" className="data-[state=active]:bg-slate-700 text-slate-300">
            <Star className="h-4 w-4 mr-1" />
            Common ({getBadgesByRarity('common').length})
          </TabsTrigger>
          <TabsTrigger value="uncommon" className="data-[state=active]:bg-slate-700 text-green-300">
            <Gem className="h-4 w-4 mr-1" />
            Uncommon ({getBadgesByRarity('uncommon').length})
          </TabsTrigger>
          <TabsTrigger value="rare" className="data-[state=active]:bg-slate-700 text-blue-300">
            <Shield className="h-4 w-4 mr-1" />
            Rare ({getBadgesByRarity('rare').length})
          </TabsTrigger>
          <TabsTrigger value="epic" className="data-[state=active]:bg-slate-700 text-purple-300">
            <Crown className="h-4 w-4 mr-1" />
            Epic ({getBadgesByRarity('epic').length})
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
                const colors = getRarityColors(badge.rarity, earned);
                
                return (
                  <Card 
                    key={badge.id} 
                    className={`border transition-all duration-200 hover:scale-105 ${colors.card} ${!earned ? 'opacity-75' : ''}`}
                  >
                    <CardHeader className="pb-4">
                      <div className="flex items-center justify-between">
                        <div className={`flex items-center space-x-2 ${colors.icon}`}>
                          {getRarityIcon(badge.rarity)}
                          <span className="text-xs font-medium uppercase tracking-wider">
                            {badge.rarity}
                          </span>
                        </div>
                        {earned && (
                          <CheckCircle className="h-6 w-6 text-green-400" />
                        )}
                        {badge.isPremiumExclusive && (
                          <Crown className="h-5 w-5 text-yellow-400" />
                        )}
                      </div>
                      <CardTitle className={`text-lg ${colors.text}`}>
                        {badge.name}
                      </CardTitle>
                      <CardDescription className="text-slate-400">
                        {badge.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-2">
                        <Badge variant="outline" className={colors.badge}>
                          {badge.unlockCondition}
                        </Badge>
                        {earned && earnedDate && (
                          <div className="flex items-center space-x-1 text-sm text-green-400">
                            <CheckCircle className="h-4 w-4" />
                            <span>Earned {earnedDate}</span>
                          </div>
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