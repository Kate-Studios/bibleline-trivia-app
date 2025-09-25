import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Brain, Star, Lightbulb } from 'lucide-react';
import { usePCMS } from '../contexts/PCMSContext';
import type { PCMSRecommendation } from '../contexts/PCMSContext';

export function RecommendationsCard() {
  const { recommendations, refreshRecommendations, isLoading, trackActivity } = usePCMS();
  const [displayedRecommendations, setDisplayedRecommendations] = useState<PCMSRecommendation[]>([]);

  useEffect(() => {
    if (recommendations.length > 0) {
      // Show top 3 recommendations
      setDisplayedRecommendations(recommendations.slice(0, 3));
    }
  }, [recommendations]);

  const handleRecommendationClick = async (recommendation: PCMSRecommendation) => {
    // Track interaction with recommendation
    await trackActivity('recommendation_clicked', `${recommendation.type}-${recommendation.content.substring(0, 50)}`);
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'verse':
        return <BookOpen className="h-5 w-5" />;
      case 'question':
        return <Brain className="h-5 w-5" />;
      case 'topic':
        return <Lightbulb className="h-5 w-5" />;
      default:
        return <Star className="h-5 w-5" />;
    }
  };

  const getRecommendationColor = (type: string) => {
    switch (type) {
      case 'verse':
        return 'text-purple-400 border-purple-400';
      case 'question':
        return 'text-blue-400 border-blue-400';
      case 'topic':
        return 'text-green-400 border-green-400';
      default:
        return 'text-sky-400 border-sky-400';
    }
  };

  if (isLoading) {
    return (
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100 flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-400" />
            Personalized Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-slate-700 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-slate-700 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (displayedRecommendations.length === 0) {
    return (
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100 flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-400" />
            Personalized Recommendations
          </CardTitle>
          <CardDescription className="text-slate-400">
            Complete some trivia questions to get personalized recommendations!
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={refreshRecommendations}
            variant="outline"
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Refresh Recommendations
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-slate-100 flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-400" />
          Personalized Recommendations
        </CardTitle>
        <CardDescription className="text-slate-400">
          Based on your activity and progress
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {displayedRecommendations.map((rec, index) => (
          <div
            key={index}
            className="p-4 bg-slate-700 rounded-lg border border-slate-600 hover:bg-slate-650 transition-colors cursor-pointer"
            onClick={() => handleRecommendationClick(rec)}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${getRecommendationColor(rec.type)} bg-opacity-20`}>
                {getRecommendationIcon(rec.type)}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${getRecommendationColor(rec.type)} capitalize`}
                  >
                    {rec.type}
                  </Badge>
                  <div className="flex items-center gap-1">
                    <Star className="h-3 w-3 text-yellow-400 fill-current" />
                    <span className="text-xs text-slate-400">
                      {Math.round(rec.score * 100)}% match
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-slate-200 text-sm leading-relaxed">
                    {rec.content}
                  </p>
                  {rec.reference && (
                    <p className="text-sky-400 text-xs mt-1 font-medium">
                      {rec.reference}
                    </p>
                  )}
                </div>
                <p className="text-slate-400 text-xs">
                  {rec.reason}
                </p>
              </div>
            </div>
          </div>
        ))}
        
        <div className="pt-2 border-t border-slate-600">
          <Button 
            onClick={refreshRecommendations}
            variant="ghost"
            size="sm"
            className="w-full text-slate-400 hover:text-slate-200 hover:bg-slate-700"
          >
            Refresh Recommendations
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}