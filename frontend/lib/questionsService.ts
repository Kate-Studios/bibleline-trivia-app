import { supabase } from './supabaseClient';
import type { QuestionType, QuestionCategory, QuestionDifficulty, Question } from '../../backend/shared/questionTypes';

// Re-export types for frontend use
export type { QuestionType, QuestionCategory, QuestionDifficulty, Question };

interface GetQuestionsRequest {
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
  category?: QuestionCategory;
  limit?: number;
}

interface GetQuestionsResponse {
  questions: Question[];
}

// Map Supabase row to Question interface
function mapSupabaseRowToQuestion(row: any): Question {
  return {
    id: row.id,
    type: row.question_type,
    prompt: row.question_text,
    verseRef: row.verse,
    options: row.options,
    correctAnswer: row.correct_answer,
    correctIndex: row.correct_index,
    category: row.category,
    difficulty: row.difficulty,
    xp: row.xp,
    explanation: row.explanation,
    timeLimit: row.time_limit,
  };
}

export async function getQuestions(filters: GetQuestionsRequest = {}): Promise<GetQuestionsResponse> {
  try {
    let query = supabase.from('questions').select('*');

    // Apply filters
    if (filters.type) {
      query = query.eq('question_type', filters.type);
    }
    if (filters.difficulty) {
      query = query.eq('difficulty', filters.difficulty);
    }
    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    // Set limit and randomize order
    const limit = filters.limit || 10;
    
    // First get total count for random sampling
    const { count } = await supabase
      .from('questions')
      .select('*', { count: 'exact', head: true });

    if (!count || count === 0) {
      return { questions: [] };
    }

    // Generate random offset
    const maxOffset = Math.max(0, count - limit);
    const randomOffset = Math.floor(Math.random() * (maxOffset + 1));

    // Apply offset and limit
    query = query.range(randomOffset, randomOffset + limit - 1);

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching questions from Supabase:', error);
      throw new Error(`Failed to fetch questions: ${error.message}`);
    }

    if (!data) {
      return { questions: [] };
    }

    const questions = data.map(mapSupabaseRowToQuestion);
    return { questions };

  } catch (error) {
    console.error('Error in getQuestions:', error);
    throw error;
  }
}

export async function getQuestionById(id: string): Promise<{ question: Question | null }> {
  try {
    const { data, error } = await supabase
      .from('questions')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No rows returned
        return { question: null };
      }
      console.error('Error fetching question by ID:', error);
      throw new Error(`Failed to fetch question: ${error.message}`);
    }

    if (!data) {
      return { question: null };
    }

    const question = mapSupabaseRowToQuestion(data);
    return { question };

  } catch (error) {
    console.error('Error in getQuestionById:', error);
    throw error;
  }
}

export async function seedQuestions(): Promise<{ message: string }> {
  // This is now handled by the migration script
  // Check if questions exist
  const { count } = await supabase
    .from('questions')
    .select('*', { count: 'exact', head: true });

  if (count && count > 0) {
    return { message: "Questions already seeded in Supabase" };
  }

  return { message: "No questions found. Please run the migration script to seed questions." };
}
