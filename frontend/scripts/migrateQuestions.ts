import { supabase } from '../lib/supabaseClient';
import type { QuestionType, QuestionCategory, QuestionDifficulty, Question } from '../../backend/shared/questionTypes';

// Sample questions from the backend (copied from getSampleQuestions)
function getSampleQuestions(): Question[] {
  return [
    // Multiple Choice - Beginner (30)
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
    },
    // True/False Questions
    {
      id: "tf-b-001", type: "true_false", prompt: "Moses received the Ten Commandments on Mount Sinai.", verseRef: "Exodus 19:20",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "beginner", xp: 8,
      explanation: "And the LORD came down upon mount Sinai, on the top of the mount: and the LORD called Moses up to the top of the mount; and Moses went up."
    },
    {
      id: "tf-b-002", type: "true_false", prompt: "Jesus had 10 disciples.", verseRef: "Matthew 10:1",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 8,
      explanation: "Jesus chose twelve disciples, not ten."
    },
    // Fill in the Blank Questions
    {
      id: "fb-b-001", type: "fill_blank", prompt: "In the beginning was the _____, and the _____ was with God.", verseRef: "John 1:1",
      correctAnswer: "Word",
      category: "salvation", difficulty: "beginner", xp: 12,
      explanation: "In the beginning was the Word, and the Word was with God, and the Word was God."
    },
    {
      id: "fb-b-002", type: "fill_blank", prompt: "The Lord is my _____, I shall not want.", verseRef: "Psalm 23:1",
      correctAnswer: "shepherd",
      category: "wisdom", difficulty: "beginner", xp: 12,
      explanation: "The LORD is my shepherd; I shall not want."
    },
    // Timed Challenge Questions
    {
      id: "tc-b-001", type: "timed_challenge", prompt: "How many plagues did God send upon Egypt?", verseRef: "Exodus 7-12",
      options: ["8", "9", "10", "11"], correctAnswer: "10", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 15, timeLimit: 15,
      explanation: "God sent ten plagues upon Egypt before Pharaoh released the Israelites."
    },
    {
      id: "tc-b-002", type: "timed_challenge", prompt: "Who walked on water with Jesus?", verseRef: "Matthew 14:29",
      options: ["John", "Peter", "James", "Andrew"], correctAnswer: "Peter", correctIndex: 1,
      category: "miracles", difficulty: "beginner", xp: 15, timeLimit: 15,
      explanation: "And he said, Come. And when Peter was come down out of the ship, he walked on the water, to go to Jesus."
    },
    // Intermediate Questions
    {
      id: "mc-i-001", type: "multiple_choice", prompt: "Who was the mother of Samuel?", verseRef: "1 Samuel 1:20",
      options: ["Ruth", "Hannah", "Rachel", "Leah"], correctAnswer: "Hannah", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "Wherefore it came to pass, when the time was come about after Hannah had conceived, that she bare a son, and called his name Samuel."
    },
    {
      id: "mc-i-002", type: "multiple_choice", prompt: "How many years did the Israelites wander in the wilderness?", verseRef: "Numbers 32:13",
      options: ["30", "35", "40", "45"], correctAnswer: "40", correctIndex: 2,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "And the LORD'S anger was kindled against Israel, and he made them wander in the wilderness forty years."
    },
    {
      id: "tf-i-001", type: "true_false", prompt: "Elijah was taken up to heaven in a chariot of fire.", verseRef: "2 Kings 2:11",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 12,
      explanation: "And it came to pass, as they still went on, and talked, that, behold, there appeared a chariot of fire, and horses of fire, and parted them both asunder; and Elijah went up by a whirlwind into heaven."
    },
    // Advanced Questions
    {
      id: "mc-a-001", type: "multiple_choice", prompt: "Which king of Babylon conquered Jerusalem?", verseRef: "2 Kings 24:10",
      options: ["Nebuchadnezzar", "Belshazzar", "Cyrus", "Darius"], correctAnswer: "Nebuchadnezzar", correctIndex: 0,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "At that time the servants of Nebuchadnezzar king of Babylon came up against Jerusalem, and the city was besieged."
    },
    {
      id: "fb-a-001", type: "fill_blank", prompt: "The _____ of the Lord is the beginning of wisdom.", verseRef: "Proverbs 9:10",
      correctAnswer: "fear",
      category: "wisdom", difficulty: "advanced", xp: 18,
      explanation: "The fear of the LORD is the beginning of wisdom: and the knowledge of the holy is understanding."
    }
  ];
}

async function migrateQuestionsToSupabase() {
  try {
    console.log('Starting migration of questions to Supabase...');

    // Check if questions already exist
    const { data: existingQuestions, error: checkError } = await supabase
      .from('questions')
      .select('id')
      .limit(1);

    if (checkError) {
      console.error('Error checking existing questions:', checkError);
      throw checkError;
    }

    if (existingQuestions && existingQuestions.length > 0) {
      console.log('Questions already exist in Supabase. Skipping migration.');
      return { success: true, message: 'Questions already migrated' };
    }

    const localQuestions = getSampleQuestions();
    console.log(`Found ${localQuestions.length} local questions to migrate`);

    // Transform questions to match Supabase schema
    const supabaseQuestions = localQuestions.map(q => ({
      id: q.id,
      question_type: q.type,
      difficulty: q.difficulty,
      question_text: q.prompt,
      options: q.options || null,
      correct_answer: q.correctAnswer,
      verse: q.verseRef,
      category: q.category,
      xp: q.xp,
      explanation: q.explanation,
      time_limit: q.timeLimit || null,
      correct_index: q.correctIndex || null
    }));

    // Insert questions in batches
    const batchSize = 10;
    let successCount = 0;

    for (let i = 0; i < supabaseQuestions.length; i += batchSize) {
      const batch = supabaseQuestions.slice(i, i + batchSize);
      
      const { data, error } = await supabase
        .from('questions')
        .insert(batch)
        .select();

      if (error) {
        console.error(`Error inserting batch ${i / batchSize + 1}:`, error);
        throw error;
      }

      successCount += batch.length;
      console.log(`Inserted batch ${i / batchSize + 1}: ${batch.length} questions`);
    }

    console.log(`✅ Migration completed successfully! Inserted ${successCount} questions.`);
    return { success: true, message: `Migrated ${successCount} questions to Supabase` };

  } catch (error) {
    console.error('❌ Migration failed:', error);
    return { success: false, error: error.message };
  }
}

// Run migration if this file is executed directly
if (typeof window === 'undefined') {
  // Node.js environment
  migrateQuestionsToSupabase()
    .then(result => {
      console.log('Migration result:', result);
      process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

export { migrateQuestionsToSupabase };
