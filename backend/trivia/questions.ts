import { api } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import type { QuestionType, QuestionCategory, QuestionDifficulty, Question } from "../shared/questionTypes";

export type { QuestionType, QuestionCategory, QuestionDifficulty, Question };

const db = new SQLDatabase("trivia", {
  migrations: "./migrations",
});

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

// Sample questions data - enhanced with more variety
function getSampleQuestions(): Question[] {
  return [
    // Multiple Choice - Beginner (20)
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
    {
      id: "mc-b-011", type: "multiple_choice", prompt: "What was Moses' brother's name?", verseRef: "Exodus 4:14",
      options: ["Aaron", "Joshua", "Caleb", "Miriam"], correctAnswer: "Aaron", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And the anger of the LORD was kindled against Moses, and he said, Is not Aaron the Levite thy brother?"
    },
    {
      id: "mc-b-012", type: "multiple_choice", prompt: "How many books are in the New Testament?", verseRef: "General Knowledge",
      options: ["25", "26", "27", "28"], correctAnswer: "27", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "The New Testament contains 27 books, from Matthew to Revelation."
    },
    {
      id: "mc-b-013", type: "multiple_choice", prompt: "Who was the wisest king of Israel?", verseRef: "1 Kings 3:12",
      options: ["David", "Solomon", "Saul", "Josiah"], correctAnswer: "Solomon", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Behold, I have done according to thy words: lo, I have given thee a wise and an understanding heart."
    },
    {
      id: "mc-b-014", type: "multiple_choice", prompt: "What did God use to destroy the earth in Noah's time?", verseRef: "Genesis 7:12",
      options: ["Fire", "Flood", "Earthquake", "Plague"], correctAnswer: "Flood", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And the rain was upon the earth forty days and forty nights."
    },
    {
      id: "mc-b-015", type: "multiple_choice", prompt: "Who was thrown into the lion's den?", verseRef: "Daniel 6:16",
      options: ["Daniel", "Shadrach", "Meshach", "Abednego"], correctAnswer: "Daniel", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Then the king commanded, and they brought Daniel, and cast him into the den of lions."
    },
    {
      id: "mc-b-016", type: "multiple_choice", prompt: "What sea did Moses part?", verseRef: "Exodus 14:21",
      options: ["Dead Sea", "Red Sea", "Sea of Galilee", "Mediterranean Sea"], correctAnswer: "Red Sea", correctIndex: 1,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "And Moses stretched out his hand over the sea; and the LORD caused the sea to go back by a strong east wind all that night."
    },
    {
      id: "mc-b-017", type: "multiple_choice", prompt: "Who was the mother of Jesus?", verseRef: "Matthew 1:18",
      options: ["Martha", "Mary", "Elizabeth", "Ruth"], correctAnswer: "Mary", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Now the birth of Jesus Christ was on this wise: When as his mother Mary was espoused to Joseph."
    },
    {
      id: "mc-b-018", type: "multiple_choice", prompt: "How many commandments did God give Moses?", verseRef: "Exodus 34:28",
      options: ["8", "10", "12", "15"], correctAnswer: "10", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And he wrote upon the tables the words of the covenant, the ten commandments."
    },
    {
      id: "mc-b-019", type: "multiple_choice", prompt: "What was Jesus' first miracle?", verseRef: "John 2:11",
      options: ["Healing the blind", "Walking on water", "Turning water to wine", "Feeding 5000"], correctAnswer: "Turning water to wine", correctIndex: 2,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "This beginning of miracles did Jesus in Cana of Galilee, and manifested forth his glory."
    },
    {
      id: "mc-b-020", type: "multiple_choice", prompt: "Who was the first king of Israel?", verseRef: "1 Samuel 10:24",
      options: ["David", "Solomon", "Saul", "Samuel"], correctAnswer: "Saul", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And Samuel said to all the people, See ye him whom the LORD hath chosen, that there is none like him among all the people?"
    },

    // True/False Questions (15)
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
    {
      id: "tf-b-003", type: "true_false", prompt: "David killed Goliath with a sword.", verseRef: "1 Samuel 17:50",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 8,
      explanation: "So David prevailed over the Philistine with a sling and with a stone, and smote the Philistine, and slew him; but there was no sword in the hand of David."
    },
    {
      id: "tf-b-004", type: "true_false", prompt: "Jesus was born in a stable.", verseRef: "Luke 2:7",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 8,
      explanation: "The Bible says Jesus was laid in a manger, but doesn't specifically mention a stable."
    },
    {
      id: "tf-b-005", type: "true_false", prompt: "Jonah was swallowed by a whale.", verseRef: "Jonah 1:17",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 8,
      explanation: "The Bible says 'great fish,' not specifically a whale."
    },
    {
      id: "tf-i-001", type: "true_false", prompt: "Elijah was taken up to heaven in a chariot of fire.", verseRef: "2 Kings 2:11",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 12,
      explanation: "And it came to pass, as they still went on, and talked, that, behold, there appeared a chariot of fire, and horses of fire, and parted them both asunder; and Elijah went up by a whirlwind into heaven."
    },
    {
      id: "tf-i-002", type: "true_false", prompt: "Paul was one of the original twelve apostles.", verseRef: "Acts 9",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 12,
      explanation: "Paul was called as an apostle later, after Jesus' resurrection and ascension."
    },
    {
      id: "tf-i-003", type: "true_false", prompt: "Jesus fasted for 40 days in the wilderness.", verseRef: "Matthew 4:2",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "intermediate", xp: 12,
      explanation: "And when he had fasted forty days and forty nights, he was afterward an hungred."
    },
    {
      id: "tf-i-004", type: "true_false", prompt: "The ark of the covenant contained only the stone tablets.", verseRef: "Hebrews 9:4",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 12,
      explanation: "The ark also contained Aaron's rod and a pot of manna."
    },
    {
      id: "tf-i-005", type: "true_false", prompt: "Job lived in the land of Uz.", verseRef: "Job 1:1",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 12,
      explanation: "There was a man in the land of Uz, whose name was Job."
    },
    {
      id: "tf-a-001", type: "true_false", prompt: "The book of Esther mentions God by name.", verseRef: "Book of Esther",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 16,
      explanation: "The book of Esther is unique in that it never explicitly mentions God's name."
    },
    {
      id: "tf-a-002", type: "true_false", prompt: "Melchizedek was both a king and a priest.", verseRef: "Genesis 14:18",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 16,
      explanation: "And Melchizedek king of Salem brought forth bread and wine: and he was the priest of the most high God."
    },
    {
      id: "tf-a-003", type: "true_false", prompt: "The shortest verse in the Bible is in the Old Testament.", verseRef: "John 11:35",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 16,
      explanation: "The shortest verse is 'Jesus wept' in John 11:35, which is in the New Testament."
    },
    {
      id: "tf-a-004", type: "true_false", prompt: "Gamaliel was Paul's teacher.", verseRef: "Acts 22:3",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 16,
      explanation: "I am verily a man which am a Jew, born in Tarsus, a city in Cilicia, yet brought up in this city at the feet of Gamaliel."
    },
    {
      id: "tf-a-005", type: "true_false", prompt: "There are 66 books in the Protestant Bible.", verseRef: "General Knowledge",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "advanced", xp: 16,
      explanation: "The Protestant Bible contains 39 Old Testament books and 27 New Testament books, totaling 66."
    },

    // Fill in the Blank Questions (10)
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
    {
      id: "fb-b-003", type: "fill_blank", prompt: "For God so loved the _____, that he gave his only begotten Son.", verseRef: "John 3:16",
      correctAnswer: "world",
      category: "salvation", difficulty: "beginner", xp: 12,
      explanation: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."
    },
    {
      id: "fb-i-001", type: "fill_blank", prompt: "Trust in the LORD with all thine heart; and lean not unto thine own _____.", verseRef: "Proverbs 3:5",
      correctAnswer: "understanding",
      category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "Trust in the LORD with all thine heart; and lean not unto thine own understanding."
    },
    {
      id: "fb-i-002", type: "fill_blank", prompt: "I can do all things through _____ which strengtheneth me.", verseRef: "Philippians 4:13",
      correctAnswer: "Christ",
      category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "I can do all things through Christ which strengtheneth me."
    },
    {
      id: "fb-i-003", type: "fill_blank", prompt: "Faith comes by hearing, and hearing by the _____ of God.", verseRef: "Romans 10:17",
      correctAnswer: "word",
      category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "So then faith cometh by hearing, and hearing by the word of God."
    },
    {
      id: "fb-a-001", type: "fill_blank", prompt: "The _____ of the Lord is the beginning of wisdom.", verseRef: "Proverbs 9:10",
      correctAnswer: "fear",
      category: "wisdom", difficulty: "advanced", xp: 18,
      explanation: "The fear of the LORD is the beginning of wisdom: and the knowledge of the holy is understanding."
    },
    {
      id: "fb-a-002", type: "fill_blank", prompt: "Be ye therefore _____, even as your Father which is in heaven is _____.", verseRef: "Matthew 5:48",
      correctAnswer: "perfect",
      category: "salvation", difficulty: "advanced", xp: 18,
      explanation: "Be ye therefore perfect, even as your Father which is in heaven is perfect."
    },
    {
      id: "fb-a-003", type: "fill_blank", prompt: "All scripture is given by inspiration of God, and is profitable for _____.", verseRef: "2 Timothy 3:16",
      correctAnswer: "doctrine",
      category: "wisdom", difficulty: "advanced", xp: 18,
      explanation: "All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness."
    },
    {
      id: "fb-a-004", type: "fill_blank", prompt: "Without _____ it is impossible to please him.", verseRef: "Hebrews 11:6",
      correctAnswer: "faith",
      category: "salvation", difficulty: "advanced", xp: 18,
      explanation: "But without faith it is impossible to please him: for he that cometh to God must believe that he is, and that he is a rewarder of them that diligently seek him."
    },

    // Timed Challenge Questions (10)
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
    {
      id: "tc-b-003", type: "timed_challenge", prompt: "How many days was Lazarus dead before Jesus raised him?", verseRef: "John 11:39",
      options: ["2", "3", "4", "5"], correctAnswer: "4", correctIndex: 2,
      category: "miracles", difficulty: "beginner", xp: 15, timeLimit: 15,
      explanation: "Jesus said, Take ye away the stone. Martha, the sister of him that was dead, saith unto him, Lord, by this time he stinketh: for he hath been dead four days."
    },
    {
      id: "tc-b-004", type: "timed_challenge", prompt: "How many stones did David pick up to fight Goliath?", verseRef: "1 Samuel 17:40",
      options: ["3", "4", "5", "6"], correctAnswer: "5", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 15,
      explanation: "And he took his staff in his hand, and chose him five smooth stones out of the brook."
    },
    {
      id: "tc-b-005", type: "timed_challenge", prompt: "How many years did the Israelites wander in the wilderness?", verseRef: "Numbers 32:13",
      options: ["30", "35", "40", "45"], correctAnswer: "40", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 15, timeLimit: 15,
      explanation: "And the LORD'S anger was kindled against Israel, and he made them wander in the wilderness forty years."
    },
    {
      id: "tc-i-001", type: "timed_challenge", prompt: "Who was the mother of Samuel?", verseRef: "1 Samuel 1:20",
      options: ["Ruth", "Hannah", "Rachel", "Leah"], correctAnswer: "Hannah", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "Wherefore it came to pass, when the time was come about after Hannah had conceived, that she bare a son, and called his name Samuel."
    },
    {
      id: "tc-i-002", type: "timed_challenge", prompt: "How many wives did Solomon have?", verseRef: "1 Kings 11:3",
      options: ["500", "700", "900", "1000"], correctAnswer: "700", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "And he had seven hundred wives, princesses, and three hundred concubines."
    },
    {
      id: "tc-i-003", type: "timed_challenge", prompt: "Who interpreted Pharaoh's dreams?", verseRef: "Genesis 41:25",
      options: ["Moses", "Joseph", "Daniel", "Ezekiel"], correctAnswer: "Joseph", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "And Joseph said unto Pharaoh, The dream of Pharaoh is one: God hath shewed Pharaoh what he is about to do."
    },
    {
      id: "tc-i-004", type: "timed_challenge", prompt: "How many days did it rain during the flood?", verseRef: "Genesis 7:12",
      options: ["30", "40", "50", "60"], correctAnswer: "40", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "And the rain was upon the earth forty days and forty nights."
    },
    {
      id: "tc-a-001", type: "timed_challenge", prompt: "Who was the Roman governor when Jesus was crucified?", verseRef: "Matthew 27:2",
      options: ["Herod", "Pilate", "Felix", "Festus"], correctAnswer: "Pilate", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 25, timeLimit: 10,
      explanation: "And when they had bound him, they led him away, and delivered him to Pontius Pilate the governor."
    }
  ];
}

