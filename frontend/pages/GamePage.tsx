import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Progress } from '@/components/ui/progress';
import { useGameSession } from '../hooks/useGameSession';
import { GameSetup } from '../components/game/GameSetup';
import { QuestionCard } from '../components/game/QuestionCard';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { usePCMS } from '../contexts/PCMSContext';

type GameState = 'setup' | 'playing';

type GameOptions = {
  gameType?: string | 'all';
  difficulty?: 'easy' | 'medium' | 'hard' | 'all';
  questionCount: number;
  category?: string;
};

export function GamePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { trackActivity, logAnalytics } = usePCMS();
  const [gameState, setGameState] = useState<GameState>('setup');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gameStartTime, setGameStartTime] = useState<Date | null>(null);
  const [lastGameOptions, setLastGameOptions] = useState<GameOptions | null>(null);
  
  const {
    gameState: session,
    startGame,
    submitAnswer,
    nextQuestion,
    currentQuestion,
    progress
  } = useGameSession();

  // Redirect if not signed in
  React.useEffect(() => {
    if (!user) {
      navigate('/auth/signin');
    }
  }, [user, navigate]);

  const handleStartGame = async (options: GameOptions) => {
    try {
      console.log('Starting game with options:', options);
      setLastGameOptions(options);
      await startGame(options);
      setGameState('playing');
      setGameStartTime(new Date());
      
      // Track game start analytics only (no XP for starting game)
      await logAnalytics(
        { event: 'game_started', data: options },
        { 
          metrics: { 
            question_count: options.questionCount,
            difficulty: options.difficulty,
            category: options.category 
          }
        }
      );
      
      console.log('Game started with analytics tracking:', options);
    } catch (error) {
      console.error('Failed to start game:', error);
      // Error handling is done in the hook
    }
  };

  const handleSubmitAnswer = async (answer: string) => {
    if (!currentQuestion || isSubmitting) return;

    setIsSubmitting(true);
    try {
      console.log('Submitting answer:', answer);
      const response = await submitAnswer(currentQuestion.id, answer);

      // Track question activity with PCSM
      await trackActivity('question_answered', currentQuestion.id);
      
      if (response.isCorrect) {
        await trackActivity('correct_answer', currentQuestion.id);
        await logAnalytics(
          { event: 'correct_answer', data: { questionId: currentQuestion.id, answer } },
          { metrics: { accuracy: 1, response_time: 0 } }
        );
      } else {
        await logAnalytics(
          { event: 'incorrect_answer', data: { questionId: currentQuestion.id, answer, correctAnswer: currentQuestion.correct_answer } },
          { metrics: { accuracy: 0, response_time: 0 } }
        );
      }

      // Check if this is the last question
      const currentIndex = session.currentQuestionIndex;
      const totalQuestions = session.questions.length;
      const isLastQuestion = (currentIndex + 1) >= totalQuestions;
      
      if (isLastQuestion) {
        // Calculate game duration
        const gameDuration = gameStartTime ? 
          Math.round((new Date().getTime() - gameStartTime.getTime()) / 1000) : 0;
        
        // Track game completion
        const finalScore = session.score + (response.isCorrect ? 1 : 0);
        await trackActivity('game_completed', `game-${Date.now()}`);
        await logAnalytics(
          { event: 'game_completed', data: { score: finalScore, totalQuestions, duration: gameDuration } },
          { 
            metrics: { 
              final_score: finalScore,
              accuracy_rate: finalScore / totalQuestions,
              completion_time: gameDuration,
              questions_answered: totalQuestions
            }
          }
        );
        
        // Navigate to results page
        const selectedGameType =
          lastGameOptions?.gameType && lastGameOptions.gameType !== 'all'
            ? lastGameOptions.gameType
            : 'mixed';

        const selectedDifficulty =
          lastGameOptions?.difficulty && lastGameOptions.difficulty !== 'all'
            ? lastGameOptions.difficulty
            : 'mixed';

        navigate('/results', {
          state: {
            score: finalScore,
            totalQuestions: totalQuestions,
            totalXP: response.newTotalXP,
            gameType: selectedGameType,
            difficulty: selectedDifficulty,
            duration: gameDuration
          }
        });
      } else {
        // Move to next question
        nextQuestion();
      }
    } catch (error) {
      console.error('Failed to submit answer:', error);
      // Error handling is done in the hook
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Please sign in to play games.</p>
      </div>
    );
  }

  if (gameState === 'setup') {
    return <GameSetup onStartGame={handleStartGame} isLoading={session.isLoading} />;
  }

  if (gameState === 'playing' && currentQuestion) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-slate-400">
            <span>Question {session.currentQuestionIndex + 1} of {session.questions.length}</span>
            <span>Score: {session.score}/{session.currentQuestionIndex}</span>
          </div>
          <Progress value={progress} className="w-full" />
        </div>

        <QuestionCard
          question={currentQuestion}
          onSubmitAnswer={handleSubmitAnswer}
          isSubmitting={isSubmitting}
        />
      </div>
    );
  }

  return (
    <div className="text-center py-12">
      <p className="text-slate-400">Loading game...</p>
    </div>
  );
}
