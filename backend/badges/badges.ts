import { api } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { getAuthData } from "~encore/auth";
import { auth, game } from "~encore/clients";

const db = new SQLDatabase("badges", {
  migrations: "./migrations",
});

export type BadgeRarity = "common" | "uncommon" | "rare" | "epic";

export interface Badge {
  id: string;
  name: string;
  description: string;
  rarity: BadgeRarity;
  unlockCondition: string;
  isPremiumExclusive: boolean;
}

export interface UserBadge {
  badgeId: string;
  userId: string;
  unlockedAt: Date;
  badge: Badge;
}

export interface GetBadgesRequest {
  rarity?: BadgeRarity;
  premiumOnly?: boolean;
}

export interface GetBadgesResponse {
  allBadges: Badge[];
  userBadges: UserBadge[];
}

// Retrieves all badges and user's unlocked badges.
export const getBadges = api<GetBadgesRequest, GetBadgesResponse>(
  { expose: true, method: "GET", path: "/badges", auth: false },
  async (req) => {
    // For now, return all badges but empty user badges when not authenticated
    // TODO: Implement proper Supabase authentication integration;

    console.log('Getting badges, Request:', req);

    try {
      // Auto-seed badges if none exist
      const count = await db.queryRow<{ count: string }>`SELECT COUNT(*) as count FROM badges`;
      if (!count || parseInt(count.count) === 0) {
        console.log('No badges found, seeding...');
        await seedBadgesInternal();
      }
      
      let badgesQuery = `SELECT id, name, description, rarity, is_premium_exclusive as "isPremiumExclusive", unlock_condition as "unlockCondition" FROM badges WHERE 1=1`;
      const params: any[] = [];
      let paramIndex = 1;

      if (req.rarity) {
        badgesQuery += ` AND rarity = $${paramIndex}`;
        params.push(req.rarity);
        paramIndex++;
      }

      if (req.premiumOnly) {
        badgesQuery += ` AND is_premium_exclusive = $${paramIndex}`;
        params.push(req.premiumOnly);
      }

      badgesQuery += ` ORDER BY 
        CASE rarity
          WHEN 'common' THEN 1
          WHEN 'uncommon' THEN 2
          WHEN 'rare' THEN 3
          WHEN 'epic' THEN 4
        END, 
        name`;

      const allBadges = await db.rawQueryAll<Badge>(badgesQuery, ...params);

      const authData = getAuthData();
      let userBadges: UserBadge[] = [];

      if (authData?.userID) {
        interface UserBadgeRow {
          badge_id: string;
          user_id: string;
          unlocked_at: Date | string;
          name: string;
          description: string;
          rarity: BadgeRarity;
          unlock_condition: string;
          is_premium_exclusive: boolean;
        }

        const userBadgeRows = await db.rawQueryAll<UserBadgeRow>(
          `
            SELECT
              ub.badge_id,
              ub.user_id,
              ub.unlocked_at,
              b.name,
              b.description,
              b.rarity,
              b.unlock_condition,
              b.is_premium_exclusive
            FROM user_badges ub
            JOIN badges b ON b.id = ub.badge_id
            WHERE ub.user_id = $1
            ORDER BY ub.unlocked_at DESC
          `,
          authData.userID,
        );

        userBadges = userBadgeRows.map((row) => ({
          badgeId: row.badge_id,
          userId: row.user_id,
          unlockedAt: new Date(row.unlocked_at),
          badge: {
            id: row.badge_id,
            name: row.name,
            description: row.description,
            rarity: row.rarity,
            unlockCondition: row.unlock_condition,
            isPremiumExclusive: row.is_premium_exclusive,
          },
        }));
      }

      console.log('Badges retrieved:', { totalBadges: allBadges.length, userBadges: userBadges.length });

      return {
        allBadges,
        userBadges
      };
    } catch (error: any) {
      console.error('Error getting badges:', error);
      throw error;
    }
  }
);

// Seeds the database with initial badges.
export const seedBadges = api<void, { message: string }>(
  { expose: true, method: "POST", path: "/badges/seed" },
  async () => {
    console.log('Manual badge seeding requested');
    return await seedBadgesInternal();
  }
);

