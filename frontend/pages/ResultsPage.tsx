import React, { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/AuthContext';
import { Trophy, Star, Zap, RotateCcw, Home } from 'lucide-react';

interface ResultsState {
  score: number;
  totalQuestions: number;
  totalXP: number;
  gameType: string;
  difficulty: string;
}

export function ResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  
  const state = location.state as ResultsState;

  useEffect(() => {
    // Refresh user data to update XP display
    refreshUser();
  }, [refreshUser]);

  if (!state) {
    return (
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <h1 className="text-3xl font-bold">No Results Found</h1>
        <p className="text-muted-foreground">Please start a new game to see your results.</p>
        <Link to="/game">
          <Button>Start New Game</Button>
        </Link>
      </div>
    );
  }

  const { score, totalQuestions, totalXP, gameType, difficulty } = state;
  const percentage = Math.round((score / totalQuestions) * 100);
  
  const getPerformanceLevel = () => {
    if (percentage >= 90) return { level: 'Excellent', color: 'text-green-500', icon: Trophy };
    if (percentage >= 75) return { level: 'Great', color: 'text-blue-500', icon: Star };
    if (percentage >= 50) return { level: 'Good', color: 'text-yellow-500', icon: Zap };
    return { level: 'Keep Practicing', color: 'text-orange-500', icon: RotateCcw };
  };

  const performance = getPerformanceLevel();
  const PerformanceIcon = performance.icon;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <PerformanceIcon className={`h-16 w-16 ${performance.color}`} />
        </div>
        <h1 className="text-3xl font-bold">Game Complete!</h1>
        <p className="text-xl text-muted-foreground">{performance.level}</p>
      </div>

      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Your Results</CardTitle>
          <CardDescription>Here's how you performed in this game</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score Circle */}
          <div className="text-center space-y-2">
            <div className="relative inline-flex items-center justify-center w-32 h-32 rounded-full border-8 border-primary/20">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">{percentage}%</div>
                <div className="text-sm text-muted-foreground">Score</div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-primary/5 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-primary">{score}</div>
              <div className="text-sm text-muted-foreground">Correct Answers</div>
            </div>
            <div className="bg-blue-500/5 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-blue-500">{totalXP}</div>
              <div className="text-sm text-muted-foreground">XP Earned</div>
            </div>
            <div className="bg-green-500/5 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-green-500">{totalQuestions}</div>
              <div className="text-sm text-muted-foreground">Total Questions</div>
            </div>
            <div className="bg-purple-500/5 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-purple-500">{totalQuestions - score}</div>
              <div className="text-sm text-muted-foreground">Incorrect</div>
            </div>
          </div>

          {/* Game Details */}
          <div className="flex justify-center space-x-4">
            <Badge variant="outline">{gameType.replace('_', ' ')}</Badge>
            <Badge variant="outline">{difficulty}</Badge>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={() => navigate('/game')} className="flex-1" size="lg">
              <RotateCcw className="mr-2 h-5 w-5" />
              Play Again
            </Button>
            <Button variant="outline" onClick={() => navigate('/')} className="flex-1" size="lg">
              <Home className="mr-2 h-5 w-5" />
              Home
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Encouragement Message */}
      <Card>
        <CardContent className="pt-6">
          <div className="text-center space-y-2">
            <h3 className="font-semibold">Keep Growing in Faith!</h3>
            <p className="text-sm text-muted-foreground">
              {percentage >= 80 
                ? "Excellent work! Your knowledge of Scripture is impressive. Keep studying to maintain your expertise."
                : percentage >= 60
                ? "Good job! Continue studying God's Word to deepen your understanding and improve your scores."
                : "Every question is a learning opportunity. Keep practicing and growing in your knowledge of Scripture!"
              }
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
