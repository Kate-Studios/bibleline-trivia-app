import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Lock, Unlock, Star, Crown, Zap } from 'lucide-react';
import { usePCMS } from '../contexts/PCMSContext';

interface PremiumFeature {
  id: string;
  name: string;
  description: string;
  requiredValue: number;
  icon: string;
  category: 'basic' | 'advanced' | 'premium';
}

const PREMIUM_FEATURES: PremiumFeature[] = [
  {
    id: 'premium_themes',
    name: 'Premium Themes',
    description: 'Unlock beautiful custom themes and colors for your interface',
    requiredValue: 50,
    icon: '🎨',
    category: 'basic'
  },
  {
    id: 'advanced_questions',
    name: 'Advanced Questions',
    description: 'Access to harder questions and expert-level biblical knowledge',
    requiredValue: 100,
    icon: '🧠',
    category: 'basic'
  },
  {
    id: 'unlimited_hints',
    name: 'Unlimited Hints',
    description: 'Get unlimited hints during trivia questions',
    requiredValue: 300,
    icon: '💡',
    category: 'advanced'
  },
  {
    id: 'custom_study_plans',
    name: 'Custom Study Plans',
    description: 'Create personalized study plans based on your interests',
    requiredValue: 250,
    icon: '📚',
    category: 'advanced'
  },
  {
    id: 'detailed_analytics',
    name: 'Detailed Analytics',
    description: 'View comprehensive statistics about your learning progress',
    requiredValue: 500,
    icon: '📊',
    category: 'advanced'
  },
  {
    id: 'expert_commentary',
    name: 'Expert Commentary',
    description: 'Access to detailed explanations and biblical commentary',
    requiredValue: 750,
    icon: '📖',
    category: 'premium'
  },
  {
    id: 'personalized_devotions',
    name: 'Personalized Devotions',
    description: 'AI-generated daily devotions based on your learning journey',
    requiredValue: 1000,
    icon: '🙏',
    category: 'premium'
  },
  {
    id: 'offline_mode',
    name: 'Offline Mode',
    description: 'Download questions for offline study and practice',
    requiredValue: 1500,
    icon: '📱',
    category: 'premium'
  }
];

