import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import type { Badge as BadgeType, UserBadge, BadgeRarity } from '~backend/badges/badges';
import { Trophy, Crown, Star, Award, Lock, Check, Loader2 } from 'lucide-react';

export function BadgesPage() {
  const { user, getAuthenticatedBackend, isSignedIn } = useAuth();
  const { toast } = useToast();
  const [allBadges, setAllBadges] = useState<BadgeType[]>([]);
  const [userBadges, setUserBadges] = useState<UserBadge[]>([]);
  const [filteredBadges, setFilteredBadges] = useState<BadgeType[]>([]);
  const [rarityFilter, setRarityFilter] = useState<BadgeRarity | 'all'>('all');
  const [showPremiumOnly, setShowPremiumOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingBadges, setIsCheckingBadges] = useState(false);

  const loadBadges = async () => {
    if (!user || !isSignedIn) {
      console.log('User not signed in, cannot load badges');
      setIsLoading(false);
      return;
    }
    
    try {
      console.log('Loading badges...');
      const backend = getAuthenticatedBackend();
      const response = await backend.badges.getBadges({ 
        rarity: rarityFilter === 'all' ? undefined : rarityFilter,
        premiumOnly: showPremiumOnly || undefined
      });
      console.log('Badges loaded:', response);
      setAllBadges(response.allBadges);
      setUserBadges(response.userBadges);
    } catch (error: any) {
      console.error('Failed to load badges:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to load badges.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const checkForNewBadges = async () => {
    if (!user || !isSignedIn) return;
    
    setIsCheckingBadges(true);
    try {
      console.log('Checking for new badges...');
      const backend = getAuthenticatedBackend();
      const response = await backend.badges.checkForNewBadges();
      console.log('Badge check result:', response);
      
      if (response.unlockedBadges.length > 0) {
        toast({
          title: "New Badge Unlocked!",
          description: `You've unlocked ${response.unlockedBadges.length} new badge${response.unlockedBadges.length > 1 ? 's' : ''}!`,
        });
        // Reload badges to show the new ones
        await loadBadges();
      } else {
        toast({
          title: "No New Badges",
          description: "Keep playing to unlock more badges!",
        });
      }
    } catch (error: any) {
      console.error('Failed to check badges:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to check for new badges.",
        variant: "destructive",
      });
    } finally {
      setIsCheckingBadges(false);
    }
  };

  useEffect(() => {
    if (isSignedIn) {
      loadBadges();
    }
  }, [user, isSignedIn, rarityFilter, showPremiumOnly]);

  useEffect(() => {
    let filtered = allBadges;

    if (rarityFilter !== 'all') {
      filtered = filtered.filter(badge => badge.rarity === rarityFilter);
    }

    if (showPremiumOnly) {
      filtered = filtered.filter(badge => badge.isPremiumExclusive);
    }

    setFilteredBadges(filtered);
  }, [allBadges, rarityFilter, showPremiumOnly]);

  const getRarityIcon = (rarity: BadgeRarity) => {
    switch (rarity) {
      case 'common': return Star;
      case 'uncommon': return Award;
      case 'rare': return Trophy;
      case 'epic': return Crown;
    }
  };

  const getRarityColor = (rarity: BadgeRarity, isPremium: boolean = false) => {
    if (isPremium) {
      return 'text-yellow-400';
    }
    switch (rarity) {
      case 'common': return 'text-slate-400';
      case 'uncommon': return 'text-green-400';
      case 'rare': return 'text-sky-400';
      case 'epic': return 'text-purple-400';
    }
  };

  const getRarityBg = (rarity: BadgeRarity, isPremium: boolean = false) => {
    if (isPremium) {
      return 'bg-yellow-900/20 border-yellow-700';
    }
    switch (rarity) {
      case 'common': return 'bg-slate-800 border-slate-600';
      case 'uncommon': return 'bg-green-900/20 border-green-700';
      case 'rare': return 'bg-sky-900/20 border-sky-700';
      case 'epic': return 'bg-purple-900/20 border-purple-700';
    }
  };

  const isUnlocked = (badgeId: string) => {
    return userBadges.some(ub => ub.badgeId === badgeId);
  };

  const canAccessBadge = (badge: BadgeType) => {
    if (badge.isPremiumExclusive && !user?.isPremium) {
      return false;
    }
    return true;
  };

  if (!isSignedIn) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <Trophy className="h-16 w-16 text-slate-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2 text-slate-200">Please sign in</h2>
          <p className="text-slate-400">You need to be signed in to view your badges.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading badges...</p>
        </div>
      </div>
    );
  }

  const unlockedCount = userBadges.length;
  const totalAccessibleBadges = allBadges.filter(badge => canAccessBadge(badge)).length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold text-slate-100">Badge Collection</h1>
        <p className="text-slate-400">
          Unlock badges by completing challenges and achieving milestones
        </p>
        <div className="flex justify-center items-center space-x-4">
          <Badge variant="secondary" className="text-lg px-4 py-2 bg-slate-700 text-slate-200">
            {unlockedCount} / {totalAccessibleBadges} Unlocked
          </Badge>
          <Button 
            onClick={checkForNewBadges}
            disabled={isCheckingBadges}
            size="sm"
            className="bg-sky-600 hover:bg-sky-500 text-white"
          >
            {isCheckingBadges ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                <Trophy className="mr-2 h-4 w-4" />
                Check for New Badges
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100">Filters</CardTitle>
          <CardDescription className="text-slate-400">Filter badges by rarity and type</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block text-slate-200">Rarity</label>
              <Select value={rarityFilter} onValueChange={(value: BadgeRarity | 'all') => setRarityFilter(value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="all">All Rarities</SelectItem>
                  <SelectItem value="common">Common</SelectItem>
                  <SelectItem value="uncommon">Uncommon</SelectItem>
                  <SelectItem value="rare">Rare</SelectItem>
                  <SelectItem value="epic">Epic</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant={showPremiumOnly ? "default" : "outline"}
                onClick={() => setShowPremiumOnly(!showPremiumOnly)}
                className={`flex items-center space-x-2 ${
                  showPremiumOnly 
                    ? 'bg-yellow-600 hover:bg-yellow-500 text-white' 
                    : 'border-slate-600 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Crown className="h-4 w-4" />
                <span>Gold Premium</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredBadges.map((badge) => {
          const Icon = getRarityIcon(badge.rarity);
          const unlocked = isUnlocked(badge.id);
          const accessible = canAccessBadge(badge);

          return (
            <Card 
              key={badge.id} 
              className={`relative transition-all hover:shadow-md bg-slate-800 border-slate-700 ${
                unlocked 
                  ? getRarityBg(badge.rarity, badge.isPremiumExclusive)
                  : !accessible
                  ? 'bg-slate-800/50 border-dashed border-slate-600'
                  : 'bg-slate-800'
              }`}
            >
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-full ${
                    unlocked 
                      ? getRarityBg(badge.rarity, badge.isPremiumExclusive)
                      : 'bg-slate-700'
                  }`}>
                    <Icon className={`h-6 w-6 ${
                      unlocked 
                        ? getRarityColor(badge.rarity, badge.isPremiumExclusive)
                        : 'text-slate-500'
                    }`} />
                  </div>
                  <div className="flex items-center space-x-2">
                    {badge.isPremiumExclusive && (
                      <Crown className="h-4 w-4 text-yellow-400" />
                    )}
                    {unlocked && (
                      <Check className="h-5 w-5 text-green-400" />
                    )}
                    {!accessible && (
                      <Lock className="h-4 w-4 text-slate-500" />
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <CardTitle className={`text-lg ${
                    !accessible ? 'text-slate-500' : 'text-slate-100'
                  }`}>
                    {badge.name}
                  </CardTitle>
                  <div className="flex items-center space-x-2">
                    <Badge 
                      variant="outline" 
                      className={`${getRarityColor(badge.rarity, badge.isPremiumExclusive)} capitalize border-slate-600`}
                    >
                      {badge.rarity}
                    </Badge>
                    {badge.isPremiumExclusive && (
                      <Badge 
                        variant="outline" 
                        className="text-yellow-400 border-yellow-600 bg-yellow-900/20"
                      >
                        Gold
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className={`text-sm ${
                    !accessible ? 'text-slate-500' : 'text-slate-300'
                  }`}>
                    {badge.description}
                  </p>
                  <div className="text-xs text-slate-400">
                    <strong>Unlock condition:</strong> {badge.unlockCondition}
                  </div>
                  {badge.isPremiumExclusive && !user?.isPremium && (
                    <div className="text-xs text-yellow-300 bg-yellow-900/20 border border-yellow-700 p-2 rounded">
                      Premium membership required for gold badges
                    </div>
                  )}
                  {unlocked && (
                    <div className="text-xs text-green-300 bg-green-900/20 border border-green-700 p-2 rounded">
                      Unlocked on {new Date(userBadges.find(ub => ub.badgeId === badge.id)?.unlockedAt || '').toLocaleDateString()}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredBadges.length === 0 && (
        <div className="text-center py-12">
          <Trophy className="h-16 w-16 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-slate-200">No badges found</h3>
          <p className="text-slate-400">Try adjusting your filters to see more badges.</p>
        </div>
      )}
    </div>
  );
}
