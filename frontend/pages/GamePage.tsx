import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Progress } from '@/components/ui/progress';
import { useGameSession } from '../hooks/useGameSession';
import { GameSetup } from '../components/game/GameSetup';
import { QuestionCard } from '../components/game/QuestionCard';

type GameState = 'setup' | 'playing';

export function GamePage() {
  const navigate = useNavigate();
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

  const handleStartGame = async (options: any) => {
    try {
      await startGame(options);
      setGameState('playing');
    } catch (error) {
      // Error handling is done in the hook
    }
  };

  const handleSubmitAnswer = async (answer: string) => {
    if (!currentQuestion || isSubmitting) return;

    setIsSubmitting(true);
    try {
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
      // Error handling is done in the hook
    } finally {
      setIsSubmitting(false);
    }
  };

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

  return null;
}
