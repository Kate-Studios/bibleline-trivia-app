import { api } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";

const db = new SQLDatabase("trivia", {
  migrations: "./migrations",
});

export type QuestionType = "multiple_choice" | "true_false" | "fill_blank" | "timed_challenge";
export type QuestionCategory = "people" | "miracles" | "salvation" | "history" | "prophecy" | "wisdom";
export type QuestionDifficulty = "beginner" | "intermediate" | "advanced";

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  verseRef: string;
  options?: string[];
  correctAnswer: string;
  correctIndex?: number;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  xp: number;
  explanation: string;
  timeLimit?: number;
}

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

// Retrieves a single question by its ID.
export const getQuestionById = api<GetQuestionByIdRequest, { question: Question | null }>(
  { expose: false, method: "POST", path: "/trivia/internal/question" },
  async ({ id }) => {
    const row = await db.queryRow<any>`SELECT * FROM questions WHERE id = ${id}`;
    if (!row) {
      return { question: null };
    }
    const question: Question = {
      id: row.id,
      type: row.type,
      prompt: row.prompt,
      verseRef: row.verse_ref,
      options: row.options ? JSON.parse(row.options) : undefined,
      correctAnswer: row.correct_answer,
      correctIndex: row.correct_index === null ? undefined : row.correct_index,
      category: row.category,
      difficulty: row.difficulty,
      xp: row.xp,
      explanation: row.explanation,
      timeLimit: row.time_limit === null ? undefined : row.time_limit,
    };
    return { question };
  }
);

