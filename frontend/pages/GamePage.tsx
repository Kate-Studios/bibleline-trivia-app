import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Progress } from '@/components/ui/progress';
import { useGameSession } from '../hooks/useGameSession';
import { GameSetup } from '../components/game/GameSetup';
import { QuestionCard } from '../components/game/QuestionCard';
import { useAuth } from '../contexts/AuthContext';

type GameState = 'setup' | 'playing';

export function GamePage() {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();
  const [gameState, setGameState] = useState<GameState>('setup');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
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
    if (!isSignedIn) {
      navigate('/sign-in');
    }
  }, [isSignedIn, navigate]);

  const handleStartGame = async (options: any) => {
    try {
      console.log('Starting game with options:', options);
      await startGame(options);
      setGameState('playing');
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

      // Move to next question or finish game
      if (response.isGameComplete) {
        navigate('/results', {
          state: {
            score: response.finalScore,
            totalQuestions: session.questions.length,
            totalXP: response.newTotalXP,
            gameType: 'mixed', // You might want to track this better
            difficulty: 'mixed'
          }
        });
      } else {
        nextQuestion();
      }
    } catch (error) {
      console.error('Failed to submit answer:', error);
      // Error handling is done in the hook
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isSignedIn) {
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
