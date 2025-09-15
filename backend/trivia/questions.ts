import { api } from "encore.dev/api";
import type { QuestionType, QuestionCategory, QuestionDifficulty, Question } from "../shared/questionTypes";

export type { QuestionType, QuestionCategory, QuestionDifficulty, Question };

export interface GetQuestionsRequest {
  type?: QuestionType;
  difficulty?: QuestionDifficulty;
  category?: QuestionCategory;
  limit?: number;
}

export interface GetQuestionsResponse {
  questions: Question[];
}

export interface GetQuestionByIdRequest {
  id: string;
}

// Sample questions data - kept for fallback if Supabase is unavailable
function getSampleQuestions(): Question[] {
  return [
    {
      id: "mc-b-001", type: "multiple_choice", prompt: "Who was the first man created by God?", verseRef: "Genesis 2:7",
      options: ["Abraham", "Adam", "Moses", "Noah"], correctAnswer: "Adam", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And the LORD God formed man of the dust of the ground, and breathed into his nostrils the breath of life; and man became a living soul."
    },
    {
      id: "mc-b-002", type: "multiple_choice", prompt: "How many days did it take God to create the world?", verseRef: "Genesis 1:31-2:2",
      options: ["5", "6", "7", "8"], correctAnswer: "6", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And God saw every thing that he had made, and, behold, it was very good. And the evening and the morning were the sixth day."
    },
    {
      id: "mc-b-003", type: "multiple_choice", prompt: "What did Jesus turn water into at the wedding in Cana?", verseRef: "John 2:9",
      options: ["Oil", "Wine", "Milk", "Honey"], correctAnswer: "Wine", correctIndex: 1,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "When the ruler of the feast had tasted the water that was made wine, and knew not whence it was."
    },
    {
      id: "mc-b-004", type: "multiple_choice", prompt: "Who betrayed Jesus for thirty pieces of silver?", verseRef: "Matthew 26:15",
      options: ["Peter", "John", "Judas Iscariot", "Thomas"], correctAnswer: "Judas Iscariot", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And said unto them, What will ye give me, and I will deliver him unto you? And they covenanted with him for thirty pieces of silver."
    },
    {
      id: "mc-b-005", type: "multiple_choice", prompt: "How many apostles did Jesus choose?", verseRef: "Matthew 10:1",
      options: ["10", "11", "12", "13"], correctAnswer: "12", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And when he had called unto him his twelve disciples, he gave them power against unclean spirits."
    },
    {
      id: "mc-b-006", type: "multiple_choice", prompt: "Who built the ark to survive the great flood?", verseRef: "Genesis 6:14",
      options: ["Abraham", "Moses", "Noah", "David"], correctAnswer: "Noah", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Make thee an ark of gopher wood; rooms shalt thou make in the ark, and shalt pitch it within and without with pitch."
    },
    {
      id: "mc-b-007", type: "multiple_choice", prompt: "What was the name of the giant that David defeated?", verseRef: "1 Samuel 17:4",
      options: ["Samson", "Goliath", "Og", "Gog"], correctAnswer: "Goliath", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And there went out a champion out of the camp of the Philistines, named Goliath, of Gath, whose height was six cubits and a span."
    },
    {
      id: "mc-b-008", type: "multiple_choice", prompt: "In which city was Jesus born?", verseRef: "Luke 2:4",
      options: ["Jerusalem", "Nazareth", "Bethlehem", "Capernaum"], correctAnswer: "Bethlehem", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And Joseph also went up from Galilee, out of the city of Nazareth, into Judaea, unto the city of David, which is called Bethlehem."
    },
    {
      id: "mc-b-009", type: "multiple_choice", prompt: "Who was swallowed by a great fish?", verseRef: "Jonah 1:17",
      options: ["Jonah", "Job", "Joshua", "Jeremiah"], correctAnswer: "Jonah", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights."
    },
    {
      id: "mc-b-010", type: "multiple_choice", prompt: "Who was the strongest man in the Bible?", verseRef: "Judges 16:17",
      options: ["David", "Samson", "Solomon", "Daniel"], correctAnswer: "Samson", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Samson's strength was legendary, a gift from God as long as he remained a Nazarite."
    }
  ];
}

// Retrieves a single question by its ID.
export const getQuestionById = api<GetQuestionByIdRequest, { question: Question | null }>(
  { expose: false, method: "POST", path: "/trivia/internal/question" },
  async ({ id }) => {
    try {
      // For now, use sample questions as fallback
      const questions = getSampleQuestions();
      const question = questions.find(q => q.id === id);
      return { question: question || null };
    } catch (error) {
      console.error('Error fetching question by ID:', error);
      return { question: null };
    }
  }
);

// Retrieves trivia questions based on filters.
export const getQuestions = api<GetQuestionsRequest, GetQuestionsResponse>(
  { expose: true, method: "POST", path: "/trivia/questions" },
  async (req) => {
    try {
      const allQuestions = getSampleQuestions();
      let filteredQuestions = allQuestions;

      // Apply filters
      if (req.type) {
        filteredQuestions = filteredQuestions.filter(q => q.type === req.type);
      }
      if (req.difficulty) {
        filteredQuestions = filteredQuestions.filter(q => q.difficulty === req.difficulty);
      }
      if (req.category) {
        filteredQuestions = filteredQuestions.filter(q => q.category === req.category);
      }

      // Shuffle and limit results
      const shuffled = filteredQuestions.sort(() => Math.random() - 0.5);
      const limited = shuffled.slice(0, req.limit || 10);

      return { questions: limited };
    } catch (error) {
      console.error('Error fetching questions:', error);
      return { questions: [] };
    }
  }
);

// Initializes the database with sample questions.
export const seedQuestions = api<void, { message: string }>(
  { expose: true, method: "POST", path: "/trivia/seed" },
  async () => {
    try {
      const questions = getSampleQuestions();
      return { message: `${questions.length} sample questions available` };
    } catch (error) {
      console.error('Error seeding questions:', error);
      return { message: `Error: ${error.message}` };
    }
  }
);
