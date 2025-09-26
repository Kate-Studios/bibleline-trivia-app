import { useState, useEffect } from 'react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, Trophy, Target, Star, Lock, CheckCircle } from 'lucide-react';
import backend from '~backend/client';
import type { LevelRequirement, Milestone } from '~backend/auth/auth';

import type { GetLevelInfoResponse } from '~backend/auth/auth';

type LevelInfo = GetLevelInfoResponse;

interface MilestonesData {
  allMilestones: Milestone[];
  completedMilestones: string[];
  progress: { [milestoneId: string]: number };
}

export function LevelProgressCard() {
  const [levelInfo, setLevelInfo] = useState<LevelInfo | null>(null);
  const [milestonesData, setMilestonesData] = useState<MilestonesData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [levelResponse, milestonesResponse] = await Promise.all([
        backend.auth.getLevelInfo(),
        backend.auth.getMilestones()
      ]);
      setLevelInfo(levelResponse);
      setMilestonesData(milestonesResponse);
    } catch (error) {
      console.error('Failed to load level data:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkForUpdates = async () => {
    try {
      await backend.auth.checkForNewMilestones();
      await loadData(); // Refresh data
    } catch (error) {
      console.error('Failed to check for updates:', error);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading || !levelInfo) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded"></div>
            <div className="h-4 bg-muted rounded w-3/4"></div>
            <div className="h-8 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatTimeRemaining = (hours: number) => {
    if (hours < 24) return `${hours}h`;
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
  };

  const getCurrentXPForLevel = (level: number) => {
    if (level <= 1) return 0;
    return Math.round(100 * Math.pow(1.5, level - 1) / 50) * 50;
  };

  const currentLevelXP = getCurrentXPForLevel(levelInfo.currentLevel);
  const nextLevelXP = levelInfo.nextLevelRequirement?.xpRequired || getCurrentXPForLevel(levelInfo.currentLevel + 1);
  const xpProgress = Math.max(0, levelInfo.currentXP - currentLevelXP);
  const xpNeeded = nextLevelXP - currentLevelXP;
  const progressPercentage = Math.min(100, (xpProgress / xpNeeded) * 100);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-500" />
          Level {levelInfo.currentLevel}
        </CardTitle>
        <CardDescription>
          {levelInfo.currentXP.toLocaleString()} XP • Account age: {formatTimeRemaining(levelInfo.accountAgeHours)}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="progress" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="progress">Level Progress</TabsTrigger>
            <TabsTrigger value="milestones">Milestones</TabsTrigger>
          </TabsList>

          <TabsContent value="progress" className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Level {levelInfo.currentLevel}</span>
                <span>Level {levelInfo.currentLevel + 1}</span>
              </div>
              <Progress value={progressPercentage} className="h-3" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{xpProgress.toLocaleString()} / {xpNeeded.toLocaleString()} XP</span>
                <span>{progressPercentage.toFixed(1)}%</span>
              </div>
            </div>

            {levelInfo.nextLevelRequirement && (
              <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
                <h4 className="font-medium flex items-center gap-2">
                  {levelInfo.canLevelUp ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <Lock className="h-4 w-4 text-orange-500" />
                  )}
                  Requirements for Level {levelInfo.nextLevelRequirement.level}
                </h4>

                {/* XP Requirement */}
                <div className="flex items-center gap-2 text-sm">
                  <Star className="h-4 w-4" />
                  <span className={levelInfo.currentXP >= levelInfo.nextLevelRequirement.xpRequired ? 'text-green-600' : 'text-muted-foreground'}>
                    {levelInfo.nextLevelRequirement.xpRequired.toLocaleString()} XP
                  </span>
                  {levelInfo.currentXP >= levelInfo.nextLevelRequirement.xpRequired && (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                </div>

                {/* Time Requirement */}
                {levelInfo.nextLevelRequirement.timeRequirementHours > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4" />
                    <span className={levelInfo.accountAgeHours >= levelInfo.nextLevelRequirement.timeRequirementHours ? 'text-green-600' : 'text-muted-foreground'}>
                      Account age: {formatTimeRemaining(levelInfo.nextLevelRequirement.timeRequirementHours)}
                    </span>
                    {levelInfo.accountAgeHours >= levelInfo.nextLevelRequirement.timeRequirementHours ? (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    ) : (
                      <span className="text-xs text-orange-600">
                        ({formatTimeRemaining(levelInfo.nextLevelRequirement.timeRequirementHours - levelInfo.accountAgeHours)} remaining)
                      </span>
                    )}
                  </div>
                )}

                {/* Achievement Requirements */}
                {levelInfo.nextLevelRequirement.requiredAchievements.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Trophy className="h-4 w-4" />
                      <span>Required Achievements:</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {levelInfo.nextLevelRequirement.requiredAchievements.map((achievement) => (
                        <Badge 
                          key={achievement} 
                          variant={levelInfo.missingRequirements?.achievements.includes(achievement) ? "secondary" : "default"}
                          className="text-xs"
                        >
                          {achievement.replace('badge-', '').replace(/-/g, ' ')}
                          {!levelInfo.missingRequirements?.achievements.includes(achievement) && (
                            <CheckCircle className="h-3 w-3 ml-1" />
                          )}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Milestone Requirements */}
                {levelInfo.nextLevelRequirement.requiredMilestones.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Target className="h-4 w-4" />
                      <span>Required Milestones:</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {levelInfo.nextLevelRequirement.requiredMilestones.map((milestone) => (
                        <Badge 
                          key={milestone} 
                          variant={levelInfo.missingRequirements?.milestones.includes(milestone) ? "secondary" : "default"}
                          className="text-xs"
                        >
                          {milestone.replace('milestone-', '').replace(/-/g, ' ')}
                          {!levelInfo.missingRequirements?.milestones.includes(milestone) && (
                            <CheckCircle className="h-3 w-3 ml-1" />
                          )}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {levelInfo.canLevelUp && (
                  <Button onClick={checkForUpdates} className="w-full">
                    Check for Level Up
                  </Button>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="milestones" className="space-y-4">
            {milestonesData && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-medium">Milestones</h4>
                  <Badge variant="outline">
                    {milestonesData.completedMilestones.length} / {milestonesData.allMilestones.length}
                  </Badge>
                </div>
                
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {milestonesData.allMilestones.map((milestone) => {
                    const isCompleted = milestonesData.completedMilestones.includes(milestone.id);
                    const progress = milestonesData.progress[milestone.id] || 0;
                    const progressPercentage = Math.min(100, (progress / milestone.targetValue) * 100);
                    
                    return (
                      <div key={milestone.id} className="p-3 border rounded-lg space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h5 className="font-medium text-sm">{milestone.name}</h5>
                              {isCompleted && <CheckCircle className="h-4 w-4 text-green-500" />}
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">{milestone.description}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-1">
                          <Progress value={progressPercentage} className="h-2" />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>{progress} / {milestone.targetValue}</span>
                            <span>{progressPercentage.toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                <Button onClick={checkForUpdates} variant="outline" className="w-full">
                  Check for New Milestones
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}