import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '../contexts/AuthContext';
import { Crown, Check, Users, Trophy, Star, Zap } from 'lucide-react';

export function PremiumPage() {
  const { user, refreshUser, getAuthenticatedBackend } = useAuth();
  const { toast } = useToast();
  const [isUpgrading, setIsUpgrading] = useState(false);

  const handleUpgrade = async () => {
    if (!user) return;

    setIsUpgrading(true);
    try {
      const authedBackend = getAuthenticatedBackend();
      await authedBackend.auth.upgradeToPremium();
      await refreshUser();
      toast({
        title: "Welcome to Premium!",
        description: "You now have access to all premium features.",
      });
    } catch (error) {
      console.error('Failed to upgrade:', error);
      toast({
        title: "Upgrade failed",
        description: "Please try again later.",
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
      description: "Unlock epic golden badges available only to premium members"
    },
    {
      icon: Users,
      title: "Group Chats",
      description: "Create and join group chats with up to 5 participants"
    },
    {
      icon: Crown,
      title: "Premium Status",
      description: "Show off your premium status with special golden indicators"
    },
    {
      icon: Star,
      title: "Priority Support",
      description: "Get faster response times for any questions or issues"
    }
  ];

  if (user?.isPremium) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <Crown className="h-16 w-16 text-yellow-500" />
          </div>
          <h1 className="text-3xl font-bold">You're a Premium Member!</h1>
          <p className="text-muted-foreground">
            Thank you for supporting BibleLine. Enjoy all your premium benefits!
          </p>
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 text-lg px-4 py-2">
            Premium Active
          </Badge>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {premiumFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Icon className="h-5 w-5 text-yellow-500" />
                    <span>{feature.title}</span>
                    <Check className="h-4 w-4 text-green-500" />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <Trophy className="h-12 w-12 text-yellow-500 mx-auto" />
            <h3 className="text-xl font-semibold">Keep Growing in Faith</h3>
            <p className="text-muted-foreground">
              Continue your scripture journey with exclusive premium content and features.
            </p>
            <div className="flex justify-center space-x-4">
              <Button asChild>
                <a href="/game">Play Premium Games</a>
              </Button>
              <Button variant="outline" asChild>
                <a href="/badges">View Gold Badges</a>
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
          <Crown className="h-16 w-16 text-yellow-500" />
        </div>
        <h1 className="text-3xl font-bold">Upgrade to Premium</h1>
        <p className="text-muted-foreground">
          Unlock exclusive features and enhance your scripture learning experience
        </p>
      </div>

      {/* Pricing Card */}
      <Card className="border-2 border-yellow-200">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Badge className="bg-yellow-500 text-white text-lg px-4 py-2">
              Limited Time Offer
            </Badge>
          </div>
          <CardTitle className="text-2xl">Premium Membership</CardTitle>
          <CardDescription>
            Get access to all premium features
          </CardDescription>
          <div className="text-4xl font-bold text-primary mt-4">
            Free
            <span className="text-lg text-muted-foreground font-normal"> for now</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <Button 
            onClick={handleUpgrade} 
            disabled={isUpgrading}
            size="lg" 
            className="w-full bg-yellow-500 hover:bg-yellow-600"
          >
            <Crown className="mr-2 h-5 w-5" />
            {isUpgrading ? "Upgrading..." : "Upgrade to Premium"}
          </Button>
          
          <div className="text-center text-sm text-muted-foreground">
            <p>✨ Instant activation • Cancel anytime • No hidden fees</p>
          </div>
        </CardContent>
      </Card>

      {/* Features Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {premiumFeatures.map((feature, index) => {
          const Icon = feature.icon;
          return (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Icon className="h-5 w-5 text-yellow-500" />
                  <span>{feature.title}</span>
                  <Crown className="h-4 w-4 text-yellow-500" />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">{feature.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Comparison</CardTitle>
          <CardDescription>See what's included with premium</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4 text-sm font-medium border-b pb-2">
              <div>Feature</div>
              <div className="text-center">Free</div>
              <div className="text-center">Premium</div>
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
              <div key={index} className="grid grid-cols-3 gap-4 text-sm py-2 border-b border-muted">
                <div>{row.feature}</div>
                <div className="text-center">
                  {row.free ? <Check className="h-4 w-4 text-green-500 mx-auto" /> : "-"}
                </div>
                <div className="text-center">
                  {row.premium ? <Check className="h-4 w-4 text-green-500 mx-auto" /> : "-"}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* CTA */}
      <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
        <CardContent className="p-8 text-center space-y-4">
          <Zap className="h-12 w-12 text-yellow-500 mx-auto" />
          <h3 className="text-xl font-semibold">Ready to Unlock Gold Badges?</h3>
          <p className="text-muted-foreground">
            Join the premium community and unlock 10 exclusive golden badges today.
          </p>
          <Button 
            onClick={handleUpgrade} 
            disabled={isUpgrading}
            size="lg" 
            className="bg-yellow-500 hover:bg-yellow-600"
          >
            <Crown className="mr-2 h-5 w-5" />
            {isUpgrading ? "Upgrading..." : "Get Premium Now"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
