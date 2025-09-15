import { useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { getQuestions } from '../lib/questionsService';
import type { Question, QuestionType, QuestionDifficulty } from '../lib/questionsService';

interface GameSessionState {
  sessionId: string;
  questions: Question[];
  currentQuestionIndex: number;
  score: number;
  totalXP: number;
  isLoading: boolean;
}

export function useGameSession() {
  const { getAuthenticatedBackend } = useAuth();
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
    setGameState(prev => ({ ...prev, isLoading: true }));
    const backend = getAuthenticatedBackend();
    
    try {
      // Get questions directly from Supabase service
      const questionsResponse = await getQuestions({
        type: options.gameType === 'all' ? undefined : options.gameType,
        difficulty: options.difficulty === 'all' ? undefined : options.difficulty,
        limit: options.questionCount
      });

      if (questionsResponse.questions.length === 0) {
        throw new Error('No questions available for the selected criteria');
      }

      // Start game session with backend
      const response = await backend.game.startGame({
        gameType: options.gameType === 'all' ? undefined : options.gameType,
        difficulty: options.difficulty === 'all' ? undefined : options.difficulty,
        questionCount: options.questionCount
      });
      
      setGameState({
        sessionId: response.sessionId,
        questions: questionsResponse.questions,
        currentQuestionIndex: 0,
        score: 0,
        totalXP: 0,
        isLoading: false,
      });

      return { ...response, questions: questionsResponse.questions };
    } catch (error) {
      console.error('Failed to start game:', error);
      toast({
        title: "Error",
        description: "Failed to start the game. Please try again.",
        variant: "destructive",
      });
      setGameState(prev => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [getAuthenticatedBackend, toast]);

  const submitAnswer = useCallback(async (questionId: string, answer: string) => {
    const backend = getAuthenticatedBackend();
    try {
      const response = await backend.game.submitAnswer({
        sessionId: gameState.sessionId,
        questionId,
        answer: answer.trim()
      });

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
    } catch (error) {
      console.error('Failed to submit answer:', error);
      toast({
        title: "Error",
        description: "Failed to submit answer. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  }, [getAuthenticatedBackend, gameState.sessionId, toast]);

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
