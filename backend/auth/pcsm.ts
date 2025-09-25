import { api, APIError } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { getAuthData } from "~encore/auth";

const db = SQLDatabase.named("auth");

// PCSM interfaces
export interface PCMSActivity {
  action: string;
  contentId: string;
}

export interface PCMSCompoundValue {
  value: number;
  updated_at: string;
}

export interface PCMSRecommendation {
  type: 'verse' | 'question' | 'topic';
  content: string;
  reference?: string;
  score: number;
  reason: string;
}

export interface PCMSFeature {
  feature: string;
  unlocked: boolean;
  unlocked_at?: string;
}

export interface PCMSAnalyticsEvent {
  event: string;
  data?: Record<string, any>;
}

export interface PCMSAnalyticsMetrics {
  metrics?: Record<string, number | string | boolean>;
}

// Request/Response interfaces
export interface TrackActivityRequest {
  action: string;
  contentId: string;
}

export interface UnlockFeatureRequest {
  feature: string;
}

export interface CheckFeatureRequest {
  feature: string;
}

export interface CheckFeatureResponse {
  unlocked: boolean;
}

export interface LogAnalyticsRequest {
  events: PCMSAnalyticsEvent;
  metrics?: PCMSAnalyticsMetrics;
}

// Tracks user activity and updates compound value
export const trackActivity = api<TrackActivityRequest, PCMSActivity>(
  { method: "POST", path: "/pcsm/track-activity", expose: true, auth: true },
  async (req) => {
    const authData = getAuthData();
    if (!authData) {
      throw APIError.unauthenticated("user not authenticated");
    }
    const userId = authData.userID;

    // Record the activity
    await db.exec`
      INSERT INTO user_activities (user_id, action, content_id)
      VALUES (${userId}, ${req.action}, ${req.contentId})
    `;

    // Update compound value (simple scoring system)
    const valueIncrease = getValueIncrease(req.action);
    await db.exec`
      INSERT INTO user_compound_values (user_id, value, updated_at)
      VALUES (${userId}, ${valueIncrease}, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET 
        value = user_compound_values.value + ${valueIncrease},
        updated_at = NOW()
    `;

    return {
      action: req.action,
      contentId: req.contentId
    };
  }
);

// Gets the current compound value for the user
export const getCompoundValue = api<void, PCMSCompoundValue>(
  { method: "GET", path: "/pcsm/compound-value", expose: true, auth: true },
  async () => {
    const authData = getAuthData();
    if (!authData) {
      throw APIError.unauthenticated("user not authenticated");
    }
    const userId = authData.userID;

    const result = await db.queryRow<{value: number, updated_at: string}>`
      SELECT value, updated_at::TEXT as updated_at 
      FROM user_compound_values 
      WHERE user_id = ${userId}
    `;

    return {
      value: result?.value || 0,
      updated_at: result?.updated_at || new Date().toISOString()
    };
  }
);

// Gets recommendations for the user
export const getRecommendations = api<void, { recommendations: PCMSRecommendation[] }>(
  { method: "GET", path: "/pcsm/recommendations", expose: true, auth: true },
  async () => {
    const authData = getAuthData();
    if (!authData) {
      throw APIError.unauthenticated("user not authenticated");
    }
    const userId = authData.userID;

    const recommendations = await db.queryAll<PCMSRecommendation>`
      SELECT type, content, reference, score, reason
      FROM user_recommendations 
      WHERE user_id = ${userId}
      ORDER BY score DESC
      LIMIT 10
    `;

    // If no recommendations exist, create some default ones
    if (recommendations.length === 0) {
      const defaultRecommendations = await createDefaultRecommendations(userId);
      return { recommendations: defaultRecommendations };
    }

    return { recommendations };
  }
);

