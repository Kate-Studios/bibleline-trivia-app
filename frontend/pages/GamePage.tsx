import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Progress } from '@/components/ui/progress';
import { useGameSession } from '../hooks/useGameSession';
import { GameSetup } from '../components/game/GameSetup';
import { QuestionCard } from '../components/game/QuestionCard';
import { useAuth } from '../contexts/SupabaseAuthContext';

type GameState = 'setup' | 'playing';

export function GamePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [gameState, setGameState] = useState<GameState>('setup');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gameStartTime, setGameStartTime] = useState<Date | null>(null);
  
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

  const handleStartGame = async (options: any) => {
    try {
      console.log('Starting game with options:', options);
      await startGame(options);
      setGameState('playing');
      setGameStartTime(new Date());
      
      // Log game start (analytics removed for Supabase version)
      console.log('Game started:', {
        questionCount: options.questionCount,
        difficulty: options.difficulty,
        category: options.category,
        timestamp: new Date().toISOString()
      });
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

      // Check if this is the last question
      const currentIndex = session.currentQuestionIndex;
      const totalQuestions = session.questions.length;
      const isLastQuestion = (currentIndex + 1) >= totalQuestions;
      
      if (isLastQuestion) {
        // Calculate game duration
        const gameDuration = gameStartTime ? 
          Math.round((new Date().getTime() - gameStartTime.getTime()) / 1000) : 0;
        
        // Navigate to results page
        navigate('/results', {
          state: {
            score: session.score + (response.isCorrect ? 1 : 0),
            totalQuestions: totalQuestions,
            totalXP: response.newTotalXP,
            gameType: 'trivia',
            difficulty: 'mixed',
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