export function PremiumFeaturesCard() {
  const { compoundValue, unlockFeature, checkFeatureUnlocked, isLoading: pcmsLoading } = usePCMS();
  const { toast } = useToast();
  const [unlockedFeatures, setUnlockedFeatures] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState<Set<string>>(new Set());
  const [featuresChecked, setFeaturesChecked] = useState(false);

  useEffect(() => {
    // Only check features after PCSM has finished loading
    if (!pcmsLoading && !featuresChecked) {
      checkUnlockedFeatures();
    }
  }, [pcmsLoading, featuresChecked]);

  const checkUnlockedFeatures = async () => {
    try {
      const checks = await Promise.allSettled(
        PREMIUM_FEATURES.map(async (feature) => {
          try {
            const isUnlocked = await checkFeatureUnlocked(feature.id);
            return { id: feature.id, unlocked: isUnlocked };
          } catch (error) {
            console.warn(`Failed to check feature ${feature.id}:`, error);
            return { id: feature.id, unlocked: false };
          }
        })
      );
      
      const unlocked = new Set(
        checks
          .filter((result): result is PromiseFulfilledResult<{id: string, unlocked: boolean}> => 
            result.status === 'fulfilled'
          )
          .map(result => result.value)
          .filter(check => check.unlocked)
          .map(check => check.id)
      );
      setUnlockedFeatures(unlocked);
      setFeaturesChecked(true);
    } catch (error) {
      console.error('Error checking unlocked features:', error);
      // Set as checked anyway to prevent infinite retries
      setFeaturesChecked(true);
    }
  };

  const handleUnlockFeature = async (feature: PremiumFeature) => {
    if (compoundValue < feature.requiredValue) {
      toast({
        title: "Insufficient Knowledge Points",
        description: `You need ${feature.requiredValue} points to unlock this feature. You currently have ${compoundValue} points.`,
        variant: "destructive"
      });
      return;
    }

    setIsLoading(prev => new Set(prev).add(feature.id));

    try {
      const success = await unlockFeature(feature.id);
      
      if (success) {
        setUnlockedFeatures(prev => new Set(prev).add(feature.id));
        toast({
          title: "Feature Unlocked!",
          description: `${feature.name} has been unlocked successfully.`,
        });
      } else {
        toast({
          title: "Unlock Failed",
          description: "There was an error unlocking this feature. The feature unlock may still work locally.",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error unlocking feature:', error);
      toast({
        title: "Network Error", 
        description: "Unable to connect to servers. Your progress is saved locally.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(prev => {
        const newSet = new Set(prev);
        newSet.delete(feature.id);
        return newSet;
      });
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'basic':
        return 'text-green-400 border-green-400';
      case 'advanced':
        return 'text-blue-400 border-blue-400';
      case 'premium':
        return 'text-purple-400 border-purple-400';
      default:
        return 'text-slate-400 border-slate-400';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'basic':
        return <Star className="h-4 w-4" />;
      case 'advanced':
        return <Zap className="h-4 w-4" />;
      case 'premium':
        return <Crown className="h-4 w-4" />;
      default:
        return <Star className="h-4 w-4" />;
    }
  };

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-slate-100 flex items-center gap-2">
          <Crown className="h-5 w-5 text-yellow-400" />
          Premium Features
        </CardTitle>
        <CardDescription className="text-slate-400">
          Unlock features with your Knowledge Points (Current: {compoundValue.toLocaleString()})
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!featuresChecked && pcmsLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="p-4 rounded-lg border border-slate-600 bg-slate-700/50">
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 bg-slate-600 rounded"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-600 rounded w-3/4"></div>
                      <div className="h-3 bg-slate-600 rounded w-1/2"></div>
                      <div className="h-8 bg-slate-600 rounded w-20"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          PREMIUM_FEATURES.map((feature) => {
            const isUnlocked = unlockedFeatures.has(feature.id);
            const canUnlock = compoundValue >= feature.requiredValue;
            const isUnlocking = isLoading.has(feature.id);

            return (
              <div
                key={feature.id}
                className={`p-4 rounded-lg border transition-all ${
                  isUnlocked 
                    ? 'bg-green-900/20 border-green-700' 
                    : canUnlock
                    ? 'bg-slate-700 border-slate-600 hover:bg-slate-650'
                    : 'bg-slate-700/50 border-slate-600/50'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="text-2xl">{feature.icon}</div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className={`font-medium ${isUnlocked ? 'text-green-400' : 'text-slate-200'}`}>
                        {feature.name}
                      </h3>
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getCategoryColor(feature.category)} capitalize`}
                      >
                        {getCategoryIcon(feature.category)}
                        <span className="ml-1">{feature.category}</span>
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-400">
                      {feature.description}
                    </p>
                    <div className="flex items-center justify-between">
                      <div className="text-sm">
                        <span className="text-slate-400">Required: </span>
                        <span className={`font-medium ${canUnlock ? 'text-green-400' : 'text-red-400'}`}>
                          {feature.requiredValue.toLocaleString()} points
                        </span>
                      </div>
                      {isUnlocked ? (
                        <div className="flex items-center gap-1 text-green-400">
                          <Unlock className="h-4 w-4" />
                          <span className="text-sm font-medium">Unlocked</span>
                        </div>
                      ) : (
                        <Button
                          onClick={() => handleUnlockFeature(feature)}
                          disabled={!canUnlock || isUnlocking}
                          size="sm"
                          className={
                            canUnlock 
                              ? "bg-sky-600 hover:bg-sky-500 text-white"
                              : "bg-slate-600 text-slate-400 cursor-not-allowed"
                          }
                        >
                          {isUnlocking ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                              Unlocking...
                            </>
                          ) : (
                            <>
                              <Lock className="h-4 w-4 mr-1" />
                              {canUnlock ? 'Unlock' : 'Locked'}
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}