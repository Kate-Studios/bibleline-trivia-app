import { useState, useCallback } from 'react';
import { useAuth } from '../contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '../lib/supabase';

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  verse_reference?: string;
  explanation?: string;
  game_type: 'multiple_choice' | 'true_false' | 'fill_blank' | 'timed_challenge';
}

interface GameSessionState {
  sessionId: string;
  questions: Question[];
  currentQuestionIndex: number;
  score: number;
  totalXP: number;
  isLoading: boolean;
}

export function useGameSession() {
  const { user } = useAuth();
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
    gameType?: string;
    difficulty?: 'easy' | 'medium' | 'hard' | 'all';
    questionCount: number;
    category?: string;
  }) => {
    console.log('Starting game with options:', options);
    
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to start a game.",
        variant: "destructive",
      });
      throw new Error('Not authenticated');
    }

    setGameState(prev => ({ ...prev, isLoading: true }));
    
    try {
      console.log('Fetching questions from Supabase...');
      
      // Build query for questions
      let query = supabase.from('questions').select('*');
      
      // Apply filters
      if (options.difficulty && options.difficulty !== 'all') {
        query = query.eq('difficulty', options.difficulty);
      }
      
      if (options.category && options.category !== 'all') {
        query = query.eq('category', options.category);
      }
      
      if (options.gameType && options.gameType !== 'all') {
        query = query.eq('game_type', options.gameType);
      }
      
      // Limit to requested count
      query = query.limit(options.questionCount);
      
      const { data: questions, error } = await query;
      
      if (error) {
        throw new Error(error.message);
      }
      
      if (!questions || questions.length === 0) {
        throw new Error('No questions found matching your criteria');
      }
      
      console.log('Questions fetched successfully:', questions);
      
      // Generate a session ID
      const sessionId = crypto.randomUUID();
      
      setGameState({
        sessionId,
        questions,
        currentQuestionIndex: 0,
        score: 0,
        totalXP: 0,
        isLoading: false,
      });

      return { sessionId, questions };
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
  }, [user, toast]);

  const submitAnswer = useCallback(async (questionId: string, answer: string) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please sign in to submit answers.",
        variant: "destructive",
      });
      throw new Error('Not authenticated');
    }

    try {
      console.log('Submitting answer:', { questionId, answer, sessionId: gameState.sessionId });
      
      // Find the current question
      const currentQuestion = gameState.questions.find(q => q.id === questionId);
      if (!currentQuestion) {
        throw new Error('Question not found');
      }
      
      // Check if answer is correct
      const isCorrect = answer.trim().toLowerCase() === currentQuestion.correct_answer.toLowerCase();
      const xpEarned = isCorrect ? 10 : 0; // Simple XP system
      
      console.log('Answer checked:', { isCorrect, correctAnswer: currentQuestion.correct_answer });

      if (isCorrect) {
        setGameState(prev => ({ ...prev, score: prev.score + 1 }));
      }
      setGameState(prev => ({ ...prev, totalXP: prev.totalXP + xpEarned }));

      // Show feedback
      toast({
        title: isCorrect ? "Correct!" : "Incorrect",
        description: isCorrect 
          ? `+${xpEarned} XP earned!`
          : `The correct answer was: ${currentQuestion.correct_answer}`,
        variant: isCorrect ? "default" : "destructive",
      });

      return {
        isCorrect,
        correctAnswer: currentQuestion.correct_answer,
        xpEarned,
        newTotalXP: gameState.totalXP + xpEarned,
        explanation: currentQuestion.explanation
      };
    } catch (error: any) {
      console.error('Failed to submit answer:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to submit answer. Please try again.",
        variant: "destructive",
      });
      throw error;
    }
  }, [user, gameState.sessionId, gameState.questions, gameState.totalXP, toast]);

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
