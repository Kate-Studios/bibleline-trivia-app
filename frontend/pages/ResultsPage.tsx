import React, { useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { usePCMS } from '../contexts/PCMSContext';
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
  const { trackActivity, logAnalytics, refreshCompoundValue, refreshRecommendations } = usePCMS();
  
  const state = location.state as ResultsState;

  useEffect(() => {
    // Refresh user data to update XP display in the header
    refreshUser();
    
    // Refresh PCSM data after game completion
    refreshCompoundValue();
    refreshRecommendations();
    
    // Track results page visit
    if (state) {
      trackActivity('results_viewed', `score-${state.score}-${state.totalQuestions}`);
      
      // Log detailed results analytics
      logAnalytics(
        { event: 'game_results_viewed' },
        { 
          score: state.score,
          totalQuestions: state.totalQuestions,
          accuracy: state.score / state.totalQuestions,
          totalXP: state.totalXP,
          gameType: state.gameType,
          difficulty: state.difficulty,
          timestamp: new Date().toISOString()
        }
      );
    }
  }, [refreshUser, state, trackActivity, logAnalytics, refreshCompoundValue, refreshRecommendations]);

  if (!state) {
    return (
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <h1 className="text-3xl font-bold text-slate-100">No Results Found</h1>
        <p className="text-slate-400">Please start a new game to see your results.</p>
        <Link to="/game">
          <Button className="bg-sky-600 hover:bg-sky-500 text-white">Start New Game</Button>
        </Link>
      </div>
    );
  }

  const { score, totalQuestions, totalXP, gameType, difficulty } = state;
  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  
  const getPerformanceLevel = () => {
    if (percentage >= 90) return { level: 'Excellent', color: 'text-green-400', icon: Trophy };
    if (percentage >= 75) return { level: 'Great', color: 'text-sky-400', icon: Star };
    if (percentage >= 50) return { level: 'Good', color: 'text-yellow-400', icon: Zap };
    return { level: 'Keep Practicing', color: 'text-orange-400', icon: RotateCcw };
  };

  const performance = getPerformanceLevel();
  const PerformanceIcon = performance.icon;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <PerformanceIcon className={`h-16 w-16 ${performance.color}`} />
        </div>
        <h1 className="text-3xl font-bold text-slate-100">Game Complete!</h1>
        <p className={`text-xl ${performance.color}`}>{performance.level}</p>
      </div>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl text-slate-100">Your Results</CardTitle>
          <CardDescription className="text-slate-400">Here's how you performed in this game</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score Circle */}
          <div className="text-center space-y-2">
            <div className="relative inline-flex items-center justify-center w-32 h-32 rounded-full border-8 border-sky-500/20">
              <div className="text-center">
                <div className="text-3xl font-bold text-sky-400">{percentage}%</div>
                <div className="text-sm text-slate-400">Score</div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-slate-100">{score}</div>
              <div className="text-sm text-slate-400">Correct Answers</div>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-yellow-400">{totalXP}</div>
              <div className="text-sm text-slate-400">XP Earned</div>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-slate-100">{totalQuestions}</div>
              <div className="text-sm text-slate-400">Total Questions</div>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-red-400">{totalQuestions - score}</div>
              <div className="text-sm text-slate-400">Incorrect</div>
            </div>
          </div>

          {/* Game Details */}
          <div className="flex justify-center space-x-4">
            <Badge variant="outline" className="border-slate-600 text-slate-300 capitalize">{gameType.replace('_', ' ')}</Badge>
            <Badge variant="outline" className="border-slate-600 text-slate-300 capitalize">{difficulty}</Badge>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Button onClick={() => navigate('/game')} className="flex-1 bg-sky-600 hover:bg-sky-500 text-white" size="lg">
              <RotateCcw className="mr-2 h-5 w-5" />
              Play Again
            </Button>
            <Button variant="outline" onClick={() => navigate('/')} className="flex-1 border-slate-600 text-slate-200 hover:bg-slate-700" size="lg">
              <Home className="mr-2 h-5 w-5" />
              Home
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