async function seedBadgesInternal(): Promise<{ message: string }> {
  try {
    // Check if badges already exist
    const existingCount = await db.queryRow<{ count: string }>`
      SELECT COUNT(*) as count FROM badges
    `;

    if (existingCount?.count && parseInt(existingCount.count) > 0) {
      console.log('Badges already seeded, count:', existingCount.count);
      return { message: "Badges already seeded" };
    }

    const badges = getSampleBadges();
    
    for (const badge of badges) {
      await db.exec`
        INSERT INTO badges (id, name, description, rarity, unlock_condition, is_premium_exclusive)
        VALUES (${badge.id}, ${badge.name}, ${badge.description}, ${badge.rarity}, ${badge.unlockCondition}, ${badge.isPremiumExclusive})
      `;
    }

    console.log('Badges seeded successfully, count:', badges.length);
    return { message: `Seeded ${badges.length} badges` };
  } catch (error: any) {
    console.error('Error seeding badges:', error);
    throw error;
  }
}

export interface CheckForNewBadgesResponse {
  unlockedBadges: Badge[];
}

// Checks for and awards new badges to a user.
export const checkForNewBadges = api<void, CheckForNewBadgesResponse>(
  { expose: true, method: "POST", path: "/badges/check", auth: true },
  async () => {
    const currentUser = getAuthData()!;

    console.log('Checking for new badges for user:', currentUser.userID);

    try {
      const userProfile = await auth.getProfile();
      const gameStats = await game.getStatsForUser({ userId: currentUser.userID });

      console.log('User profile and game stats loaded for badge check');

      const allBadges = getSampleBadges();
      const userBadgesRows = await db.query`SELECT badge_id FROM user_badges WHERE user_id = ${currentUser.userID}`;
      const unlockedBadgeIds = new Set<string>();
      for await (const row of userBadgesRows) {
          unlockedBadgeIds.add(row.badge_id);
      }

      const newlyUnlocked: Badge[] = [];

      for (const badge of allBadges) {
        if (unlockedBadgeIds.has(badge.id)) {
          continue;
        }

        if (badge.isPremiumExclusive && !userProfile.isPremium) {
          continue;
        }

        let conditionMet = false;
        switch (badge.id) {
          // Common badges
          case "badge-welcome-aboard":
            conditionMet = true; // Always unlocked when account is created
            break;
          case "badge-first-steps":
            conditionMet = gameStats.totalQuestionsAnswered >= 1;
            break;
          case "badge-verse-voyager":
            conditionMet = gameStats.totalGamesPlayed >= 1;
            break;
          case "badge-hidden-gem":
            // This would need special tracking for specific books
            conditionMet = gameStats.totalQuestionsAnswered >= 5;
            break;
          case "badge-getting-started":
            conditionMet = gameStats.totalCorrectAnswers >= 10;
            break;
          case "badge-scripture-seeker":
            conditionMet = gameStats.totalQuestionsAnswered >= 25;
            break;
          case "badge-daily-devotion":
            conditionMet = userProfile.streak >= 3;
            break;
          case "badge-quick-learner":
            conditionMet = gameStats.correctAnswersByDifficulty.beginner >= 5;
            break;
          case "badge-multiple-choice-master":
            conditionMet = gameStats.questionsCompletedByType.multiple_choice >= 20;
            break;
          case "badge-true-false-ace":
            conditionMet = gameStats.questionsCompletedByType.true_false >= 15;
            break;
          case "badge-fill-blank-scholar":
            conditionMet = gameStats.questionsCompletedByType.fill_blank >= 10;
            break;
          
          // Uncommon badges
          case "badge-scripture-scholar":
            conditionMet = gameStats.totalCorrectAnswers >= 50;
            break;
          case "badge-consistent-student":
            conditionMet = userProfile.streak >= 7;
            break;
          case "badge-salvation-student":
            conditionMet = gameStats.questionsCompletedByCategory.salvation >= 15;
            break;
          case "badge-people-of-faith":
            conditionMet = gameStats.questionsCompletedByCategory.people >= 25;
            break;
          case "badge-history-hunter":
            conditionMet = gameStats.questionsCompletedByCategory.history >= 25;
            break;
          case "badge-miracle-worker":
            conditionMet = gameStats.questionsCompletedByCategory.miracles >= 20;
            break;
          case "badge-speed-reader":
            conditionMet = gameStats.timedChallengesCompleted >= 10;
            break;
          case "badge-intermediate-scholar":
            conditionMet = gameStats.correctAnswersByDifficulty.intermediate >= 15;
            break;

          // Rare badges
          case "badge-bible-master":
            conditionMet = gameStats.totalCorrectAnswers >= 100;
            break;
          case "badge-devoted-disciple":
            conditionMet = userProfile.streak >= 14;
            break;
          case "badge-wisdom-seeker":
            conditionMet = gameStats.questionsCompletedByCategory.wisdom >= 30;
            break;
          case "badge-prophecy-reader":
            conditionMet = gameStats.questionsCompletedByCategory.prophecy >= 20;
            break;
          case "badge-advanced-scholar":
            conditionMet = gameStats.correctAnswersByDifficulty.advanced >= 20;
            break;

          // Epic (Non-Premium)
          case "badge-scripture-champion":
            conditionMet = gameStats.totalCorrectAnswers >= 500;
            break;
          case "badge-faithful-servant":
            conditionMet = userProfile.streak >= 30;
            break;

          // Epic Premium (Gold) Badges
          case "badge-golden-pioneer":
            conditionMet = userProfile.isPremium;
            break;
          case "badge-golden-champion":
            conditionMet = userProfile.isPremium && gameStats.totalCorrectAnswers >= 500;
            break;
          case "badge-golden-servant":
            conditionMet = userProfile.isPremium && userProfile.streak >= 30;
            break;
          case "badge-crown-of-glory":
            conditionMet = userProfile.isPremium && gameStats.totalCorrectAnswers >= 1000;
            break;
        }

        if (conditionMet) {
          console.log('Badge condition met for:', badge.id);
          await db.exec`
            INSERT INTO user_badges (user_id, badge_id, unlocked_at)
            VALUES (${currentUser.userID}, ${badge.id}, NOW())
            ON CONFLICT (user_id, badge_id) DO NOTHING
          `;
          newlyUnlocked.push(badge);
        }
      }

      console.log('Badge check completed, newly unlocked:', newlyUnlocked.length);

      return { unlockedBadges: newlyUnlocked };
    } catch (error: any) {
      console.error('Error checking for new badges:', error);
      throw error;
    }
  }
);


