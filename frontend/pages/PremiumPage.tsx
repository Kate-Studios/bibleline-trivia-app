import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { usePCMS } from '../contexts/PCMSContext';
import { PremiumFeaturesCard } from '../components/PremiumFeaturesCard';
import { Crown, Check, Users, Trophy, Star, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export function PremiumPage() {
  const { user } = useAuth();
  const { compoundValue } = usePCMS();
  const { toast } = useToast();
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkPremiumStatus = async () => {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from('users')
          .select('is_premium')
          .eq('id', user.id)
          .single();
          
        if (error) {
          console.error('Error checking premium status:', error);
        } else {
          setIsPremium(data?.is_premium || false);
        }
      } catch (error) {
        console.error('Failed to check premium status:', error);
      } finally {
        setLoading(false);
      }
    };

    checkPremiumStatus();
  }, [user]);

  const handleUpgrade = async () => {
    if (!user) return;

    setIsUpgrading(true);
    try {
      // Update user to premium in Supabase
      const { error } = await supabase
        .from('users')
        .update({ is_premium: true })
        .eq('id', user.id);

      if (error) {
        throw error;
      }

      toast({
        title: "Welcome to Premium!",
        description: "You now have access to all premium features.",
      });

      // Refresh the page to show premium status
      window.location.reload();
    } catch (error) {
      console.error('Failed to upgrade:', error);
      toast({
        title: "Upgrade failed",
        description: "There was an error processing your upgrade. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsUpgrading(false);
    }
  };

  const premiumFeatures = [
    {
      icon: Trophy,
      title: "10 Exclusive Gold Badges",
      description: "Unlock epic golden badges available only to premium members."
    },
    {
      icon: Users,
      title: "Group Chats",
      description: "Create and join group chats with up to 5 participants."
    },
    {
      icon: Crown,
      title: "Premium Status",
      description: "Show off your premium status with special golden indicators."
    },
    {
      icon: Star,
      title: "Priority Support",
      description: "Get faster response times for any questions or issues."
    }
  ];

  if (loading) {
    return (
      <div className="text-center text-slate-400 py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mx-auto mb-4"></div>
        <p>Loading premium status...</p>
      </div>
    );
  }

  if (isPremium) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <Crown className="h-16 w-16 text-yellow-400" />
          </div>
          <h1 className="text-3xl font-bold text-slate-100">You're a Premium Member!</h1>
          <p className="text-slate-400">
            Thank you for supporting BibleLine. Enjoy all your premium benefits!
          </p>
          <Badge variant="secondary" className="bg-yellow-900/50 border-yellow-700 text-yellow-300 text-lg px-4 py-2">
            Premium Active
          </Badge>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Traditional Premium Features */}
          <div className="space-y-6">
            {premiumFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-slate-100">
                      <Icon className="h-5 w-5 text-yellow-400" />
                      <span>{feature.title}</span>
                      <Check className="h-4 w-4 text-green-400" />
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-400">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {/* PCSM Feature Unlocks */}
          <PremiumFeaturesCard />
        </div>

        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-8 text-center space-y-4">
            <Trophy className="h-12 w-12 text-yellow-400 mx-auto" />
            <h3 className="text-xl font-semibold text-slate-100">Keep Growing in Faith</h3>
            <p className="text-slate-400">
              Continue your scripture journey with exclusive premium content and features.
            </p>
            <div className="flex justify-center space-x-4">
              <Button asChild className="bg-sky-600 hover:bg-sky-500 text-white">
                <Link to="/game">Play a Game</Link>
              </Button>
              <Button variant="outline" asChild className="border-slate-600 text-slate-200 hover:bg-slate-700">
                <Link to="/badges">View Gold Badges</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <Crown className="h-16 w-16 text-yellow-400" />
        </div>
        <h1 className="text-3xl font-bold text-slate-100">Upgrade to Premium</h1>
        <p className="text-slate-400">
          Unlock exclusive features and enhance your scripture learning experience.
        </p>
      </div>

      <Card className="border-2 border-yellow-400 bg-slate-800/50">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Badge className="bg-yellow-500 text-white text-lg px-4 py-2">
              Limited Time Offer
            </Badge>
          </div>
          <CardTitle className="text-2xl text-slate-100">Premium Membership</CardTitle>
          <CardDescription className="text-slate-400">
            Get access to all premium features
          </CardDescription>
          <div className="text-4xl font-bold text-sky-400 mt-4">
            Free
            <span className="text-lg text-slate-400 font-normal"> for now</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <Button 
            onClick={handleUpgrade} 
            disabled={isUpgrading}
            size="lg" 
            className="w-full bg-yellow-500 hover:bg-yellow-600 text-slate-900 font-bold"
          >
            <Crown className="mr-2 h-5 w-5" />
            {isUpgrading ? "Upgrading..." : "Upgrade to Premium"}
          </Button>
          
          <div className="text-center text-sm text-slate-400">
            <p>✨ Instant activation • No payment needed</p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Traditional Premium Features */}
          <div className="lg:col-span-2 grid md:grid-cols-2 gap-6">
            {premiumFeatures.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Card key={index} className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2 text-slate-100">
                      <Icon className="h-5 w-5 text-yellow-400" />
                      <span>{feature.title}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-slate-400">{feature.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {/* Current PCSM Progress */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-slate-100 flex items-center gap-2">
                <Target className="h-5 w-5 text-green-400" />
                Your Progress
              </CardTitle>
              <CardDescription className="text-slate-400">
                Unlock features with Knowledge Points
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center space-y-2">
                <div className="text-2xl font-bold text-sky-400">
                  {compoundValue.toLocaleString()}
                </div>
                <div className="text-sm text-slate-400">Knowledge Points</div>
              </div>
              
              <div className="space-y-2">
                <div className="text-sm text-slate-300">Next Unlock:</div>
                {compoundValue < 50 ? (
                  <div className="text-sm text-slate-400">
                    Premium Themes at 50 points ({50 - compoundValue} to go)
                  </div>
                ) : compoundValue < 100 ? (
                  <div className="text-sm text-slate-400">
                    Advanced Questions at 100 points ({100 - compoundValue} to go)
                  </div>
                ) : compoundValue < 250 ? (
                  <div className="text-sm text-slate-400">
                    Custom Study Plans at 250 points ({250 - compoundValue} to go)
                  </div>
                ) : (
                  <div className="text-sm text-green-400">
                    Great progress! Check the features section for more unlocks.
                  </div>
                )}
              </div>
              
              <Button asChild size="sm" className="w-full bg-sky-600 hover:bg-sky-500">
                <Link to="/game">Play to Earn Points</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
        
        {/* PCSM Feature Unlocks Section */}
        <PremiumFeaturesCard />
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100">Feature Comparison</CardTitle>
          <CardDescription className="text-slate-400">See what's included with premium</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-sm font-medium border-b border-slate-700 pb-2 text-slate-300">
              <div>Feature</div>
              <div className="text-center">Free</div>
              <div className="text-center text-yellow-400">Premium</div>
            </div>
            
            {[
              { feature: "Bible Trivia Games", free: true, premium: true },
              { feature: "Standard Badges (20)", free: true, premium: true },
              { feature: "1:1 Messaging", free: true, premium: true },
              { feature: "XP & Progression", free: true, premium: true },
              { feature: "Gold Badges (10)", free: false, premium: true },
              { feature: "Group Chats", free: false, premium: true },
              { feature: "Premium Status", free: false, premium: true },
              { feature: "Priority Support", free: false, premium: true },
            ].map((row, index) => (
              <div key={index} className="grid grid-cols-3 gap-4 text-sm py-2 border-b border-slate-800 text-slate-300">
                <div>{row.feature}</div>
                <div className="text-center">
                  {row.free ? <Check className="h-4 w-4 text-green-400 mx-auto" /> : "-"}
                </div>
                <div className="text-center">
                  {row.premium ? <Check className="h-4 w-4 text-green-400 mx-auto" /> : "-"}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
