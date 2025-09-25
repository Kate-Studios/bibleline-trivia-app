import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Progress } from '@/components/ui/progress';
import { useGameSession } from '../hooks/useGameSession';
import { GameSetup } from '../components/game/GameSetup';
import { QuestionCard } from '../components/game/QuestionCard';
import { useAuth } from '../contexts/AuthContext';
import { usePCMS } from '../contexts/PCMSContext';

type GameState = 'setup' | 'playing';

export function GamePage() {
  const navigate = useNavigate();
  const { isSignedIn } = useAuth();
  const { trackActivity, logAnalytics } = usePCMS();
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
    if (!isSignedIn) {
      navigate('/sign-in');
    }
  }, [isSignedIn, navigate]);

  const handleStartGame = async (options: any) => {
    try {
      console.log('Starting game with options:', options);
      await startGame(options);
      setGameState('playing');
      setGameStartTime(new Date());
      
      // Track game start activity (don't block on this)
      trackActivity('game_started', `${options.questionCount}-${options.difficulty}-${options.category}`)
        .catch(error => console.error('Failed to track activity:', error));
      
      // Log analytics for game start (don't block on this)
      logAnalytics(
        { event: 'game_started' },
        { 
          questionCount: options.questionCount,
          difficulty: options.difficulty,
          category: options.category,
          timestamp: new Date().toISOString()
        }
      ).catch(error => console.error('Failed to log analytics:', error));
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

      // Track correct/incorrect answers (don't block on this)
      if (response.isCorrect) {
        trackActivity('correct_answer', `${currentQuestion.id}`)
          .catch(error => console.error('Failed to track activity:', error));
      }

      // Move to next question or finish game
      if (response.isGameComplete) {
        // Track game completion (don't block on this)
        trackActivity('game_completed', `score-${response.finalScore || 0}`)
          .catch(error => console.error('Failed to track activity:', error));
        
        // Calculate game duration
        const gameDuration = gameStartTime ? 
          Math.round((new Date().getTime() - gameStartTime.getTime()) / 1000) : 0;
        
        // Log comprehensive game analytics (don't block on this)
        logAnalytics(
          { event: 'game_completed' },
          { 
            finalScore: response.finalScore || 0,
            totalQuestions: session.questions.length,
            accuracy: session.questions.length > 0 ? (response.finalScore || 0) / session.questions.length : 0,
            totalXP: response.newTotalXP,
            gameDuration,
            timestamp: new Date().toISOString()
          }
        ).catch(error => console.error('Failed to log analytics:', error));

        navigate('/results', {
          state: {
            score: response.finalScore || 0,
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