// Retrieves trivia questions based on filters.
export const getQuestions = api<GetQuestionsRequest, GetQuestionsResponse>(
  { expose: true, method: "POST", path: "/trivia/questions" },
  async (req) => {
    // Auto-seed if no questions exist
    const count = await db.queryRow<{ count: string }>`SELECT COUNT(*) as count FROM questions`;
    if (!count || parseInt(count.count) === 0) {
      await seedQuestionsInternal();
    }

    let query = "SELECT * FROM questions";
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (req.type) {
      conditions.push(`type = $${params.length + 1}`);
      params.push(req.type);
    }
    if (req.difficulty) {
      conditions.push(`difficulty = $${params.length + 1}`);
      params.push(req.difficulty);
    }
    if (req.category) {
      conditions.push(`category = $${params.length + 1}`);
      params.push(req.category);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(" AND ")}`;
    }

    query += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
    params.push(req.limit || 10);

    const rows = await db.rawQueryAll<any>(query, ...params);
    
    // Parse options JSON and map to proper interface
    const questions: Question[] = rows.map(row => ({
      id: row.id,
      type: row.type,
      prompt: row.prompt,
      verseRef: row.verse_ref,
      options: row.options ? JSON.parse(row.options) : undefined,
      correctAnswer: row.correct_answer,
      correctIndex: row.correct_index === null ? undefined : row.correct_index,
      category: row.category,
      difficulty: row.difficulty,
      xp: row.xp,
      explanation: row.explanation,
      timeLimit: row.time_limit === null ? undefined : row.time_limit,
    }));

    return { questions };
  }
);

// Initializes the database with sample questions.
export const seedQuestions = api<void, { message: string }>(
  { expose: true, method: "POST", path: "/trivia/seed" },
  async () => {
    return await seedQuestionsInternal();
  }
);

async function seedQuestionsInternal(): Promise<{ message: string }> {
  // Check if questions already exist
  const existingCount = await db.queryRow<{ count: string }>`
    SELECT COUNT(*) as count FROM questions
  `;

  if (existingCount?.count && parseInt(existingCount.count) > 0) {
    return { message: "Questions already seeded" };
  }

  const questions = getSampleQuestions();
  
  for (const q of questions) {
    await db.exec`
      INSERT INTO questions (id, type, prompt, verse_ref, options, correct_answer, correct_index, category, difficulty, xp, explanation, time_limit)
      VALUES (${q.id}, ${q.type}, ${q.prompt}, ${q.verseRef}, ${q.options ? JSON.stringify(q.options) : null}, ${q.correctAnswer}, ${q.correctIndex === undefined ? null : q.correctIndex}, ${q.category}, ${q.difficulty}, ${q.xp}, ${q.explanation}, ${q.timeLimit || null})
    `;
  }

  return { message: `Seeded ${questions.length} questions` };
}

function getSampleQuestions(): Question[] {
  return [
    // ==================================
    // Multiple Choice - Beginner (30)
    // ==================================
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
      id: "mc-b-011", type: "multiple_choice", prompt: "Who was the wisest king of Israel?", verseRef: "1 Kings 3:12",
      options: ["David", "Saul", "Solomon", "Hezekiah"], correctAnswer: "Solomon", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "God granted Solomon wisdom greater than any other king."
    },
    {
      id: "mc-b-012", type: "multiple_choice", prompt: "What was the first miracle Jesus performed?", verseRef: "John 2:11",
      options: ["Healing the blind", "Walking on water", "Turning water to wine", "Feeding 5000"], correctAnswer: "Turning water to wine", correctIndex: 2,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "This beginning of miracles did Jesus in Cana of Galilee, and manifested forth his glory."
    },
    {
      id: "mc-b-013", type: "multiple_choice", prompt: "How long was Jesus in the wilderness being tempted?", verseRef: "Matthew 4:2",
      options: ["30 days", "40 days", "50 days", "70 days"], correctAnswer: "40 days", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And when he had fasted forty days and forty nights, he was afterward an hungred."
    },
    {
      id: "mc-b-014", type: "multiple_choice", prompt: "What is the first book of the New Testament?", verseRef: "New Testament",
      options: ["Genesis", "Matthew", "Acts", "Revelation"], correctAnswer: "Matthew", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "The Gospel of Matthew is the first book in the canonical order of the New Testament."
    },
    {
      id: "mc-b-015", type: "multiple_choice", prompt: "What did God use to create Eve?", verseRef: "Genesis 2:22",
      options: ["Clay", "Dust", "Adam's rib", "Water"], correctAnswer: "Adam's rib", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "And the rib, which the LORD God had taken from man, made he a woman, and brought her unto the man."
    },
    {
      id: "mc-b-016", type: "multiple_choice", prompt: "Who was the mother of Jesus?", verseRef: "Luke 1:30-31",
      options: ["Mary Magdalene", "Martha", "Mary", "Elizabeth"], correctAnswer: "Mary", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And the angel said unto her, Fear not, Mary: for thou hast found favour with God. And, behold, thou shalt conceive in thy womb, and bring forth a son, and shalt call his name JESUS."
    },
    {
      id: "mc-b-017", type: "multiple_choice", prompt: "What is the shortest verse in the Bible?", verseRef: "John 11:35",
      options: ["God is love.", "Jesus wept.", "Pray without ceasing.", "Rejoice evermore."], correctAnswer: "Jesus wept.", correctIndex: 1,
      category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "John 11:35, 'Jesus wept.', is the shortest verse in the King James Version of the Bible."
    },
    {
      id: "mc-b-018", type: "multiple_choice", prompt: "What did Jesus feed 5,000 people with?", verseRef: "Matthew 14:19",
      options: ["Bread and fish", "Manna and quail", "Lamb and bread", "Wine and cheese"], correctAnswer: "Bread and fish", correctIndex: 0,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "Jesus fed the multitude with five loaves and two fishes."
    },
    {
      id: "mc-b-019", type: "multiple_choice", prompt: "Who was thrown into the lion's den?", verseRef: "Daniel 6:16",
      options: ["Joseph", "David", "Daniel", "Jeremiah"], correctAnswer: "Daniel", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Daniel was cast into the den of lions for praying to God against the king's decree, but God shut the lions' mouths."
    },
    {
      id: "mc-b-020", type: "multiple_choice", prompt: "What is the main theme of the book of Proverbs?", verseRef: "Proverbs 1:7",
      options: ["History", "Prophecy", "Wisdom", "Law"], correctAnswer: "Wisdom", correctIndex: 2,
      category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "The book of Proverbs is a collection of wise sayings, with its theme stated as 'The fear of the LORD is the beginning of knowledge'."
    },
    {
      id: "mc-b-021", type: "multiple_choice", prompt: "What does 'Gospel' mean?", verseRef: "Mark 1:1",
      options: ["Good news", "Old story", "Holy law", "Prophet's word"], correctAnswer: "Good news", correctIndex: 0,
      category: "salvation", difficulty: "beginner", xp: 10,
      explanation: "The word 'Gospel' comes from the Greek 'euangelion', which means 'good news' or 'good tidings'."
    },
    {
      id: "mc-b-022", type: "multiple_choice", prompt: "Who was the first Christian martyr?", verseRef: "Acts 7:59-60",
      options: ["Peter", "Paul", "James", "Stephen"], correctAnswer: "Stephen", correctIndex: 3,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Stephen was stoned to death after his speech to the Sanhedrin, making him the first recorded Christian martyr."
    },
    {
      id: "mc-b-023", type: "multiple_choice", prompt: "What is the last book of the Bible?", verseRef: "Revelation 1:1",
      options: ["Malachi", "Jude", "Revelation", "Acts"], correctAnswer: "Revelation", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "The book of Revelation, also known as the Apocalypse of John, is the final book of the New Testament."
    },
    {
      id: "mc-b-024", type: "multiple_choice", prompt: "What sea did Jesus calm during a storm?", verseRef: "Mark 4:39",
      options: ["The Red Sea", "The Dead Sea", "The Sea of Galilee", "The Mediterranean Sea"], correctAnswer: "The Sea of Galilee", correctIndex: 2,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "Jesus was with his disciples in a ship on the Sea of Galilee when he rebuked the wind and the waves, saying, 'Peace, be still.'"
    },
    {
      id: "mc-b-025", type: "multiple_choice", prompt: "What is the Golden Rule?", verseRef: "Matthew 7:12",
      options: ["Love your neighbor", "Do to others as you would have them do to you", "Honor your father and mother", "Trust in the Lord"], correctAnswer: "Do to others as you would have them do to you", correctIndex: 1,
      category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "Therefore all things whatsoever ye would that men should do to you, do ye even so to them: for this is the law and the prophets."
    },
    {
      id: "mc-b-026", type: "multiple_choice", prompt: "What animal spoke to Balaam?", verseRef: "Numbers 22:28",
      options: ["Donkey", "Serpent", "Raven", "Dove"], correctAnswer: "Donkey", correctIndex: 0,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "And the LORD opened the mouth of the ass, and she said unto Balaam, What have I done unto thee?"
    },
    {
      id: "mc-b-027", type: "multiple_choice", prompt: "How many sons did Jacob have?", verseRef: "Genesis 35:22",
      options: ["10", "12", "14", "16"], correctAnswer: "12", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "Jacob had twelve sons, who became the fathers of the twelve tribes of Israel."
    },
    {
      id: "mc-b-028", type: "multiple_choice", prompt: "Who was the first king of Israel?", verseRef: "1 Samuel 10:24",
      options: ["David", "Saul", "Solomon", "Samuel"], correctAnswer: "Saul", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "And Samuel said to all the people, See ye him whom the LORD hath chosen... And all the people shouted, and said, God save the king."
    },
    {
      id: "mc-b-029", type: "multiple_choice", prompt: "What did God place in the Garden of Eden to guard the tree of life?", verseRef: "Genesis 3:24",
      options: ["Angels", "Cherubims", "Seraphims", "A wall"], correctAnswer: "Cherubims", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "So he drove out the man; and he placed at the east of the garden of Eden Cherubims, and a flaming sword which turned every way."
    },
    {
      id: "mc-b-030", type: "multiple_choice", prompt: "How many books are in the Old Testament?", verseRef: "Biblical Canon",
      options: ["37", "39", "41", "43"], correctAnswer: "39", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "The Protestant Old Testament contains 39 books, from Genesis to Malachi."
    },

    // ==================================
    // Multiple Choice - Intermediate (30)
    // ==================================
    {
      id: "mc-i-001", type: "multiple_choice", prompt: "Which prophet confronted King Ahab about Naboth's vineyard?", verseRef: "1 Kings 21:17-19",
      options: ["Elijah", "Elisha", "Isaiah", "Jeremiah"], correctAnswer: "Elijah", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And the word of the LORD came to Elijah the Tishbite, saying, Arise, go down to meet Ahab king of Israel... Thus saith the LORD, Hast thou killed, and also taken possession?"
    },
    {
      id: "mc-i-002", type: "multiple_choice", prompt: "What was the name of the high priest who served during Jesus's trial?", verseRef: "Matthew 26:57",
      options: ["Annas", "Caiaphas", "Ananias", "Azariah"], correctAnswer: "Caiaphas", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And they that had laid hold on Jesus led him away to Caiaphas the high priest, where the scribes and the elders were assembled."
    },
    {
      id: "mc-i-003", type: "multiple_choice", prompt: "In which book would you find the Valley of Dry Bones vision?", verseRef: "Ezekiel 37",
      options: ["Daniel", "Ezekiel", "Isaiah", "Jeremiah"], correctAnswer: "Ezekiel", correctIndex: 1,
      category: "prophecy", difficulty: "intermediate", xp: 15,
      explanation: "The hand of the LORD was upon me, and carried me out in the spirit of the LORD, and set me down in the midst of the valley which was full of bones."
    },
    {
      id: "mc-i-004", type: "multiple_choice", prompt: "What miracle did Elisha perform for the widow's oil?", verseRef: "2 Kings 4:1-7",
      options: ["Multiplied it", "Turned it to wine", "Made it golden", "Purified it"], correctAnswer: "Multiplied it", correctIndex: 0,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "And it came to pass, when the vessels were full, that she said unto her son, Bring me yet a vessel. And he said unto her, There is not a vessel more. And the oil stayed."
    },
    {
      id: "mc-i-005", type: "multiple_choice", prompt: "Which king had a dream about a great statue with different metals?", verseRef: "Daniel 2",
      options: ["Darius", "Cyrus", "Nebuchadnezzar", "Belshazzar"], correctAnswer: "Nebuchadnezzar", correctIndex: 2,
      category: "prophecy", difficulty: "intermediate", xp: 15,
      explanation: "Thou, O king, sawest, and behold a great image. This great image, whose brightness was excellent, stood before thee; and the form thereof was terrible."
    },
    {
      id: "mc-i-006", type: "multiple_choice", prompt: "What was the name of Ruth's mother-in-law?", verseRef: "Ruth 1:4",
      options: ["Naomi", "Orpah", "Rachel", "Leah"], correctAnswer: "Naomi", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And they took them wives of the women of Moab; the name of the one was Orpah, and the name of the other Ruth: and they dwelled there about ten years."
    },
    {
      id: "mc-i-007", type: "multiple_choice", prompt: "In which city did Paul preach on Mars Hill?", verseRef: "Acts 17:19",
      options: ["Corinth", "Athens", "Ephesus", "Rome"], correctAnswer: "Athens", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "And they took him, and brought him unto Areopagus (Mars Hill), saying, May we know what this new doctrine, whereof thou speakest, is?"
    },
    {
      id: "mc-i-008", type: "multiple_choice", prompt: "What was the occupation of Lydia in the book of Acts?", verseRef: "Acts 16:14",
      options: ["Tent maker", "Seller of purple", "Physician", "Tax collector"], correctAnswer: "Seller of purple", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And a certain woman named Lydia, a seller of purple, of the city of Thyatira, which worshipped God, heard us."
    },
    {
      id: "mc-i-009", type: "multiple_choice", prompt: "Which judge made a rash vow concerning his daughter?", verseRef: "Judges 11:30-31",
      options: ["Gideon", "Samson", "Jephthah", "Deborah"], correctAnswer: "Jephthah", correctIndex: 2,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And Jephthah vowed a vow unto the LORD, and said, If thou shalt without fail deliver the children of Ammon into mine hands, Then it shall be, that whatsoever cometh forth of the doors of my house to meet me... shall surely be the LORD's."
    },
    {
      id: "mc-i-010", type: "multiple_choice", prompt: "What does the name 'Emmanuel' mean?", verseRef: "Matthew 1:23",
      options: ["Prince of Peace", "God with us", "Wonderful Counselor", "Mighty God"], correctAnswer: "God with us", correctIndex: 1,
      category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "Behold, a virgin shall be with child, and shall bring forth a son, and they shall call his name Emmanuel, which being interpreted is, God with us."
    },
    {
      id: "mc-i-011", type: "multiple_choice", prompt: "How many years did the Israelites wander in the wilderness?", verseRef: "Numbers 32:13",
      options: ["30", "40", "50", "70"], correctAnswer: "40", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "And the LORD's anger was kindled against Israel, and he made them wander in the wilderness forty years, until all the generation, that had done evil in the sight of the LORD, was consumed."
    },
    {
      id: "mc-i-012", type: "multiple_choice", prompt: "Which disciple was known as 'the beloved disciple'?", verseRef: "John 21:20",
      options: ["Peter", "John", "James", "Andrew"], correctAnswer: "John", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "Then Peter, turning about, seeth the disciple whom Jesus loved following; which also leaned on his breast at supper."
    },
    {
      id: "mc-i-013", type: "multiple_choice", prompt: "What was the name of Abraham's servant who found a wife for Isaac?", verseRef: "Genesis 24:2",
      options: ["Eliezer", "Lot", "Ishmael", "Melchizedek"], correctAnswer: "Eliezer", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And Abraham said unto his eldest servant of his house, that ruled over all that he had, Put, I pray thee, thy hand under my thigh."
    },
    {
      id: "mc-i-014", type: "multiple_choice", prompt: "In which book is the love poem 'Song of Songs' found?", verseRef: "Song of Solomon 1:1",
      options: ["Ecclesiastes", "Song of Solomon", "Proverbs", "Psalms"], correctAnswer: "Song of Solomon", correctIndex: 1,
      category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "The song of songs, which is Solomon's. This book is also known as the Song of Songs or Canticles."
    },
    {
      id: "mc-i-015", type: "multiple_choice", prompt: "What did Pharaoh's dreams about cows and grain represent?", verseRef: "Genesis 41:25-27",
      options: ["War and peace", "Famine and plenty", "Birth and death", "Summer and winter"], correctAnswer: "Famine and plenty", correctIndex: 1,
      category: "prophecy", difficulty: "intermediate", xp: 15,
      explanation: "And Joseph said unto Pharaoh, The dream of Pharaoh is one: God hath shewed Pharaoh what he is about to do... seven years of great plenty... And there shall arise after them seven years of famine."
    },
    {
      id: "mc-i-016", type: "multiple_choice", prompt: "Which prophet was commanded to marry an unfaithful woman as a symbol?", verseRef: "Hosea 1:2",
      options: ["Hosea", "Amos", "Micah", "Joel"], correctAnswer: "Hosea", correctIndex: 0,
      category: "prophecy", difficulty: "intermediate", xp: 15,
      explanation: "The beginning of the word of the LORD by Hosea. And the LORD said to Hosea, Go, take unto thee a wife of whoredoms and children of whoredoms."
    },
    {
      id: "mc-i-017", type: "multiple_choice", prompt: "What was the name of the mountain where Moses died?", verseRef: "Deuteronomy 34:1",
      options: ["Mount Sinai", "Mount Horeb", "Mount Nebo", "Mount Carmel"], correctAnswer: "Mount Nebo", correctIndex: 2,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "And Moses went up from the plains of Moab unto the mountain of Nebo, to the top of Pisgah, that is over against Jericho."
    },
    {
      id: "mc-i-018", type: "multiple_choice", prompt: "How many times did Jesus predict his death to his disciples?", verseRef: "Gospels",
      options: ["Once", "Twice", "Three times", "Four times"], correctAnswer: "Three times", correctIndex: 2,
      category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "Jesus explicitly predicted his death three times to his disciples in the Gospels."
    },
    {
      id: "mc-i-019", type: "multiple_choice", prompt: "Which disciple was a tax collector before following Jesus?", verseRef: "Matthew 9:9",
      options: ["Matthew", "Luke", "Mark", "Bartholomew"], correctAnswer: "Matthew", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And as Jesus passed forth from thence, he saw a man, named Matthew, sitting at the receipt of custom: and he saith unto him, Follow me. And he arose, and followed him."
    },
    {
      id: "mc-i-020", type: "multiple_choice", prompt: "What was the name of the garden where Jesus was arrested?", verseRef: "John 18:1",
      options: ["Gethsemane", "Eden", "Kidron", "Olivet"], correctAnswer: "Gethsemane", correctIndex: 0,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "When Jesus had spoken these words, he went forth with his disciples over the brook Cedron, where was a garden, into the which he entered, and his disciples."
    },
    {
      id: "mc-i-021", type: "multiple_choice", prompt: "Which king built the first temple in Jerusalem?", verseRef: "1 Kings 6:1",
      options: ["David", "Solomon", "Hezekiah", "Josiah"], correctAnswer: "Solomon", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "And it came to pass in the four hundred and eightieth year after the children of Israel were come out of the land of Egypt, in the fourth year of Solomon's reign over Israel... that he began to build the house of the LORD."
    },
    {
      id: "mc-i-022", type: "multiple_choice", prompt: "What was thrown into the fiery furnace with Shadrach, Meshach, and Abednego?", verseRef: "Daniel 3:21",
      options: ["Their weapons", "Their cloaks and garments", "Their food", "Their scrolls"], correctAnswer: "Their cloaks and garments", correctIndex: 1,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "Then these men were bound in their coats, their hosen, and their hats, and their other garments, and were cast into the midst of the burning fiery furnace."
    },
    {
      id: "mc-i-023", type: "multiple_choice", prompt: "Which woman hid the spies in Jericho?", verseRef: "Joshua 2:1",
      options: ["Rahab", "Deborah", "Ruth", "Esther"], correctAnswer: "Rahab", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And Joshua the son of Nun sent out of Shittim two men to spy secretly, saying, Go view the land, even Jericho. And they went, and came into an harlot's house, named Rahab, and lodged there."
    },
    {
      id: "mc-i-024", type: "multiple_choice", prompt: "How many days was Jonah in the belly of the great fish?", verseRef: "Jonah 1:17",
      options: ["One day", "Two days", "Three days", "Seven days"], correctAnswer: "Three days", correctIndex: 2,
      category: "prophecy", difficulty: "intermediate", xp: 15,
      explanation: "Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights."
    },
    {
      id: "mc-i-025", type: "multiple_choice", prompt: "What does 'Bethlehem' mean?", verseRef: "Historical context",
      options: ["House of God", "House of bread", "House of peace", "House of David"], correctAnswer: "House of bread", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "Bethlehem means 'house of bread' in Hebrew, which is fitting as it was a region known for its grain production."
    },
    {
      id: "mc-i-026", type: "multiple_choice", prompt: "Which apostle replaced Judas Iscariot?", verseRef: "Acts 1:26",
      options: ["Matthias", "Paul", "Barnabas", "Timothy"], correctAnswer: "Matthias", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And they gave forth their lots; and the lot fell upon Matthias; and he was numbered with the eleven apostles."
    },
    {
      id: "mc-i-027", type: "multiple_choice", prompt: "In which epistle would you find the 'love chapter'?", verseRef: "1 Corinthians 13",
      options: ["Romans", "1 Corinthians", "Ephesians", "1 John"], correctAnswer: "1 Corinthians", correctIndex: 1,
      category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "Though I speak with the tongues of men and of angels, and have not charity, I am become as sounding brass, or a tinkling cymbal."
    },
    {
      id: "mc-i-028", type: "multiple_choice", prompt: "What was the name of the centurion whose servant Jesus healed?", verseRef: "Luke 7:2",
      options: ["Julius", "Cornelius", "Not named", "Marcus"], correctAnswer: "Not named", correctIndex: 2,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "And a certain centurion's servant, who was dear unto him, was sick, and ready to die. The centurion's name is not given in this account."
    },
    {
      id: "mc-i-029", type: "multiple_choice", prompt: "Which prophet was taken up to heaven in a whirlwind?", verseRef: "2 Kings 2:11",
      options: ["Elijah", "Elisha", "Enoch", "Moses"], correctAnswer: "Elijah", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And it came to pass, as they still went on, and talked, that, behold, there appeared a chariot of fire, and horses of fire, and parted them both asunder; and Elijah went up by a whirlwind into heaven."
    },
    {
      id: "mc-i-030", type: "multiple_choice", prompt: "What was Paul's occupation before becoming an apostle?", verseRef: "Acts 18:3",
      options: ["Fisherman", "Tax collector", "Tentmaker", "Physician"], correctAnswer: "Tentmaker", correctIndex: 2,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And because he was of the same craft, he abode with them, and wrought: for by their occupation they were tentmakers."
    },

    // ==================================
    // Multiple Choice - Advanced (30)
    // ==================================
    {
      id: "mc-a-001", type: "multiple_choice", prompt: "In which year of King Uzziah's reign did Isaiah see the Lord in the temple?", verseRef: "Isaiah 6:1",
      options: ["The year King Uzziah died", "The first year", "The fifteenth year", "The twenty-fifth year"], correctAnswer: "The year King Uzziah died", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "In the year that king Uzziah died I saw also the Lord sitting upon a throne, high and lifted up, and his train filled the temple."
    },
    {
      id: "mc-a-002", type: "multiple_choice", prompt: "What was the name of the Philistine god whose temple Samson destroyed?", verseRef: "Judges 16:23",
      options: ["Baal", "Dagon", "Asherah", "Molech"], correctAnswer: "Dagon", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "Then the lords of the Philistines gathered them together for to offer a great sacrifice unto Dagon their god, and to rejoice."
    },
    {
      id: "mc-a-003", type: "multiple_choice", prompt: "Which king of Judah was struck with leprosy for offering incense in the temple?", verseRef: "2 Chronicles 26:19",
      options: ["Ahaz", "Uzziah", "Hezekiah", "Manasseh"], correctAnswer: "Uzziah", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "Then Uzziah was wroth, and had a censer in his hand to burn incense: and while he was wroth with the priests, the leprosy even rose up in his forehead before the priests."
    },
    {
      id: "mc-a-004", type: "multiple_choice", prompt: "What was the name of the servant girl who recognized Peter in the courtyard?", verseRef: "Mark 14:66-67",
      options: ["Rhoda", "Mary", "Not specified", "Martha"], correctAnswer: "Not specified", correctIndex: 2,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And as Peter was beneath in the palace, there cometh one of the maids of the high priest: And when she saw Peter warming himself, she looked upon him, and said, And thou also wast with Jesus of Nazareth."
    },
    {
      id: "mc-a-005", type: "multiple_choice", prompt: "In Ezekiel's vision, how many faces did each cherub have?", verseRef: "Ezekiel 1:6",
      options: ["Two", "Three", "Four", "Six"], correctAnswer: "Four", correctIndex: 2,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "And every one had four faces, and every one had four wings."
    },
    {
      id: "mc-a-006", type: "multiple_choice", prompt: "Which epistle contains the phrase 'faith without works is dead'?", verseRef: "James 2:26",
      options: ["Romans", "Galatians", "James", "Hebrews"], correctAnswer: "James", correctIndex: 2,
      category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "For as the body without the spirit is dead, so faith without works is dead also."
    },
    {
      id: "mc-a-007", type: "multiple_choice", prompt: "What was the name of Haman's wife in the book of Esther?", verseRef: "Esther 5:10",
      options: ["Zeresh", "Vashti", "Esther", "Abigail"], correctAnswer: "Zeresh", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "Nevertheless Haman refrained himself: and when he came home, he sent and called for his friends, and Zeresh his wife."
    },
    {
      id: "mc-a-008", type: "multiple_choice", prompt: "How many years did it take to build Solomon's temple?", verseRef: "1 Kings 6:38",
      options: ["Five years", "Seven years", "Ten years", "Twenty years"], correctAnswer: "Seven years", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "And in the eleventh year, in the month Bul, which is the eighth month, was the house finished throughout all the parts thereof, and according to all the fashion of it. So was he seven years in building it."
    },
    {
      id: "mc-a-009", type: "multiple_choice", prompt: "Which judge was left-handed and delivered Israel from Eglon?", verseRef: "Judges 3:15",
      options: ["Ehud", "Gideon", "Shamgar", "Othniel"], correctAnswer: "Ehud", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "But when the children of Israel cried unto the LORD, the LORD raised them up a deliverer, Ehud the son of Gera, a Benjamite, a man lefthanded."
    },
    {
      id: "mc-a-010", type: "multiple_choice", prompt: "What was the name of the brook where David chose stones to fight Goliath?", verseRef: "1 Samuel 17:40",
      options: ["Kidron", "Cherith", "Not specified", "Jabbok"], correctAnswer: "Not specified", correctIndex: 2,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And he took his staff in his hand, and chose him five smooth stones out of the brook, and put them in a shepherd's bag. The brook's name is not specified."
    },
    {
      id: "mc-a-011", type: "multiple_choice", prompt: "Which prophet saw a vision of a plumb line?", verseRef: "Amos 7:7-8",
      options: ["Amos", "Hosea", "Micah", "Obadiah"], correctAnswer: "Amos", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "Thus he shewed me: and, behold, the Lord stood upon a wall made by a plumbline, with a plumbline in his hand. And the LORD said unto me, Amos, what seest thou? And I said, A plumbline."
    },
    {
      id: "mc-a-012", type: "multiple_choice", prompt: "What was the original name of the disciple Barnabas?", verseRef: "Acts 4:36",
      options: ["Joseph", "Saul", "Simon", "John"], correctAnswer: "Joseph", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And Joses, who by the apostles was surnamed Barnabas, (which is, being interpreted, The son of consolation,) a Levite, and of the country of Cyprus."
    },
    {
      id: "mc-a-013", type: "multiple_choice", prompt: "In the parable of the ten virgins, how many were wise?", verseRef: "Matthew 25:2",
      options: ["Three", "Four", "Five", "Seven"], correctAnswer: "Five", correctIndex: 2,
      category: "wisdom", difficulty: "advanced", xp: 20,
      explanation: "And five of them were wise, and five were foolish."
    },
    {
      id: "mc-a-014", type: "multiple_choice", prompt: "What was the name of Abraham's nephew who was captured in Sodom?", verseRef: "Genesis 14:12",
      options: ["Lot", "Ishmael", "Eliezer", "Nahor"], correctAnswer: "Lot", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And they took Lot, Abram's brother's son, who dwelt in Sodom, and his goods, and departed."
    },
    {
      id: "mc-a-015", type: "multiple_choice", prompt: "Which epistle mentions Eutychus falling from a window?", verseRef: "Acts 20:9",
      options: ["Romans", "Acts", "1 Corinthians", "Ephesians"], correctAnswer: "Acts", correctIndex: 1,
      category: "miracles", difficulty: "advanced", xp: 20,
      explanation: "And there sat in a window a certain young man named Eutychus, being fallen into a deep sleep: and as Paul was long preaching, he sunk down with sleep, and fell down from the third loft, and was taken up dead."
    },
    {
      id: "mc-a-016", type: "multiple_choice", prompt: "What was the name of the field bought with Judas's thirty pieces of silver?", verseRef: "Matthew 27:7-8",
      options: ["Potter's field", "Field of blood", "Aceldama", "All of the above"], correctAnswer: "All of the above", correctIndex: 3,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "And they took counsel, and bought with them the potter's field, to bury strangers in. Wherefore that field was called, The field of blood, unto this day."
    },
    {
      id: "mc-a-017", type: "multiple_choice", prompt: "Which king had a dream about a tree that was cut down?", verseRef: "Daniel 4:10-14",
      options: ["Nebuchadnezzar", "Belshazzar", "Darius", "Cyrus"], correctAnswer: "Nebuchadnezzar", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "Thus were the visions of mine head in my bed; I saw, and behold a tree in the midst of the earth, and the height thereof was great... And, behold, a watcher and an holy one came down from heaven; He cried aloud, and said thus, Hew down the tree."
    },
    {
      id: "mc-a-018", type: "multiple_choice", prompt: "What was the name of Moses's father-in-law?", verseRef: "Exodus 3:1",
      options: ["Jethro", "Reuel", "Hobab", "All are correct"], correctAnswer: "All are correct", correctIndex: 3,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "Moses's father-in-law is referred to by multiple names in scripture: Jethro, Reuel, and Hobab, which may refer to the same person or different family members."
    },
    {
      id: "mc-a-019", type: "multiple_choice", prompt: "In which epistle is the 'Hall of Faith' found?", verseRef: "Hebrews 11",
      options: ["Romans", "1 Corinthians", "Hebrews", "James"], correctAnswer: "Hebrews", correctIndex: 2,
      category: "wisdom", difficulty: "advanced", xp: 20,
      explanation: "Now faith is the substance of things hoped for, the evidence of things not seen. For by it the elders obtained a good report."
    },
    {
      id: "mc-a-020", type: "multiple_choice", prompt: "What was the name of the town where Jesus raised the widow's son?", verseRef: "Luke 7:11",
      options: ["Nain", "Bethany", "Capernaum", "Cana"], correctAnswer: "Nain", correctIndex: 0,
      category: "miracles", difficulty: "advanced", xp: 20,
      explanation: "And it came to pass the day after, that he went into a city called Nain; and many of his disciples went with him, and much people."
    },
    {
      id: "mc-a-021", type: "multiple_choice", prompt: "Which prophet was commanded to lie on his side for 390 days?", verseRef: "Ezekiel 4:5",
      options: ["Jeremiah", "Ezekiel", "Daniel", "Isaiah"], correctAnswer: "Ezekiel", correctIndex: 1,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "For I have laid upon thee the years of their iniquity, according to the number of the days, three hundred and ninety days: so shalt thou bear the iniquity of the house of Israel."
    },
    {
      id: "mc-a-022", type: "multiple_choice", prompt: "What was the name of the scribe who read the law to Ezra?", verseRef: "Nehemiah 8:1",
      options: ["Ezra was the scribe", "Baruch", "Shaphan", "Jeremiah"], correctAnswer: "Ezra was the scribe", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And all the people gathered themselves together as one man into the street that was before the water gate; and they spake unto Ezra the scribe to bring the book of the law of Moses."
    },
    {
      id: "mc-a-023", type: "multiple_choice", prompt: "How many chapters are in the book of Revelation?", verseRef: "Book of Revelation",
      options: ["20", "21", "22", "24"], correctAnswer: "22", correctIndex: 2,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "The book of Revelation contains 22 chapters, ending with John's vision of the New Jerusalem."
    },
    {
      id: "mc-a-024", type: "multiple_choice", prompt: "Which gate of Jerusalem was also called the Sheep Gate?", verseRef: "Nehemiah 3:1",
      options: ["East Gate", "Sheep Gate", "Fish Gate", "Water Gate"], correctAnswer: "Sheep Gate", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "Then Eliashib the high priest rose up with his brethren the priests, and they builded the sheep gate; they sanctified it, and set up the doors of it."
    },
    {
      id: "mc-a-025", type: "multiple_choice", prompt: "What was the name of the sorcerer who opposed Paul in Cyprus?", verseRef: "Acts 13:6-8",
      options: ["Simon Magus", "Elymas", "Bar-jesus", "Both B and C"], correctAnswer: "Both B and C", correctIndex: 3,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And when they had gone through the isle unto Paphos, they found a certain sorcerer, a false prophet, a Jew, whose name was Barjesus: Which was with the deputy of the country, Sergius Paulus... But Elymas the sorcerer (for so is his name by interpretation) withstood them."
    },
    {
      id: "mc-a-026", type: "multiple_choice", prompt: "In the book of Job, what was the name of Job's first daughter after his restoration?", verseRef: "Job 42:14",
      options: ["Jemima", "Kezia", "Keren-happuch", "Not specified"], correctAnswer: "Jemima", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And he called the name of the first, Jemima; and the name of the second, Kezia; and the name of the third, Kerenhappuch."
    },
    {
      id: "mc-a-027", type: "multiple_choice", prompt: "Which Persian king allowed the Jews to return and rebuild the temple?", verseRef: "Ezra 1:1-2",
      options: ["Darius", "Cyrus", "Artaxerxes", "Xerxes"], correctAnswer: "Cyrus", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "Now in the first year of Cyrus king of Persia, that the word of the LORD by the mouth of Jeremiah might be fulfilled, the LORD stirred up the spirit of Cyrus king of Persia, that he made a proclamation."
    },
    {
      id: "mc-a-028", type: "multiple_choice", prompt: "What was the name of the Moabite god to whom Solomon built a high place?", verseRef: "1 Kings 11:7",
      options: ["Baal", "Chemosh", "Milcom", "Ashtoreth"], correctAnswer: "Chemosh", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "Then did Solomon build an high place for Chemosh, the abomination of Moab, in the hill that is before Jerusalem."
    },
    {
      id: "mc-a-029", type: "multiple_choice", prompt: "In which epistle does Paul mention his thorn in the flesh?", verseRef: "2 Corinthians 12:7",
      options: ["1 Corinthians", "2 Corinthians", "Galatians", "Ephesians"], correctAnswer: "2 Corinthians", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "And lest I should be exalted above measure through the abundance of the revelations, there was given to me a thorn in the flesh, the messenger of Satan to buffet me."
    },
    {
      id: "mc-a-030", type: "multiple_choice", prompt: "What was the name of the pool where Jesus healed the paralytic man?", verseRef: "John 5:2",
      options: ["Bethesda", "Siloam", "Bethzatha", "Both A and C"], correctAnswer: "Both A and C", correctIndex: 3,
      category: "miracles", difficulty: "advanced", xp: 20,
      explanation: "Now there is at Jerusalem by the sheep market a pool, which is called in the Hebrew tongue Bethesda, having five porches. (Some manuscripts use Bethzatha)"
    },

    // ==================================
    // True/False - Beginner (20)
    // ==================================
    {
      id: "tf-b-001", type: "true_false", prompt: "The first book of the Bible is Genesis.", verseRef: "Genesis 1:1",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "True. Genesis is the first book of the Bible, beginning with 'In the beginning God created the heaven and the earth.'"
    },
    {
      id: "tf-b-002", type: "true_false", prompt: "Jesus walked on water.", verseRef: "Matthew 14:25",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "True. Jesus walked on the sea to reach his disciples in their boat."
    },
    {
      id: "tf-b-003", type: "true_false", prompt: "The last book of the Bible is Revelation.", verseRef: "Revelation 1:1",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "True. The book of Revelation is the final book of the Bible."
    },
    {
      id: "tf-b-004", type: "true_false", prompt: "David killed Goliath with a sword.", verseRef: "1 Samuel 17:50",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "False. David killed Goliath with a sling and stone. He only used Goliath's sword after the giant had fallen."
    },
    {
      id: "tf-b-005", type: "true_false", prompt: "God created the world in seven days.", verseRef: "Genesis 2:2",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "False. God created the world in six days and rested on the seventh day."
    },
    {
      id: "tf-b-006", type: "true_false", prompt: "Jesus was baptized by John the Baptist.", verseRef: "Matthew 3:13",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "True. Then cometh Jesus from Galilee to Jordan unto John, to be baptized of him."
    },
    {
      id: "tf-b-007", type: "true_false", prompt: "The Ten Commandments were given to Abraham.", verseRef: "Exodus 20",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "False. The Ten Commandments were given to Moses on Mount Sinai."
    },
    {
      id: "tf-b-008", type: "true_false", prompt: "Zacchaeus was a very tall man.", verseRef: "Luke 19:3",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "False. The Bible says Zacchaeus 'was little of stature' and had to climb a tree to see Jesus."
    },
    {
      id: "tf-b-009", type: "true_false", prompt: "The book of Psalms contains 150 chapters.", verseRef: "Book of Psalms",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "True. The book of Psalms is comprised of 150 individual psalms."
    },
    {
      id: "tf-b-010", type: "true_false", prompt: "Jesus's earthly father, Joseph, was a fisherman.", verseRef: "Matthew 13:55",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "False. Joseph was a carpenter."
    },
    {
      id: "tf-b-011", type: "true_false", prompt: "The fruit Adam and Eve ate is identified as an apple.", verseRef: "Genesis 3",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "False. The Bible refers to it only as the 'fruit of the tree of the knowledge of good and evil'."
    },
    {
      id: "tf-b-012", type: "true_false", prompt: "Jesus healed 10 lepers, and all of them returned to thank him.", verseRef: "Luke 17:17",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "False. Only one of the ten lepers, a Samaritan, returned to thank Jesus."
    },
    {
      id: "tf-b-013", type: "true_false", prompt: "The apostle Paul's name was originally Saul.", verseRef: "Acts 13:9",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "True. Saul, who was also called Paul, was his Roman name, which he used in his ministry to the Gentiles."
    },
    {
      id: "tf-b-014", type: "true_false", prompt: "The Tower of Babel was built in Egypt.", verseRef: "Genesis 11:2",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "False. It was built in the land of Shinar, which is in Mesopotamia."
    },
    {
      id: "tf-b-015", type: "true_false", prompt: "The Beatitudes are found in the book of Matthew.", verseRef: "Matthew 5:3-12",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "True. The Beatitudes are the opening blessings of the Sermon on the Mount in Matthew 5."
    },
    {
      id: "tf-b-016", type: "true_false", prompt: "John the Baptist was Jesus's older brother.", verseRef: "Luke 1",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 10,
      explanation: "False. John the Baptist was Jesus's cousin."
    },
    {
      id: "tf-b-017", type: "true_false", prompt: "The 'Promised Land' is another name for Canaan.", verseRef: "Genesis 17:8",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "True. God promised the land of Canaan to Abraham and his descendants."
    },
    {
      id: "tf-b-018", type: "true_false", prompt: "Jesus was crucified in Jerusalem.", verseRef: "John 19:17-18",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "True. Jesus was crucified at a place called Golgotha, outside the city walls of Jerusalem."
    },
    {
      id: "tf-b-019", type: "true_false", prompt: "The book of Acts was written by the apostle Peter.", verseRef: "Acts 1:1",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 10,
      explanation: "False. The book of Acts is traditionally attributed to Luke, the author of the Gospel of Luke."
    },
    {
      id: "tf-b-020", type: "true_false", prompt: "The concept of 'salvation' means being saved from sin and its consequences.", verseRef: "Romans 6:23",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "salvation", difficulty: "beginner", xp: 10,
      explanation: "True. Salvation through Christ is deliverance from the penalty of sin, which is death."
    },

    // ==================================
    // True/False - Intermediate (20)
    // ==================================
    {
      id: "tf-i-001", type: "true_false", prompt: "Melchizedek was both a king and a priest.", verseRef: "Genesis 14:18",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. And Melchizedek king of Salem brought forth bread and wine: and he was the priest of the most high God."
    },
    {
      id: "tf-i-002", type: "true_false", prompt: "The book of Esther mentions God by name.", verseRef: "Book of Esther",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "False. The book of Esther is unique in that it never explicitly mentions God by name, though His providence is evident throughout."
    },
    {
      id: "tf-i-003", type: "true_false", prompt: "Paul was bitten by a poisonous snake on the island of Malta.", verseRef: "Acts 28:3-5",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "True. And when Paul had gathered a bundle of sticks, and laid them on the fire, there came a viper out of the heat, and fastened on his hand... And he shook off the beast into the fire, and felt no harm."
    },
    {
      id: "tf-i-004", type: "true_false", prompt: "Solomon asked God for wisdom rather than riches.", verseRef: "1 Kings 3:9",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "True. Give therefore thy servant an understanding heart to judge thy people, that I may discern between good and bad."
    },
    {
      id: "tf-i-005", type: "true_false", prompt: "The prophet Balaam's donkey spoke to him.", verseRef: "Numbers 22:28",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "True. And the LORD opened the mouth of the ass, and she said unto Balaam, What have I done unto thee, that thou hast smitten me these three times?"
    },
    {
      id: "tf-i-006", type: "true_false", prompt: "Jesus was tempted in the wilderness for forty days.", verseRef: "Luke 4:2",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "True. Being forty days tempted of the devil. And in those days he did eat nothing: and when they were ended, he afterward hungered."
    },
    {
      id: "tf-i-007", type: "true_false", prompt: "The Ark of the Covenant contained only the stone tablets.", verseRef: "Hebrews 9:4",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "False. Which had the golden censer, and the ark of the covenant overlaid round about with gold, wherein was the golden pot that had manna, and Aaron's rod that budded, and the tables of the covenant."
    },
    {
      id: "tf-i-008", type: "true_false", prompt: "Rahab was included in the genealogy of Jesus.", verseRef: "Matthew 1:5",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. And Salmon begat Booz of Rachab; and Booz begat Obed of Ruth; and Obed begat Jesse."
    },
    {
      id: "tf-i-009", type: "true_false", prompt: "The walls of Jericho fell after the Israelites marched around them for seven days.", verseRef: "Joshua 6:15",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "True. And it came to pass on the seventh day, that they rose early about the dawning of the day, and compassed the city after the same manner seven times."
    },
    {
      id: "tf-i-010", type: "true_false", prompt: "Timothy's mother was Greek.", verseRef: "Acts 16:1",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "False. Then came he to Derbe and Lystra: and, behold, a certain disciple was there, named Timotheus, the son of a certain woman, which was a Jewess, and believed; but his father was a Greek."
    },
    {
      id: "tf-i-011", type: "true_false", prompt: "Gideon's army was reduced to 300 men.", verseRef: "Judges 7:7",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. And the LORD said unto Gideon, By the three hundred men that lapped will I save you, and deliver the Midianites into thine hand."
    },
    {
      id: "tf-i-012", type: "true_false", prompt: "Jesus cleansed the temple twice during his ministry.", verseRef: "John 2:13-16, Matthew 21:12-13",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "True. Jesus cleansed the temple at the beginning of his ministry (John 2) and again near the end (Matthew 21)."
    },
    {
      id: "tf-i-013", type: "true_false", prompt: "The prophet Jeremiah was known as the 'weeping prophet'.", verseRef: "Jeremiah 9:1",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. Oh that my head were waters, and mine eyes a fountain of tears, that I might weep day and night for the slain of the daughter of my people!"
    },
    {
      id: "tf-i-014", type: "true_false", prompt: "The tribe of Levi received a territorial inheritance like the other tribes.", verseRef: "Numbers 18:20",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "False. And the LORD spake unto Aaron, Thou shalt have no inheritance in their land, neither shalt thou have any part among them: I am thy part and thine inheritance among the children of Israel."
    },
    {
      id: "tf-i-015", type: "true_false", prompt: "Paul was shipwrecked three times.", verseRef: "2 Corinthians 11:25",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. Thrice was I beaten with rods, once was I stoned, thrice I suffered shipwreck, a night and a day I have been in the deep."
    },
    {
      id: "tf-i-016", type: "true_false", prompt: "The book of Revelation was written on the island of Patmos.", verseRef: "Revelation 1:9",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "True. I John, who also am your brother, and companion in tribulation, and in the kingdom and patience of Jesus Christ, was in the isle that is called Patmos, for the word of God, and for the testimony of Jesus Christ."
    },
    {
      id: "tf-i-017", type: "true_false", prompt: "Moses was 120 years old when he died.", verseRef: "Deuteronomy 34:7",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. And Moses was an hundred and twenty years old when he died: his eye was not dim, nor his natural force abated."
    },
    {
      id: "tf-i-018", type: "true_false", prompt: "The Holy Spirit descended like a dove at Jesus's baptism.", verseRef: "Matthew 3:16",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "True. And Jesus, when he was baptized, went up straightway out of the water: and, lo, the heavens were opened unto him, and he saw the Spirit of God descending like a dove, and lighting upon him."
    },
    {
      id: "tf-i-019", type: "true_false", prompt: "King Saul consulted a witch before his final battle.", verseRef: "1 Samuel 28:7",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 15,
      explanation: "True. Then said Saul unto his servants, Seek me a woman that hath a familiar spirit, that I may go to her, and inquire of her."
    },
    {
      id: "tf-i-020", type: "true_false", prompt: "The New Testament contains 27 books.", verseRef: "Biblical Canon",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "intermediate", xp: 15,
      explanation: "True. The New Testament contains 27 books, from Matthew to Revelation."
    },

    // ==================================
    // True/False - Advanced (20)
    // ==================================
    {
      id: "tf-a-001", type: "true_false", prompt: "The book of Hebrews names its author.", verseRef: "Book of Hebrews",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "False. The book of Hebrews does not explicitly name its author, though it has traditionally been attributed to Paul."
    },
    {
      id: "tf-a-002", type: "true_false", prompt: "Enoch was translated to heaven without dying.", verseRef: "Genesis 5:24",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "True. And Enoch walked with God: and he was not; for God took him."
    },
    {
      id: "tf-a-003", type: "true_false", prompt: "The Sadducees believed in the resurrection of the dead.", verseRef: "Acts 23:8",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "False. For the Sadducees say that there is no resurrection, neither angel, nor spirit: but the Pharisees confess both."
    },
    {
      id: "tf-a-004", type: "true_false", prompt: "Paul quotes a pagan poet in his sermon on Mars Hill.", verseRef: "Acts 17:28",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "wisdom", difficulty: "advanced", xp: 20,
      explanation: "True. For in him we live, and move, and have our being; as certain also of your own poets have said, For we are also his offspring."
    },
    {
      id: "tf-a-005", type: "true_false", prompt: "The tribe of Dan is mentioned in the 144,000 sealed in Revelation.", verseRef: "Revelation 7:4-8",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "False. The tribe of Dan is notably absent from the list of the 144,000 sealed tribes in Revelation 7."
    },
    {
      id: "tf-a-006", type: "true_false", prompt: "Ezra was both a priest and a scribe.", verseRef: "Ezra 7:11",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "True. Now this is the copy of the letter that the king Artaxerxes gave unto Ezra the priest, the scribe."
    },
    {
      id: "tf-a-007", type: "true_false", prompt: "The book of Ecclesiastes was written by King Solomon.", verseRef: "Ecclesiastes 1:1",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "wisdom", difficulty: "advanced", xp: 20,
      explanation: "True. The words of the Preacher, the son of David, king in Jerusalem. This traditionally refers to Solomon."
    },
    {
      id: "tf-a-008", type: "true_false", prompt: "Jesus spoke seven words from the cross.", verseRef: "Gospels",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "True. The seven last words of Christ are recorded across the four Gospels, though no single Gospel records all seven."
    },
    {
      id: "tf-a-009", type: "true_false", prompt: "The Urim and Thummim were used by priests to discern God's will.", verseRef: "Exodus 28:30",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "True. And thou shalt put in the breastplate of judgment the Urim and the Thummim; and they shall be upon Aaron's heart, when he goeth in before the LORD."
    },
    {
      id: "tf-a-010", type: "true_false", prompt: "The Ethiopian eunuch was reading from the book of Jeremiah when Philip met him.", verseRef: "Acts 8:30",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "False. And Philip ran thither to him, and heard him read the prophet Esaias (Isaiah), and said, Understandest thou what thou readest?"
    },
    {
      id: "tf-a-011", type: "true_false", prompt: "Pontius Pilate's wife had a dream about Jesus.", verseRef: "Matthew 27:19",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "True. When he was set down on the judgment seat, his wife sent unto him, saying, Have thou nothing to do with that just man: for I have suffered many things this day in a dream because of him."
    },
    {
      id: "tf-a-012", type: "true_false", prompt: "The tabernacle had three courts.", verseRef: "Tabernacle structure",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 20,
      explanation: "False. The tabernacle had one outer court, with the Holy Place and Holy of Holies inside the tabernacle structure itself."
    },
    {
      id: "tf-a-013", type: "true_false", prompt: "King Nebuchadnezzar ate grass like an ox for seven years.", verseRef: "Daniel 4:33",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "True. The same hour was the thing fulfilled upon Nebuchadnezzar: and he was driven from men, and did eat grass as oxen... till seven times passed over him."
    },
    {
      id: "tf-a-014", type: "true_false", prompt: "The two witnesses in Revelation prophesy for 1,260 days.", verseRef: "Revelation 11:3",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "True. And I will give power unto my two witnesses, and they shall prophesy a thousand two hundred and threescore days, clothed in sackcloth."
    },
    {
      id: "tf-a-015", type: "true_false", prompt: "Cornelius was the first Gentile convert to Christianity.", verseRef: "Acts 10",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "True. Cornelius, the Roman centurion, was the first recorded Gentile convert, marking a pivotal moment in early Christianity."
    },
    {
      id: "tf-a-016", type: "true_false", prompt: "The book of Job is considered part of the wisdom literature.", verseRef: "Literary classification",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "wisdom", difficulty: "advanced", xp: 20,
      explanation: "True. Job, along with Proverbs, Ecclesiastes, and some Psalms, is classified as wisdom literature in the Old Testament."
    },
    {
      id: "tf-a-017", type: "true_false", prompt: "Methuselah lived longer than any other person mentioned in the Bible.", verseRef: "Genesis 5:27",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "True. And all the days of Methuselah were nine hundred sixty and nine years: and he died."
    },
    {
      id: "tf-a-018", type: "true_false", prompt: "The book of Malachi ends with a curse.", verseRef: "Malachi 4:6",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "True. Lest I come and smite the earth with a curse. This is the final verse of the Old Testament."
    },
    {
      id: "tf-a-019", type: "true_false", prompt: "Paul's conversion occurred on the road to Damascus.", verseRef: "Acts 9:3",
      options: ["True", "False"], correctAnswer: "True", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 20,
      explanation: "True. And as he journeyed, he came near Damascus: and suddenly there shined round about him a light from heaven."
    },
    {
      id: "tf-a-020", type: "true_false", prompt: "The word 'Trinity' appears in the Bible.", verseRef: "Biblical terminology",
      options: ["True", "False"], correctAnswer: "False", correctIndex: 1,
      category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "False. While the concept of the Trinity is taught in Scripture, the word 'Trinity' itself does not appear in the Bible."
    },

    // ==================================
    // Fill in the Blank - Beginner (20)
    // ==================================
    {
      id: "fb-b-001", type: "fill_blank", prompt: "In the beginning God created the _____ and the earth.", verseRef: "Genesis 1:1",
      correctAnswer: "heaven", category: "history", difficulty: "beginner", xp: 10,
      explanation: "In the beginning God created the heaven and the earth."
    },
    {
      id: "fb-b-002", type: "fill_blank", prompt: "For God so loved the _____ that he gave his only begotten Son.", verseRef: "John 3:16",
      correctAnswer: "world", category: "salvation", difficulty: "beginner", xp: 10,
      explanation: "For God so loved the world, that he gave his only begotten Son..."
    },
    {
      id: "fb-b-003", type: "fill_blank", prompt: "The Lord is my _____, I shall not want.", verseRef: "Psalm 23:1",
      correctAnswer: "shepherd", category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "The LORD is my shepherd; I shall not want."
    },
    {
      id: "fb-b-004", type: "fill_blank", prompt: "And God said, Let there be _____: and there was _____.", verseRef: "Genesis 1:3",
      correctAnswer: "light", category: "history", difficulty: "beginner", xp: 10,
      explanation: "And God said, Let there be light: and there was light."
    },
    {
      id: "fb-b-005", type: "fill_blank", prompt: "Jesus saith unto him, I am the way, the truth, and the _____.", verseRef: "John 14:6",
      correctAnswer: "life", category: "salvation", difficulty: "beginner", xp: 10,
      explanation: "Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me."
    },
    {
      id: "fb-b-006", type: "fill_blank", prompt: "Blessed are the meek: for they shall inherit the _____.", verseRef: "Matthew 5:5",
      correctAnswer: "earth", category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "Blessed are the meek: for they shall inherit the earth."
    },
    {
      id: "fb-b-007", type: "fill_blank", prompt: "Train up a _____ in the way he should go: and when he is old, he will not depart from it.", verseRef: "Proverbs 22:6",
      correctAnswer: "child", category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "Train up a child in the way he should go: and when he is old, he will not depart from it."
    },
    {
      id: "fb-b-008", type: "fill_blank", prompt: "Honour thy _____ and thy mother.", verseRef: "Exodus 20:12",
      correctAnswer: "father", category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "Honour thy father and thy mother: that thy days may be long upon the land which the LORD thy God giveth thee."
    },
    {
      id: "fb-b-009", type: "fill_blank", prompt: "For the wages of sin is _____; but the gift of God is eternal life.", verseRef: "Romans 6:23",
      correctAnswer: "death", category: "salvation", difficulty: "beginner", xp: 10,
      explanation: "For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord."
    },
    {
      id: "fb-b-010", type: "fill_blank", prompt: "The first plague in Egypt turned the water into _____.", verseRef: "Exodus 7:20",
      correctAnswer: "blood", category: "miracles", difficulty: "beginner", xp: 10,
      explanation: "And all the waters that were in the river were turned to blood."
    },
    {
      id: "fb-b-011", type: "fill_blank", prompt: "David's father was named _____.", verseRef: "1 Samuel 16:10",
      correctAnswer: "Jesse", category: "people", difficulty: "beginner", xp: 10,
      explanation: "Jesse was the father of King David."
    },
    {
      id: "fb-b-012", type: "fill_blank", prompt: "The book of _____ comes after the book of Genesis.", verseRef: "Bible Order",
      correctAnswer: "Exodus", category: "history", difficulty: "beginner", xp: 10,
      explanation: "The first five books of the Bible are Genesis, Exodus, Leviticus, Numbers, and Deuteronomy."
    },
    {
      id: "fb-b-013", type: "fill_blank", prompt: "Jesus was crucified at a place called _____.", verseRef: "John 19:17",
      correctAnswer: "Golgotha", category: "history", difficulty: "beginner", xp: 10,
      explanation: "And he bearing his cross went forth into a place called the place of a skull, which is called in the Hebrew Golgotha."
    },
    {
      id: "fb-b-014", type: "fill_blank", prompt: "The angel _____ appeared to Mary.", verseRef: "Luke 1:26",
      correctAnswer: "Gabriel", category: "people", difficulty: "beginner", xp: 10,
      explanation: "And in the sixth month the angel Gabriel was sent from God unto a city of Galilee, named Nazareth."
    },
    {
      id: "fb-b-015", type: "fill_blank", prompt: "Love the Lord your God with all your heart, soul, and _____.", verseRef: "Matthew 22:37",
      correctAnswer: "mind", category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "Jesus said unto him, Thou shalt love the Lord thy God with all thy heart, and with all thy soul, and with all thy mind."
    },
    {
      id: "fb-b-016", type: "fill_blank", prompt: "Ask, and it shall be given you; seek, and ye shall _____.", verseRef: "Matthew 7:7",
      correctAnswer: "find", category: "wisdom", difficulty: "beginner", xp: 10,
      explanation: "Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you."
    },
    {
      id: "fb-b-017", type: "fill_blank", prompt: "Jesus said, Suffer little _____ to come unto me.", verseRef: "Matthew 19:14",
      correctAnswer: "children", category: "people", difficulty: "beginner", xp: 10,
      explanation: "But Jesus said, Suffer little children, and forbid them not, to come unto me: for of such is the kingdom of heaven."
    },
    {
      id: "fb-b-018", type: "fill_blank", prompt: "Noah's ark came to rest on Mount _____.", verseRef: "Genesis 8:4",
      correctAnswer: "Ararat", category: "history", difficulty: "beginner", xp: 10,
      explanation: "And the ark rested in the seventh month, on the seventeenth day of the month, upon the mountains of Ararat."
    },
    {
      id: "fb-b-019", type: "fill_blank", prompt: "Moses was hidden in a basket among the _____.", verseRef: "Exodus 2:3",
      correctAnswer: "bulrushes", category: "people", difficulty: "beginner", xp: 10,
      explanation: "And when she could not longer hide him, she took for him an ark of bulrushes, and daubed it with slime and with pitch, and put the child therein; and she laid it in the flags by the river's brink."
    },
    {
      id: "fb-b-020", type: "fill_blank", prompt: "The _____ shall lie down with the lamb.", verseRef: "Isaiah 11:6",
      correctAnswer: "wolf", category: "prophecy", difficulty: "beginner", xp: 10,
      explanation: "The wolf also shall dwell with the lamb, and the leopard shall lie down with the kid."
    },

    // ==================================
    // Fill in the Blank - Intermediate (20)
    // ==================================
    {
      id: "fb-i-001", type: "fill_blank", prompt: "And we know that all things work together for good to them that love God, to them who are the called according to his _____.", verseRef: "Romans 8:28",
      correctAnswer: "purpose", category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose."
    },
    {
      id: "fb-i-002", type: "fill_blank", prompt: "Trust in the LORD with all thine heart; and lean not unto thine own _____.", verseRef: "Proverbs 3:5",
      correctAnswer: "understanding", category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "Trust in the LORD with all thine heart; and lean not unto thine own understanding."
    },
    {
      id: "fb-i-003", type: "fill_blank", prompt: "Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou _____.", verseRef: "Joshua 1:9",
      correctAnswer: "goest", category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest."
    },
    {
      id: "fb-i-004", type: "fill_blank", prompt: "For by grace are ye saved through faith; and that not of yourselves: it is the _____ of God.", verseRef: "Ephesians 2:8",
      correctAnswer: "gift", category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "For by grace are ye saved through faith; and that not of yourselves: it is the gift of God."
    },
    {
      id: "fb-i-005", type: "fill_blank", prompt: "The name of the LORD is a strong _____: the righteous runneth into it, and is safe.", verseRef: "Proverbs 18:10",
      correctAnswer: "tower", category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "The name of the LORD is a strong tower: the righteous runneth into it, and is safe."
    },
    {
      id: "fb-i-006", type: "fill_blank", prompt: "But they that wait upon the LORD shall renew their _____.", verseRef: "Isaiah 40:31",
      correctAnswer: "strength", category: "prophecy", difficulty: "intermediate", xp: 15,
      explanation: "But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles."
    },
    {
      id: "fb-i-007", type: "fill_blank", prompt: "I can do all things through Christ which _____ me.", verseRef: "Philippians 4:13",
      correctAnswer: "strengtheneth", category: "salvation", difficulty: "intermediate", xp: 15,
      explanation: "I can do all things through Christ which strengtheneth me."
    },
    {
      id: "fb-i-008", type: "fill_blank", prompt: "Thy word is a lamp unto my feet, and a _____ unto my path.", verseRef: "Psalm 119:105",
      correctAnswer: "light", category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "Thy word is a lamp unto my feet, and a light unto my path."
    },
    {
      id: "fb-i-009", type: "fill_blank", prompt: "The _____ of the LORD is the beginning of wisdom.", verseRef: "Proverbs 9:10",
      correctAnswer: "fear", category: "wisdom", difficulty: "intermediate", xp: 15,
      explanation: "The fear of the LORD is the beginning of wisdom: and the knowledge of the holy is understanding."
    },
    {
      id: "fb-i-010", type: "fill_blank", prompt: "Moses parted the _____ Sea.", verseRef: "Exodus 14:21",
      correctAnswer: "Red", category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "And Moses stretched out his hand over the sea; and the LORD caused the sea to go back by a strong east wind all that night, and made the sea dry land, and the waters were divided."
    },
    {
      id: "fb-i-011", type: "fill_blank", prompt: "Elijah was taken up to heaven in a _____.", verseRef: "2 Kings 2:11",
      correctAnswer: "whirlwind", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And it came to pass, as they still went on, and talked, that, behold, there appeared a chariot of fire, and horses of fire, and parted them both asunder; and Elijah went up by a whirlwind into heaven."
    },
    {
      id: "fb-i-012", type: "fill_blank", prompt: "Daniel was thrown into the _____ den.", verseRef: "Daniel 6:16",
      correctAnswer: "lions'", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "Then the king commanded, and they brought Daniel, and cast him into the den of lions."
    },
    {
      id: "fb-i-013", type: "fill_blank", prompt: "The walls of _____ fell down after the Israelites marched around them.", verseRef: "Joshua 6:20",
      correctAnswer: "Jericho", category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "So the people shouted when the priests blew with the trumpets: and it came to pass, when the people heard the sound of the trumpet, and the people shouted with a great shout, that the wall fell down flat."
    },
    {
      id: "fb-i-014", type: "fill_blank", prompt: "Gideon defeated the Midianites with only _____ men.", verseRef: "Judges 7:7",
      correctAnswer: "300", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And the LORD said unto Gideon, By the three hundred men that lapped will I save you, and deliver the Midianites into thine hand."
    },
    {
      id: "fb-i-015", type: "fill_blank", prompt: "Paul was converted on the road to _____.", verseRef: "Acts 9:3",
      correctAnswer: "Damascus", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And as he journeyed, he came near Damascus: and suddenly there shined round about him a light from heaven."
    },
    {
      id: "fb-i-016", type: "fill_blank", prompt: "Jesus fed _____ people with five loaves and two fishes.", verseRef: "Matthew 14:21",
      correctAnswer: "5000", category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "And they that had eaten were about five thousand men, beside women and children."
    },
    {
      id: "fb-i-017", type: "fill_blank", prompt: "Ruth said to Naomi, 'Whither thou goest, I will go; and where thou lodgest, I will _____.'", verseRef: "Ruth 1:16",
      correctAnswer: "lodge", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge."
    },
    {
      id: "fb-i-018", type: "fill_blank", prompt: "The prophet _____ was swallowed by a great fish.", verseRef: "Jonah 1:17",
      correctAnswer: "Jonah", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights."
    },
    {
      id: "fb-i-019", type: "fill_blank", prompt: "Jesus raised _____ from the dead after four days.", verseRef: "John 11:43",
      correctAnswer: "Lazarus", category: "miracles", difficulty: "intermediate", xp: 15,
      explanation: "And when he thus had spoken, he cried with a loud voice, Lazarus, come forth."
    },
    {
      id: "fb-i-020", type: "fill_blank", prompt: "The apostle _____ denied Jesus three times.", verseRef: "Matthew 26:75",
      correctAnswer: "Peter", category: "people", difficulty: "intermediate", xp: 15,
      explanation: "And Peter remembered the word of Jesus, which said unto him, Before the cock crow, thou shalt deny me thrice."
    },

    // ==================================
    // Fill in the Blank - Advanced (20)
    // ==================================
    {
      id: "fb-a-001", type: "fill_blank", prompt: "Now faith is the substance of things hoped for, the _____ of things not seen.", verseRef: "Hebrews 11:1",
      correctAnswer: "evidence", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "Now faith is the substance of things hoped for, the evidence of things not seen."
    },
    {
      id: "fb-a-002", type: "fill_blank", prompt: "Before I formed thee in the belly I knew thee; and before thou camest forth out of the womb I _____ thee.", verseRef: "Jeremiah 1:5",
      correctAnswer: "sanctified", category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "Before I formed thee in the belly I knew thee; and before thou camest forth out of the womb I sanctified thee."
    },
    {
      id: "fb-a-003", type: "fill_blank", prompt: "And the Word was made flesh, and _____ among us.", verseRef: "John 1:14",
      correctAnswer: "dwelt", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "And the Word was made flesh, and dwelt among us, (and we beheld his glory, the glory as of the only begotten of the Father,) full of grace and truth."
    },
    {
      id: "fb-a-004", type: "fill_blank", prompt: "For we wrestle not against flesh and blood, but against principalities, against powers, against the rulers of the darkness of this world, against spiritual wickedness in high _____.", verseRef: "Ephesians 6:12",
      correctAnswer: "places", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "For we wrestle not against flesh and blood, but against principalities, against powers, against the rulers of the darkness of this world, against spiritual wickedness in high places."
    },
    {
      id: "fb-a-005", type: "fill_blank", prompt: "But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his _____ we are healed.", verseRef: "Isaiah 53:5",
      correctAnswer: "stripes", category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed."
    },
    {
      id: "fb-a-006", type: "fill_blank", prompt: "In the year that king _____ died I saw also the Lord sitting upon a throne, high and lifted up.", verseRef: "Isaiah 6:1",
      correctAnswer: "Uzziah", category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "In the year that king Uzziah died I saw also the Lord sitting upon a throne, high and lifted up, and his train filled the temple."
    },
    {
      id: "fb-a-007", type: "fill_blank", prompt: "The king's heart is in the hand of the LORD, as the rivers of water: he turneth it whithersoever he _____.", verseRef: "Proverbs 21:1",
      correctAnswer: "will", category: "wisdom", difficulty: "advanced", xp: 20,
      explanation: "The king's heart is in the hand of the LORD, as the rivers of water: he turneth it whithersoever he will."
    },
    {
      id: "fb-a-008", type: "fill_blank", prompt: "Beloved, now are we the sons of God, and it doth not yet appear what we shall be: but we know that, when he shall appear, we shall be like him; for we shall see him as he _____.", verseRef: "1 John 3:2",
      correctAnswer: "is", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "Beloved, now are we the sons of God, and it doth not yet appear what we shall be: but we know that, when he shall appear, we shall be like him; for we shall see him as he is."
    },
    {
      id: "fb-a-009", type: "fill_blank", prompt: "And _____ walked with God: and he was not; for God took him.", verseRef: "Genesis 5:24",
      correctAnswer: "Enoch", category: "people", difficulty: "advanced", xp: 20,
      explanation: "And Enoch walked with God: and he was not; for God took him."
    },
    {
      id: "fb-a-010", type: "fill_blank", prompt: "The Spirit itself beareth witness with our spirit, that we are the _____ of God.", verseRef: "Romans 8:16",
      correctAnswer: "children", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "The Spirit itself beareth witness with our spirit, that we are the children of God."
    },
    {
      id: "fb-a-011", type: "fill_blank", prompt: "But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things, and bring all things to your remembrance, whatsoever I have said unto _____.", verseRef: "John 14:26",
      correctAnswer: "you", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things, and bring all things to your remembrance, whatsoever I have said unto you."
    },
    {
      id: "fb-a-012", type: "fill_blank", prompt: "The sorcerer _____ opposed Paul and Barnabas in Cyprus.", verseRef: "Acts 13:8",
      correctAnswer: "Elymas", category: "people", difficulty: "advanced", xp: 20,
      explanation: "But Elymas the sorcerer (for so is his name by interpretation) withstood them, seeking to turn away the deputy from the faith."
    },
    {
      id: "fb-a-013", type: "fill_blank", prompt: "For where two or three are gathered together in my name, there am I in the _____ of them.", verseRef: "Matthew 18:20",
      correctAnswer: "midst", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "For where two or three are gathered together in my name, there am I in the midst of them."
    },
    {
      id: "fb-a-014", type: "fill_blank", prompt: "The high priest's name during Jesus's trial was _____.", verseRef: "Matthew 26:57",
      correctAnswer: "Caiaphas", category: "people", difficulty: "advanced", xp: 20,
      explanation: "And they that had laid hold on Jesus led him away to Caiaphas the high priest, where the scribes and the elders were assembled."
    },
    {
      id: "fb-a-015", type: "fill_blank", prompt: "And the _____ of the Lord shall rest upon him, the spirit of wisdom and understanding.", verseRef: "Isaiah 11:2",
      correctAnswer: "spirit", category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "And the spirit of the LORD shall rest upon him, the spirit of wisdom and understanding, the spirit of counsel and might."
    },
    {
      id: "fb-a-016", type: "fill_blank", prompt: "Wherefore God also hath highly exalted him, and given him a name which is above every _____.", verseRef: "Philippians 2:9",
      correctAnswer: "name", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "Wherefore God also hath highly exalted him, and given him a name which is above every name."
    },
    {
      id: "fb-a-017", type: "fill_blank", prompt: "But _____ the king of Judah was struck with leprosy for offering incense in the temple.", verseRef: "2 Chronicles 26:19",
      correctAnswer: "Uzziah", category: "people", difficulty: "advanced", xp: 20,
      explanation: "Then Uzziah was wroth, and had a censer in his hand to burn incense: and while he was wroth with the priests, the leprosy even rose up in his forehead."
    },
    {
      id: "fb-a-018", type: "fill_blank", prompt: "And I heard a voice from heaven saying unto me, Write, Blessed are the dead which die in the Lord from henceforth: Yea, saith the Spirit, that they may rest from their labours; and their _____ do follow them.", verseRef: "Revelation 14:13",
      correctAnswer: "works", category: "prophecy", difficulty: "advanced", xp: 20,
      explanation: "And I heard a voice from heaven saying unto me, Write, Blessed are the dead which die in the Lord from henceforth: Yea, saith the Spirit, that they may rest from their labours; and their works do follow them."
    },
    {
      id: "fb-a-019", type: "fill_blank", prompt: "For if we believe that Jesus died and rose again, even so them also which sleep in Jesus will God bring with _____.", verseRef: "1 Thessalonians 4:14",
      correctAnswer: "him", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "For if we believe that Jesus died and rose again, even so them also which sleep in Jesus will God bring with him."
    },
    {
      id: "fb-a-020", type: "fill_blank", prompt: "And he said unto me, My grace is sufficient for thee: for my strength is made perfect in _____.", verseRef: "2 Corinthians 12:9",
      correctAnswer: "weakness", category: "salvation", difficulty: "advanced", xp: 20,
      explanation: "And he said unto me, My grace is sufficient for thee: for my strength is made perfect in weakness."
    },

    // ==================================
    // Timed Challenge - All Difficulties (40)
    // ==================================
    
    // Beginner Timed Challenges (15)
    {
      id: "tc-b-001", type: "timed_challenge", prompt: "Who was the first man?", verseRef: "Genesis 2:7",
      options: ["Adam", "Abel", "Cain", "Noah"], correctAnswer: "Adam", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 10,
      explanation: "And the LORD God formed man of the dust of the ground, and breathed into his nostrils the breath of life; and man became a living soul."
    },
    {
      id: "tc-b-002", type: "timed_challenge", prompt: "How many days to create the world?", verseRef: "Genesis 1:31-2:2",
      options: ["5", "6", "7", "8"], correctAnswer: "6", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 15, timeLimit: 8,
      explanation: "God created the world in six days and rested on the seventh."
    },
    {
      id: "tc-b-003", type: "timed_challenge", prompt: "Who betrayed Jesus?", verseRef: "Matthew 26:15",
      options: ["Peter", "John", "Judas", "Thomas"], correctAnswer: "Judas", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 7,
      explanation: "Judas Iscariot betrayed Jesus for thirty pieces of silver."
    },
    {
      id: "tc-b-004", type: "timed_challenge", prompt: "Who built the ark?", verseRef: "Genesis 6:14",
      options: ["Abraham", "Moses", "Noah", "David"], correctAnswer: "Noah", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 6,
      explanation: "Noah built the ark to survive the great flood."
    },
    {
      id: "tc-b-005", type: "timed_challenge", prompt: "Giant David defeated?", verseRef: "1 Samuel 17:4",
      options: ["Samson", "Goliath", "Og", "Gog"], correctAnswer: "Goliath", correctIndex: 1,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 8,
      explanation: "David defeated the giant Goliath with a sling and stone."
    },
    {
      id: "tc-b-006", type: "timed_challenge", prompt: "First miracle of Jesus?", verseRef: "John 2:11",
      options: ["Healing blind", "Walking water", "Water to wine", "Feed 5000"], correctAnswer: "Water to wine", correctIndex: 2,
      category: "miracles", difficulty: "beginner", xp: 15, timeLimit: 10,
      explanation: "Jesus turned water into wine at the wedding in Cana."
    },
    {
      id: "tc-b-007", type: "timed_challenge", prompt: "Where was Jesus born?", verseRef: "Luke 2:4",
      options: ["Jerusalem", "Nazareth", "Bethlehem", "Capernaum"], correctAnswer: "Bethlehem", correctIndex: 2,
      category: "history", difficulty: "beginner", xp: 15, timeLimit: 7,
      explanation: "Jesus was born in Bethlehem, the city of David."
    },
    {
      id: "tc-b-008", type: "timed_challenge", prompt: "Who was swallowed by fish?", verseRef: "Jonah 1:17",
      options: ["Jonah", "Job", "Joshua", "Jeremiah"], correctAnswer: "Jonah", correctIndex: 0,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 8,
      explanation: "Jonah was swallowed by a great fish for three days and nights."
    },
    {
      id: "tc-b-009", type: "timed_challenge", prompt: "Wisest king of Israel?", verseRef: "1 Kings 3:12",
      options: ["David", "Saul", "Solomon", "Hezekiah"], correctAnswer: "Solomon", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 6,
      explanation: "Solomon was granted wisdom greater than any other king."
    },
    {
      id: "tc-b-010", type: "timed_challenge", prompt: "How many apostles?", verseRef: "Matthew 10:1",
      options: ["10", "11", "12", "13"], correctAnswer: "12", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 5,
      explanation: "Jesus chose twelve apostles."
    },
    {
      id: "tc-b-011", type: "timed_challenge", prompt: "What did Jesus feed 5000 with?", verseRef: "Matthew 14:19",
      options: ["Bread & fish", "Manna & quail", "Lamb & bread", "Wine & cheese"], correctAnswer: "Bread & fish", correctIndex: 0,
      category: "miracles", difficulty: "beginner", xp: 15, timeLimit: 9,
      explanation: "Jesus fed the multitude with five loaves and two fishes."
    },
    {
      id: "tc-b-012", type: "timed_challenge", prompt: "Lion's den prisoner?", verseRef: "Daniel 6:16",
      options: ["Joseph", "David", "Daniel", "Jeremiah"], correctAnswer: "Daniel", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 7,
      explanation: "Daniel was thrown into the lion's den but God protected him."
    },
    {
      id: "tc-b-013", type: "timed_challenge", prompt: "Shortest Bible verse?", verseRef: "John 11:35",
      options: ["God is love", "Jesus wept", "Pray always", "Rejoice ever"], correctAnswer: "Jesus wept", correctIndex: 1,
      category: "wisdom", difficulty: "beginner", xp: 15, timeLimit: 8,
      explanation: "John 11:35, 'Jesus wept.', is the shortest verse in the Bible."
    },
    {
      id: "tc-b-014", type: "timed_challenge", prompt: "First book of Bible?", verseRef: "Genesis 1:1",
      options: ["Exodus", "Genesis", "Leviticus", "Matthew"], correctAnswer: "Genesis", correctIndex: 1,
      category: "history", difficulty: "beginner", xp: 15, timeLimit: 5,
      explanation: "Genesis is the first book of the Bible."
    },
    {
      id: "tc-b-015", type: "timed_challenge", prompt: "Jesus's mother?", verseRef: "Luke 1:30-31",
      options: ["Mary Magdalene", "Martha", "Mary", "Elizabeth"], correctAnswer: "Mary", correctIndex: 2,
      category: "people", difficulty: "beginner", xp: 15, timeLimit: 6,
      explanation: "Mary was the mother of Jesus."
    },

    // Intermediate Timed Challenges (15)
    {
      id: "tc-i-001", type: "timed_challenge", prompt: "Prophet with Valley of Dry Bones vision?", verseRef: "Ezekiel 37",
      options: ["Daniel", "Ezekiel", "Isaiah", "Jeremiah"], correctAnswer: "Ezekiel", correctIndex: 1,
      category: "prophecy", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "Ezekiel saw the vision of the Valley of Dry Bones coming to life."
    },
    {
      id: "tc-i-002", type: "timed_challenge", prompt: "High priest during Jesus's trial?", verseRef: "Matthew 26:57",
      options: ["Annas", "Caiaphas", "Ananias", "Azariah"], correctAnswer: "Caiaphas", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 10,
      explanation: "Caiaphas was the high priest who presided over Jesus's trial."
    },
    {
      id: "tc-i-003", type: "timed_challenge", prompt: "Elisha's miracle with widow's what?", verseRef: "2 Kings 4:1-7",
      options: ["Oil", "Flour", "Water", "Wine"], correctAnswer: "Oil", correctIndex: 0,
      category: "miracles", difficulty: "intermediate", xp: 20, timeLimit: 11,
      explanation: "Elisha multiplied the widow's oil to pay her debts."
    },
    {
      id: "tc-i-004", type: "timed_challenge", prompt: "King with statue dream?", verseRef: "Daniel 2",
      options: ["Darius", "Cyrus", "Nebuchadnezzar", "Belshazzar"], correctAnswer: "Nebuchadnezzar", correctIndex: 2,
      category: "prophecy", difficulty: "intermediate", xp: 20, timeLimit: 13,
      explanation: "Nebuchadnezzar dreamed of a great statue with different metals."
    },
    {
      id: "tc-i-005", type: "timed_challenge", prompt: "Ruth's mother-in-law?", verseRef: "Ruth 1:4",
      options: ["Naomi", "Orpah", "Rachel", "Leah"], correctAnswer: "Naomi", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 9,
      explanation: "Naomi was Ruth's mother-in-law who returned to Bethlehem with her."
    },
    {
      id: "tc-i-006", type: "timed_challenge", prompt: "City of Paul's Mars Hill sermon?", verseRef: "Acts 17:19",
      options: ["Corinth", "Athens", "Ephesus", "Rome"], correctAnswer: "Athens", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 20, timeLimit: 10,
      explanation: "Paul preached his famous sermon on Mars Hill in Athens."
    },
    {
      id: "tc-i-007", type: "timed_challenge", prompt: "Lydia's occupation?", verseRef: "Acts 16:14",
      options: ["Tent maker", "Seller of purple", "Physician", "Tax collector"], correctAnswer: "Seller of purple", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "Lydia was a seller of purple cloth, a luxury item."
    },
    {
      id: "tc-i-008", type: "timed_challenge", prompt: "Judge with rash vow?", verseRef: "Judges 11:30-31",
      options: ["Gideon", "Samson", "Jephthah", "Deborah"], correctAnswer: "Jephthah", correctIndex: 2,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 11,
      explanation: "Jephthah made a rash vow that led to sacrificing his daughter."
    },
    {
      id: "tc-i-009", type: "timed_challenge", prompt: "Meaning of 'Emmanuel'?", verseRef: "Matthew 1:23",
      options: ["Prince of Peace", "God with us", "Wonderful", "Mighty God"], correctAnswer: "God with us", correctIndex: 1,
      category: "salvation", difficulty: "intermediate", xp: 20, timeLimit: 10,
      explanation: "Emmanuel means 'God with us'."
    },
    {
      id: "tc-i-010", type: "timed_challenge", prompt: "Years in wilderness?", verseRef: "Numbers 32:13",
      options: ["30", "40", "50", "70"], correctAnswer: "40", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 20, timeLimit: 8,
      explanation: "The Israelites wandered in the wilderness for 40 years."
    },
    {
      id: "tc-i-011", type: "timed_challenge", prompt: "Who was 'the beloved disciple'?", verseRef: "John 21:20",
      options: ["Peter", "John", "James", "Andrew"], correctAnswer: "John", correctIndex: 1,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 9,
      explanation: "John is traditionally identified as the disciple whom Jesus loved."
    },
    {
      id: "tc-i-012", type: "timed_challenge", prompt: "Who built the first temple?", verseRef: "1 Kings 6:1",
      options: ["David", "Solomon", "Hezekiah", "Josiah"], correctAnswer: "Solomon", correctIndex: 1,
      category: "history", difficulty: "intermediate", xp: 20, timeLimit: 10,
      explanation: "Solomon, David's son, built the first temple in Jerusalem."
    },
    {
      id: "tc-i-013", type: "timed_challenge", prompt: "Who hid spies in Jericho?", verseRef: "Joshua 2:1",
      options: ["Rahab", "Deborah", "Ruth", "Esther"], correctAnswer: "Rahab", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 11,
      explanation: "Rahab the harlot hid the two Israelite spies."
    },
    {
      id: "tc-i-014", type: "timed_challenge", prompt: "Who replaced Judas?", verseRef: "Acts 1:26",
      options: ["Matthias", "Paul", "Barnabas", "Timothy"], correctAnswer: "Matthias", correctIndex: 0,
      category: "people", difficulty: "intermediate", xp: 20, timeLimit: 10,
      explanation: "Matthias was chosen by lot to replace Judas Iscariot."
    },
    {
      id: "tc-i-015", type: "timed_challenge", prompt: "Where is the 'love chapter'?", verseRef: "1 Corinthians 13",
      options: ["Romans", "1 Corinthians", "Ephesians", "1 John"], correctAnswer: "1 Corinthians", correctIndex: 1,
      category: "wisdom", difficulty: "intermediate", xp: 20, timeLimit: 12,
      explanation: "1 Corinthians 13 is famously known as the 'love chapter'."
    },

    // Advanced Timed Challenges (10)
    {
      id: "tc-a-001", type: "timed_challenge", prompt: "Year Isaiah saw the Lord?", verseRef: "Isaiah 6:1",
      options: ["Year Uzziah died", "First year", "Fifteenth year", "Twenty-fifth year"], correctAnswer: "Year Uzziah died", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 25, timeLimit: 15,
      explanation: "Isaiah's vision occurred in the year that King Uzziah died."
    },
    {
      id: "tc-a-002", type: "timed_challenge", prompt: "Philistine god Samson destroyed?", verseRef: "Judges 16:23",
      options: ["Baal", "Dagon", "Asherah", "Molech"], correctAnswer: "Dagon", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 25, timeLimit: 13,
      explanation: "Samson destroyed the temple of Dagon, the Philistine god."
    },
    {
      id: "tc-a-003", type: "timed_challenge", prompt: "King struck with leprosy in temple?", verseRef: "2 Chronicles 26:19",
      options: ["Ahaz", "Uzziah", "Hezekiah", "Manasseh"], correctAnswer: "Uzziah", correctIndex: 1,
      category: "people", difficulty: "advanced", xp: 25, timeLimit: 14,
      explanation: "King Uzziah was struck with leprosy for unlawfully offering incense."
    },
    {
      id: "tc-a-004", type: "timed_challenge", prompt: "How many faces on Ezekiel's cherub?", verseRef: "Ezekiel 1:6",
      options: ["Two", "Three", "Four", "Six"], correctAnswer: "Four", correctIndex: 2,
      category: "prophecy", difficulty: "advanced", xp: 25, timeLimit: 12,
      explanation: "Each cherub in Ezekiel's vision had four faces."
    },
    {
      id: "tc-a-005", type: "timed_challenge", prompt: "Haman's wife's name?", verseRef: "Esther 5:10",
      options: ["Zeresh", "Vashti", "Esther", "Abigail"], correctAnswer: "Zeresh", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 25, timeLimit: 15,
      explanation: "Zeresh was the wife of Haman the Agagite."
    },
    {
      id: "tc-a-006", type: "timed_challenge", prompt: "Years to build Solomon's temple?", verseRef: "1 Kings 6:38",
      options: ["Five", "Seven", "Ten", "Twenty"], correctAnswer: "Seven", correctIndex: 1,
      category: "history", difficulty: "advanced", xp: 25, timeLimit: 10,
      explanation: "It took seven years to build Solomon's temple."
    },
    {
      id: "tc-a-007", type: "timed_challenge", prompt: "Left-handed judge who killed Eglon?", verseRef: "Judges 3:15",
      options: ["Ehud", "Gideon", "Shamgar", "Othniel"], correctAnswer: "Ehud", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 25, timeLimit: 13,
      explanation: "Ehud, a left-handed Benjamite, delivered Israel from King Eglon of Moab."
    },
    {
      id: "tc-a-008", type: "timed_challenge", prompt: "Prophet with plumb line vision?", verseRef: "Amos 7:7-8",
      options: ["Amos", "Hosea", "Micah", "Obadiah"], correctAnswer: "Amos", correctIndex: 0,
      category: "prophecy", difficulty: "advanced", xp: 25, timeLimit: 14,
      explanation: "Amos saw a vision of the Lord standing by a wall with a plumb line."
    },
    {
      id: "tc-a-009", type: "timed_challenge", prompt: "Barnabas's original name?", verseRef: "Acts 4:36",
      options: ["Joseph", "Saul", "Simon", "John"], correctAnswer: "Joseph", correctIndex: 0,
      category: "people", difficulty: "advanced", xp: 25, timeLimit: 12,
      explanation: "Barnabas's original name was Joseph, a Levite from Cyprus."
    },
    {
      id: "tc-a-010", type: "timed_challenge", prompt: "Pool where Jesus healed paralytic?", verseRef: "John 5:2",
      options: ["Bethesda", "Siloam", "Gihon", "En-rogel"], correctAnswer: "Bethesda", correctIndex: 0,
      category: "miracles", difficulty: "advanced", xp: 25, timeLimit: 15,
      explanation: "Jesus healed the man who had been paralyzed for 38 years at the pool of Bethesda."
    }
  ];
}
