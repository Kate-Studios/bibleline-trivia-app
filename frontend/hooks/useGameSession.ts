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
  isSavingResults: boolean;
  hasSubmittedResults: boolean;
  sessionXP: number;
  newBadges: any[];
  difficulty: string;
  category: string;
  questionCount: number;
  lastError: string | null;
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
    isSavingResults: false,
    hasSubmittedResults: false,
    sessionXP: 0,
    newBadges: [],
    difficulty: 'mixed',
    category: 'mixed',
    questionCount: 0,
    lastError: null,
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
        isSavingResults: false,
        hasSubmittedResults: false,
        sessionXP: 0,
        newBadges: [],
        difficulty: options.difficulty && options.difficulty !== 'all' ? options.difficulty : 'mixed',
        category: options.category && options.category !== 'all' ? options.category : 'mixed',
        questionCount: questions.length,
        lastError: null,
      });

      return { sessionId, questions };
    } catch (error: any) {
      console.error('Failed to start game:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to start the game. Please try again.",
        variant: "destructive",
      });
      setGameState(prev => ({ ...prev, isLoading: false, isSavingResults: false }));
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

      setGameState(prev => ({
        ...prev,
        score: isCorrect ? prev.score + 1 : prev.score,
        totalXP: prev.totalXP + xpEarned,
        lastError: null,
      }));

      // Show feedback
      toast({
        title: isCorrect ? "Correct!" : "Incorrect",
        description: isCorrect 
          ? `+${xpEarned} XP earned!`
          : `The correct answer was: ${currentQuestion.correct_answer}`,
        variant: isCorrect ? "default" : "destructive",
      });

      const currentIndex = gameState.currentQuestionIndex;
      const totalQuestions = gameState.questions.length;
      const isLastQuestion = currentIndex >= totalQuestions - 1;

      let updatedTotalXP = gameState.totalXP + xpEarned;
      let sessionXP = gameState.sessionXP;
      let awardedBadges: any[] = [];
      let sessionSaved = false;

      if (isLastQuestion && !gameState.hasSubmittedResults) {
        if (gameState.isSavingResults) {
          console.warn('Game session save already in progress.');
        } else {
          setGameState(prev => ({ ...prev, isSavingResults: true }));

          try {
            const finalScore = isCorrect ? gameState.score + 1 : gameState.score;
            const normalizedDifficulty = gameState.difficulty || 'mixed';
            const normalizedCategory = gameState.category || 'mixed';

            const { data, error } = await supabase.functions.invoke('save-game-session', {
              body: {
                score: finalScore,
                questions_answered: totalQuestions,
                correct_answers: finalScore,
                difficulty: normalizedDifficulty,
                category: normalizedCategory,
              },
            });

            if (error) {
              throw new Error(error.message || 'Failed to save game session.');
            }

            if (!data) {
              throw new Error('No response from game session save.');
            }

            if ('error' in data && data.error) {
              throw new Error(data.error);
            }

            const xpGained = data?.xpGained ?? finalScore;
            const newBadges = Array.isArray(data?.newBadges) ? data.newBadges : [];

            updatedTotalXP = xpGained;
            sessionXP = xpGained;
            awardedBadges = newBadges;
            sessionSaved = true;

            setGameState(prev => ({
              ...prev,
              totalXP: xpGained,
              sessionXP: xpGained,
              newBadges,
              isSavingResults: false,
              hasSubmittedResults: true,
              lastError: null,
            }));

            toast({
              title: 'Session saved!',
              description: newBadges.length
                ? `You earned ${xpGained} XP and unlocked ${newBadges.length} new badge${newBadges.length === 1 ? '' : 's'}!`
                : `You earned ${xpGained} XP this round. Great job!`,
            });
          } catch (saveError: any) {
            console.error('Failed to save game session:', saveError);
            const message = saveError?.message || 'Failed to save your game session. Please try again later.';
            setGameState(prev => ({
              ...prev,
              isSavingResults: false,
              lastError: message,
            }));
            toast({
              title: 'Save Failed',
              description: message,
              variant: 'destructive',
            });
          }
        }
      }

      return {
        isCorrect,
        correctAnswer: currentQuestion.correct_answer,
        xpEarned,
        newTotalXP: updatedTotalXP,
        explanation: currentQuestion.explanation,
        isLastQuestion,
        sessionSaved,
        sessionXP,
        awardedBadges,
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
  }, [
    user,
    gameState.sessionId,
    gameState.questions,
    gameState.totalXP,
    gameState.currentQuestionIndex,
    gameState.score,
    gameState.hasSubmittedResults,
    gameState.isSavingResults,
    gameState.difficulty,
    gameState.category,
    gameState.sessionXP,
    toast
  ]);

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
