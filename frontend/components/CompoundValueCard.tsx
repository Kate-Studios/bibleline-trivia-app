import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Trophy } from 'lucide-react';
import { usePCMS } from '../contexts/PCMSContext';

export function CompoundValueCard() {
  const { compoundValue, isLoading } = usePCMS();

  // Calculate user level and progress to next level
  const level = Math.floor(compoundValue / 50);
  const progressToNextLevel = (compoundValue % 50) / 50 * 100;
  const nextLevelThreshold = (level + 1) * 50;

  // Calculate tier based on compound value
  const getTier = (value: number) => {
    if (value >= 1000) return { name: 'Master Scholar', color: 'text-purple-400 border-purple-400' };
    if (value >= 500) return { name: 'Bible Expert', color: 'text-yellow-400 border-yellow-400' };
    if (value >= 250) return { name: 'Scripture Student', color: 'text-blue-400 border-blue-400' };
    if (value >= 100) return { name: 'Seeker', color: 'text-green-400 border-green-400' };
    return { name: 'Beginner', color: 'text-slate-400 border-slate-400' };
  };

  const currentTier = getTier(compoundValue);

  if (isLoading) {
    return (
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-green-400" />
            Your Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 animate-pulse">
            <div className="h-8 bg-slate-700 rounded w-1/2"></div>
            <div className="h-4 bg-slate-700 rounded"></div>
            <div className="h-6 bg-slate-700 rounded w-1/3"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-slate-100 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-green-400" />
          Your Progress
        </CardTitle>
        <CardDescription className="text-slate-400">
          Build your knowledge and unlock features
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Compound Value Display */}
        <div className="text-center space-y-2">
          <div className="text-3xl font-bold text-sky-400">
            {compoundValue.toLocaleString()}
          </div>
          <div className="text-sm text-slate-400">Knowledge Points</div>
        </div>

        {/* Current Tier */}
        <div className="flex items-center justify-center">
          <Badge variant="outline" className={`${currentTier.color} px-3 py-1`}>
            <Trophy className="h-4 w-4 mr-1" />
            {currentTier.name}
          </Badge>
        </div>

        {/* Level Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-slate-400">Level {level}</span>
            <span className="text-slate-400">Level {level + 1}</span>
          </div>
          <Progress 
            value={progressToNextLevel} 
            className="h-2"
          />
          <div className="text-center text-xs text-slate-500">
            {nextLevelThreshold - compoundValue} points to next level
          </div>
        </div>

        {/* Point Breakdown */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-600">
          <div className="text-center">
            <div className="text-sm text-slate-400">Questions</div>
            <div className="text-lg font-semibold text-slate-200">
              +1 pt each
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm text-slate-400">Correct</div>
            <div className="text-lg font-semibold text-green-400">
              +5 pts
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-sm text-slate-400">Complete Game</div>
            <div className="text-lg font-semibold text-blue-400">
              +10 pts
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm text-slate-400">Daily Streak</div>
            <div className="text-lg font-semibold text-purple-400">
              +15 pts
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}