function getSampleBadges(): Badge[] {
  return [
    // Common Badges (11)
    {
      id: "badge-welcome-aboard",
      name: "Welcome Aboard",
      description: "You've officially joined the BibleLine community.",
      rarity: "common",
      unlockCondition: "Create an account",
      isPremiumExclusive: false
    },
    {
      id: "badge-first-steps",
      name: "First Steps",
      description: "Complete your first trivia question",
      rarity: "common",
      unlockCondition: "Answer 1 question",
      isPremiumExclusive: false
    },
    {
     id: "badge-verse-voyager",
     name: "Verse Voyager",
     description: "Complete your first quiz in any game mode",
     rarity: "common",
     unlockCondition: "Complete one full quiz",
     isPremiumExclusive: false
    },
    {
     id: "badge-hidden-gem",
     name: "Hidden Gem",
     description: "Find and answer a lesser-known Bible verse correctly",
     rarity: "common",
     unlockCondition: "Answer a question from Obadiah, Philemon, or Jude",
     isPremiumExclusive: false
    },
    {
      id: "badge-getting-started",
      name: "Getting Started",
      description: "Answer 10 questions correctly",
      rarity: "common",
      unlockCondition: "Answer 10 questions correctly",
      isPremiumExclusive: false
    },
    {
      id: "badge-scripture-seeker",
      name: "Scripture Seeker",
      description: "Complete 25 questions",
      rarity: "common",
      unlockCondition: "Complete 25 questions",
      isPremiumExclusive: false
    },
    {
      id: "badge-daily-devotion",
      name: "Daily Devotion",
      description: "Play for 3 consecutive days",
      rarity: "common",
      unlockCondition: "3-day streak",
      isPremiumExclusive: false
    },
    {
      id: "badge-quick-learner",
      name: "Quick Learner",
      description: "Answer 5 beginner questions correctly",
      rarity: "common",
      unlockCondition: "5 correct beginner answers",
      isPremiumExclusive: false
    },
    {
      id: "badge-multiple-choice-master",
      name: "Multiple Choice Master",
      description: "Answer 20 multiple choice questions",
      rarity: "common",
      unlockCondition: "Complete 20 multiple choice",
      isPremiumExclusive: false
    },
    {
      id: "badge-true-false-ace",
      name: "True or False Ace",
      description: "Answer 15 true/false questions correctly",
      rarity: "common",
      unlockCondition: "15 correct true/false",
      isPremiumExclusive: false
    },
    {
      id: "badge-fill-blank-scholar",
      name: "Fill in the Blank Scholar",
      description: "Complete 10 fill-in-the-blank questions",
      rarity: "common",
      unlockCondition: "Complete 10 fill-in-blank",
      isPremiumExclusive: false
    },
    // Uncommon Badges (8)
    {
      id: "badge-scripture-scholar",
      name: "Scripture Scholar",
      description: "Answer 50 questions correctly",
      rarity: "uncommon",
      unlockCondition: "Answer 50 questions correctly",
      isPremiumExclusive: false
    },
    {
      id: "badge-consistent-student",
      name: "Consistent Student",
      description: "Maintain a 7-day streak",
      rarity: "uncommon",
      unlockCondition: "7-day streak",
      isPremiumExclusive: false
    },
    {
     id: "badge-salvation-student",
     name: "Saved by Grace",
     description: "Answer 15 questions about salvation",
     rarity: "uncommon",
     unlockCondition: "15 salvation category questions",
     isPremiumExclusive: false
    },
    {
      id: "badge-people-of-faith",
      name: "People of Faith",
      description: "Answer 25 questions about biblical people",
      rarity: "uncommon",
      unlockCondition: "25 people category questions",
      isPremiumExclusive: false
    },
    {
     id: "badge-history-hunter",
     name: "Chronicles Explorer",
     description: "Answer 25 questions about biblical history",
     rarity: "uncommon",
     unlockCondition: "25 history category questions",
     isPremiumExclusive: false
    },
    {
      id: "badge-miracle-worker",
      name: "Miracle Worker",
      description: "Answer 20 questions about miracles",
      rarity: "uncommon",
      unlockCondition: "20 miracles category questions",
      isPremiumExclusive: false
    },
    {
      id: "badge-speed-reader",
      name: "Speed Reader",
      description: "Complete 10 timed challenges",
      rarity: "uncommon",
      unlockCondition: "Complete 10 timed challenges",
      isPremiumExclusive: false
    },
    {
      id: "badge-intermediate-scholar",
      name: "Intermediate Scholar",
      description: "Answer 15 intermediate questions correctly",
      rarity: "uncommon",
      unlockCondition: "15 correct intermediate answers",
      isPremiumExclusive: false
    },
    // Rare Badges (5)
    {
      id: "badge-bible-master",
      name: "Bible Master",
      description: "Answer 100 questions correctly",
      rarity: "rare",
      unlockCondition: "Answer 100 questions correctly",
      isPremiumExclusive: false
    },
    {
      id: "badge-devoted-disciple",
      name: "Devoted Disciple",
      description: "Maintain a 14-day streak",
      rarity: "rare",
      unlockCondition: "14-day streak",
      isPremiumExclusive: false
    },
    {
      id: "badge-wisdom-seeker",
      name: "Wisdom Seeker",
      description: "Answer 30 wisdom category questions",
      rarity: "rare",
      unlockCondition: "30 wisdom category questions",
      isPremiumExclusive: false
    },
    {
      id: "badge-prophecy-reader",
      name: "Prophetic Thinker",
      description: "Answer 20 prophecy-related questions",
      rarity: "rare",
      unlockCondition: "20 prophecy category questions",
      isPremiumExclusive: false
    },
    {
      id: "badge-advanced-scholar",
      name: "Advanced Scholar",
      description: "Answer 20 advanced questions correctly",
      rarity: "rare",
      unlockCondition: "20 correct advanced answers",
      isPremiumExclusive: false
    },
    // Epic Badges
    {
      id: "badge-scripture-champion",
      name: "Scripture Champion",
      description: "Answer 500 questions correctly",
      rarity: "epic",
      unlockCondition: "Answer 500 questions correctly",
      isPremiumExclusive: false
    },
    {
      id: "badge-faithful-servant",
      name: "Faithful Servant",
      description: "Maintain a 30-day streak",
      rarity: "epic",
      unlockCondition: "30-day streak",
      isPremiumExclusive: false
    },
    {
      id: "badge-golden-pioneer",
      name: "Golden Pioneer",
      description: "Join the premium community of faithful believers.",
      rarity: "epic",
      unlockCondition: "Upgrade to premium",
      isPremiumExclusive: true
    },
    {
      id: "badge-golden-champion",
      name: "Golden Champion",
      description: "Answer 500 questions correctly as a premium member.",
      rarity: "epic",
      unlockCondition: "Premium + 500 correct answers",
      isPremiumExclusive: true
    },
    {
      id: "badge-golden-servant",
      name: "Golden Servant",
      description: "Maintain a 30-day streak as a premium member.",
      rarity: "epic",
      unlockCondition: "Premium + 30-day streak",
      isPremiumExclusive: true
    },
    {
      id: "badge-crown-of-glory",
      name: "Golden Crown of Glory",
      description: "The ultimate golden achievement: 1000 correct answers as a premium member.",
      rarity: "epic",
      unlockCondition: "Premium + 1000 correct answers",
      isPremiumExclusive: true
    }
  ];
}