// Unlocks a feature for the user
export const unlockFeature = api<UnlockFeatureRequest, PCMSFeature>(
  { method: "POST", path: "/pcsm/unlock-feature", expose: true, auth: true },
  async (req) => {
    const authData = getAuthData();
    if (!authData) {
      throw APIError.unauthenticated("user not authenticated");
    }
    const userId = authData.userID;

    // Check if user has enough compound value
    const compoundValueResult = await db.queryRow<{value: number}>`
      SELECT value FROM user_compound_values WHERE user_id = ${userId}
    `;
    
    const currentValue = compoundValueResult?.value || 0;
    const requiredValue = getRequiredValue(req.feature);
    
    if (currentValue < requiredValue) {
      throw APIError.failedPrecondition(`Insufficient points. Required: ${requiredValue}, Current: ${currentValue}`);
    }

    // Unlock the feature
    await db.exec`
      INSERT INTO user_features (user_id, feature, unlocked, unlocked_at)
      VALUES (${userId}, ${req.feature}, true, NOW())
      ON CONFLICT (user_id, feature)
      DO UPDATE SET unlocked = true, unlocked_at = NOW()
    `;

    const result = await db.queryRow<{unlocked_at: string}>`
      SELECT unlocked_at::TEXT as unlocked_at 
      FROM user_features 
      WHERE user_id = ${userId} AND feature = ${req.feature}
    `;

    return {
      feature: req.feature,
      unlocked: true,
      unlocked_at: result?.unlocked_at
    };
  }
);

// Checks if a feature is unlocked for the user
export const checkFeature = api<CheckFeatureRequest, CheckFeatureResponse>(
  { method: "POST", path: "/pcsm/check-feature", expose: true, auth: true },
  async (req) => {
    const authData = getAuthData();
    if (!authData) {
      throw APIError.unauthenticated("user not authenticated");
    }
    const userId = authData.userID;

    const result = await db.queryRow<{unlocked: boolean}>`
      SELECT unlocked 
      FROM user_features 
      WHERE user_id = ${userId} AND feature = ${req.feature}
    `;

    return {
      unlocked: result?.unlocked || false
    };
  }
);

// Logs analytics events
export const logAnalytics = api<LogAnalyticsRequest, void>(
  { method: "POST", path: "/pcsm/log-analytics", expose: true, auth: true },
  async (req) => {
    const authData = getAuthData();
    if (!authData) {
      throw APIError.unauthenticated("user not authenticated");
    }
    const userId = authData.userID;

    await db.exec`
      INSERT INTO analytics_events (user_id, event, metrics)
      VALUES (${userId}, ${JSON.stringify(req.events)}, ${JSON.stringify(req.metrics)})
    `;
  }
);

// Helper functions
function getValueIncrease(action: string): number {
  const values: Record<string, number> = {
    'question_answered': 10,
    'correct_answer': 25,
    'streak_milestone': 50,
    'game_completed': 100,
    'daily_login': 5,
    'share_result': 15,
    'view_explanation': 5
  };
  return values[action] || 1;
}

function getRequiredValue(feature: string): number {
  const requirements: Record<string, number> = {
    'premium_themes': 50,
    'advanced_questions': 100,
    'unlimited_hints': 300,
    'custom_study_plans': 250,
    'detailed_analytics': 500,
    'expert_commentary': 750,
    'personalized_devotions': 1000,
    'offline_mode': 1500
  };
  return requirements[feature] || 100;
}

async function createDefaultRecommendations(userId: string): Promise<PCMSRecommendation[]> {
  const defaultRecs: Omit<PCMSRecommendation, 'id'>[] = [
    {
      type: 'verse',
      content: 'For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, to give you hope and a future.',
      reference: 'Jeremiah 29:11',
      score: 95,
      reason: 'A encouraging verse about God\'s plans'
    },
    {
      type: 'question',
      content: 'What are the fruits of the Spirit mentioned in Galatians?',
      score: 85,
      reason: 'Learn about Christian character traits'
    },
    {
      type: 'topic',
      content: 'The Parables of Jesus',
      score: 90,
      reason: 'Deepen your understanding of Jesus\' teachings'
    }
  ];

  // Insert default recommendations
  for (const rec of defaultRecs) {
    await db.exec`
      INSERT INTO user_recommendations (user_id, type, content, reference, score, reason)
      VALUES (${userId}, ${rec.type}, ${rec.content}, ${rec.reference || null}, ${rec.score}, ${rec.reason})
    `;
  }

  return defaultRecs;
}