// Retrieves a single question by its ID.
export const getQuestionById = api<GetQuestionByIdRequest, { question: Question | null }>(
  { expose: false, method: "POST", path: "/trivia/internal/question" },
  async ({ id }) => {
    try {
      console.log('Getting question by ID:', id);
      
      // First try to get from database
      const questionRow = await db.queryRow<{
        id: string;
        type: string;
        prompt: string;
        verse_ref: string;
        options: string | null;
        correct_answer: string;
        correct_index: number | null;
        category: string;
        difficulty: string;
        xp: number;
        explanation: string;
        time_limit: number | null;
      }>`SELECT * FROM questions WHERE id = ${id}`;

      if (questionRow) {
        const question: Question = {
          id: questionRow.id,
          type: questionRow.type as QuestionType,
          prompt: questionRow.prompt,
          verseRef: questionRow.verse_ref,
          options: questionRow.options ? JSON.parse(questionRow.options) : undefined,
          correctAnswer: questionRow.correct_answer,
          correctIndex: questionRow.correct_index || undefined,
          category: questionRow.category as QuestionCategory,
          difficulty: questionRow.difficulty as QuestionDifficulty,
          xp: questionRow.xp,
          explanation: questionRow.explanation,
          timeLimit: questionRow.time_limit || undefined,
        };
        console.log('Question found in database:', question);
        return { question };
      }

      // Fall back to sample questions if not in database
      const questions = getSampleQuestions();
      const question = questions.find(q => q.id === id);
      console.log('Question found in samples:', question ? 'yes' : 'no');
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
      console.log('Getting questions with filters:', req);
      
      // First try to get from database
      let query = 'SELECT * FROM questions WHERE 1=1';
      const params: any[] = [];
      let paramIndex = 1;

      if (req.type) {
        query += ` AND type = $${paramIndex}`;
        params.push(req.type);
        paramIndex++;
      }
      if (req.difficulty) {
        query += ` AND difficulty = $${paramIndex}`;
        params.push(req.difficulty);
        paramIndex++;
      }
      if (req.category) {
        query += ` AND category = $${paramIndex}`;
        params.push(req.category);
        paramIndex++;
      }

      // Add random ordering and limit
      const limit = req.limit || 10;
      query += ` ORDER BY RANDOM() LIMIT $${paramIndex}`;
      params.push(limit);

      console.log('Database query:', query, params);

      const questionRows = await db.rawQueryAll<{
        id: string;
        type: string;
        prompt: string;
        verse_ref: string;
        options: string | null;
        correct_answer: string;
        correct_index: number | null;
        category: string;
        difficulty: string;
        xp: number;
        explanation: string;
        time_limit: number | null;
      }>(query, ...params);

      console.log('Questions from database:', questionRows.length);

      if (questionRows.length > 0) {
        const questions: Question[] = questionRows.map(row => ({
          id: row.id,
          type: row.type as QuestionType,
          prompt: row.prompt,
          verseRef: row.verse_ref,
          options: row.options ? JSON.parse(row.options) : undefined,
          correctAnswer: row.correct_answer,
          correctIndex: row.correct_index || undefined,
          category: row.category as QuestionCategory,
          difficulty: row.difficulty as QuestionDifficulty,
          xp: row.xp,
          explanation: row.explanation,
          timeLimit: row.time_limit || undefined,
        }));

        console.log('Returning questions from database:', questions.length);
        return { questions };
      }

      // Fall back to sample questions if database is empty
      console.log('No questions in database, using sample questions');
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

      console.log('Returning sample questions:', limited.length);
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
      console.log('Seeding questions...');

      // Check if questions already exist
      const existingCount = await db.queryRow<{ count: string }>`
        SELECT COUNT(*) as count FROM questions
      `;

      if (existingCount?.count && parseInt(existingCount.count) > 0) {
        console.log('Questions already seeded, count:', existingCount.count);
        return { message: `Database already has ${existingCount.count} questions` };
      }

      const questions = getSampleQuestions();
      console.log('Seeding', questions.length, 'questions...');

      // Insert questions
      for (const question of questions) {
        await db.exec`
          INSERT INTO questions (id, type, prompt, verse_ref, options, correct_answer, correct_index, category, difficulty, xp, explanation, time_limit)
          VALUES (
            ${question.id}, 
            ${question.type}, 
            ${question.prompt}, 
            ${question.verseRef}, 
            ${question.options ? JSON.stringify(question.options) : null}, 
            ${question.correctAnswer}, 
            ${question.correctIndex || null}, 
            ${question.category}, 
            ${question.difficulty}, 
            ${question.xp}, 
            ${question.explanation}, 
            ${question.timeLimit || null}
          )
        `;
      }

      console.log('Questions seeded successfully, count:', questions.length);
      return { message: `Seeded ${questions.length} questions` };
    } catch (error) {
      console.error('Error seeding questions:', error);
      return { message: `Error: ${(error as Error).message}` };
    }
  }
);
