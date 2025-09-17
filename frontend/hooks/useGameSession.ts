import { useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import type { Question, QuestionType, QuestionDifficulty } from '~backend/trivia/questions';

interface GameSessionState {
  sessionId: string;
  questions: Question[];
  currentQuestionIndex: number;
  score: number;
  totalXP: number;
  isLoading: boolean;
}

export function useGameSession() {
  const { getAuthenticatedBackend, isSignedIn } = useAuth();
  const { toast } = useToast();

  const [gameState, setGameState] = useState<GameSessionState>({
    sessionId: '',
    questions: [],
    currentQuestionIndex: 0,
    score: 0,
    totalXP: 0,
    isLoading: false,
  });

  const startGame = useCallback(async (options: {
    gameType?: QuestionType | 'all';
    difficulty?: QuestionDifficulty | 'all';
    questionCount: number;
  }) => {
    console.log('Starting game with options:', options);
    
    if (!isSignedIn) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to start a game.",
        variant: "destructive",
      });
      throw new Error('Not authenticated');
    }

    setGameState(prev => ({ ...prev, isLoading: true }));
    const backend = getAuthenticatedBackend();
    
    try {
      console.log('Calling backend to start game...');
      
      // Start game session with backend
      const response = await backend.game.startGame({
        gameType: options.gameType === 'all' ? undefined : options.gameType,
        difficulty: options.difficulty === 'all' ? undefined : options.difficulty,
        questionCount: options.questionCount
      });
      
      console.log('Game started successfully:', response);
      
      setGameState({
        sessionId: response.sessionId,
        questions: response.questions,
        currentQuestionIndex: 0,
        score: 0,
        totalXP: 0,
        isLoading: false,
      });

      return response;
    } catch (error: any) {
      console.error('Failed to start game:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to start the game. Please try again.",
        variant: "destructive",
      });
      setGameState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [getAuthenticatedBackend, toast, isSignedIn]);

  const submitAnswer = useCallback(async (questionId: string, answer: string) => {
    if (!isSignedIn) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to submit answers.",
        variant: "destructive",
      });
      throw new Error('Not authenticated');
    }

    const backend = getAuthenticatedBackend();
    try {
      console.log('Submitting answer:', { questionId, answer, sessionId: gameState.sessionId });
      
      const response = await backend.game.submitAnswer({
        sessionId: gameState.sessionId,
        questionId,
        answer: answer.trim()
      });

      console.log('Answer submitted successfully:', response);

      if (response.isCorrect) {
        setGameState(prev => ({ ...prev, score: prev.score + 1 }));
      }
      setGameState(prev => ({ ...prev, totalXP: response.newTotalXP }));

      // Show feedback
      toast({
        title: response.isCorrect ? "Correct!" : "Incorrect",
        description: response.isCorrect 
          ? `+${response.xpEarned} XP earned!`
          : `The correct answer was: ${response.correctAnswer}`,
        variant: response.isCorrect ? "default" : "destructive",
      });

      return response;
    } catch (error: any) {
      console.error('Failed to submit answer:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to submit answer. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  }, [getAuthenticatedBackend, gameState.sessionId, toast, isSignedIn]);

  const nextQuestion = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      currentQuestionIndex: prev.currentQuestionIndex + 1
    }));
  }, []);

  return {
    gameState,
    startGame,
    submitAnswer,
    nextQuestion,
    currentQuestion: gameState.questions[gameState.currentQuestionIndex],
    progress: gameState.questions.length > 0 ? ((gameState.currentQuestionIndex) / gameState.questions.length) * 100 : 0,
  };
}
