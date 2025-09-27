import { api, APIError, Header, Gateway, Query } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { authHandler } from "encore.dev/auth";
import { getAuthData } from "~encore/auth";
import { secret } from "encore.dev/config";
import { createClient } from "@supabase/supabase-js";
import { game } from "~encore/clients";

// Define secrets for Supabase. Set these in the Encore dashboard.
const supabaseServiceRoleKey = secret("SupabaseServiceRoleKey");
const supabaseUrl = secret("SupabaseUrl");

// Initialize Supabase service client
const supabase = createClient(supabaseUrl(), supabaseServiceRoleKey(), {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const db = new SQLDatabase("auth", {
  migrations: "./migrations",
});

// The User type for our application's user model in the database.
export interface User {
  id: string;
  username: string;
  email: string;
  xp: number;
  level: number;
  streak: number;
  isPremium: boolean;
  createdAt: Date;
  imageUrl?: string;
  lastPlayedAt?: Date | null;
  accountAgeHours: number;
}

// UserProfile is the shape of the user data returned by the getProfile API.
export interface UserProfile extends User {}

// AuthData is the data associated with an authenticated user.
// Encore automatically makes this available in endpoints that have `auth: true`.
export interface AuthData {
  userID: string;
  username: string;
  isPremium: boolean;
}

// Auth parameters interface using Header type
interface AuthParams {
  authorization?: Header<"Authorization">;
}

// The auth handler is responsible for authenticating requests.
// It's used by Encore's API gateway to protect endpoints.
export const handler = authHandler<AuthParams, AuthData>(async (params) => {
  const token = params.authorization?.replace("Bearer ", "");
  if (!token) {
    throw APIError.unauthenticated("missing token");
  }

  const { data: authData, error: authError } = await supabase.auth.getUser(token);

  if (authError || !authData?.user) {
    console.error('Supabase token verification failed:', {
      error: authError?.message,
      tokenLength: token.length,
    });
    throw APIError.unauthenticated("invalid token", authError ? new Error(authError.message) : undefined);
  }

  const supabaseUser = authData.user;

  // Get user data from database for the auth context
  const user = await db.queryRow<{ username: string; is_premium: boolean }>`
    SELECT username, is_premium FROM users WHERE id = ${supabaseUser.id}
  `;

  const metadata = (supabaseUser.user_metadata ?? {}) as Record<string, any>;
  const metadataUsername = typeof metadata.username === 'string'
    ? metadata.username
    : typeof metadata.full_name === 'string'
      ? metadata.full_name
      : typeof metadata.name === 'string'
        ? metadata.name
        : null;

  // If user doesn't exist in our DB yet, use fallback values
  const username: string = user?.username
    || metadataUsername
    || (supabaseUser.email?.split('@')[0] ?? 'Anonymous');
  const isPremium: boolean = user?.is_premium || false;

  return {
    userID: supabaseUser.id,
    username: username,
    isPremium: isPremium,
  };
});

// Configure the API gateway to use the auth handler.
export const gateway = new Gateway({ authHandler: handler });

// syncUser is called by the frontend after a user signs in with Supabase.
// It creates or updates the user in our local database.
export const syncUser = api<void, { user: User }>(
  { auth: true, expose: true, method: "POST", path: "/auth/sync" },
  async () => {
    const auth = getAuthData()!;
    
    try {
      const { data, error } = await supabase.auth.admin.getUserById(auth.userID);

      if (error || !data?.user) {
        console.error('Failed to fetch user from Supabase:', auth.userID, error);
        throw APIError.internal(
          "failed to sync user: could not fetch user from Supabase",
          error ? new Error(error.message) : undefined,
        );
      }

      const supabaseUser = data.user;
      const metadata = (supabaseUser.user_metadata ?? {}) as Record<string, any>;
      const username = (typeof metadata.username === 'string' && metadata.username.trim())
        ? metadata.username
        : (typeof metadata.full_name === 'string' && metadata.full_name.trim())
          ? metadata.full_name
          : (typeof metadata.name === 'string' && metadata.name.trim())
            ? metadata.name
            : supabaseUser.email?.split('@')[0] ?? 'Anonymous';

      const avatarUrl = typeof metadata.avatar_url === 'string'
        ? metadata.avatar_url
        : typeof metadata.avatarUrl === 'string'
          ? metadata.avatarUrl
          : typeof metadata.picture === 'string'
            ? metadata.picture
            : typeof metadata.image_url === 'string'
              ? metadata.image_url
              : undefined;

      const email = supabaseUser.email
        || (typeof metadata.email === 'string' ? metadata.email : null);

      if (!email) {
        throw APIError.internal("failed to sync user: Supabase user missing email");
      }

      console.log('Syncing user to database:', { id: supabaseUser.id, username, email });

      const user = await db.queryRow<User>`
        INSERT INTO users (id, username, email, image_url, created_at)
        VALUES (${supabaseUser.id}, ${username}, ${email}, ${avatarUrl}, ${supabaseUser.created_at ? new Date(supabaseUser.created_at) : new Date()})
        ON CONFLICT (id) DO UPDATE SET
          username = EXCLUDED.username,
          email = EXCLUDED.email,
          image_url = EXCLUDED.image_url
        RETURNING id, username, email, xp, level, streak, is_premium as "isPremium", created_at as "createdAt", image_url as "imageUrl", last_played_at as "lastPlayedAt", account_age_hours as "accountAgeHours"
      `;

      if (!user) {
        throw APIError.internal("failed to create or update user in database");
      }

      console.log('User synced successfully:', user);
      return { user };
    } catch (error: any) {
      console.error('Error in syncUser:', error);
      if (error.code) {
        throw error; // Re-throw APIError
      }
      throw APIError.internal("failed to sync user", new Error(error.message));
    }
  }
);

// Retrieves the user's profile information.
export const getProfile = api<void, UserProfile>(
  { expose: true, method: "GET", path: "/auth/profile", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Getting profile for user:', authData.userID);
    
    const profile = await db.queryRow<UserProfile>`
      SELECT id, username, email, xp, level, streak, is_premium as "isPremium", created_at as "createdAt", last_played_at as "lastPlayedAt", image_url as "imageUrl", account_age_hours as "accountAgeHours"
      FROM users WHERE id = ${authData.userID}
    `;

    if (!profile) {
      console.error('User profile not found:', authData.userID);
      throw APIError.notFound("User not found");
    }

    console.log('Profile retrieved successfully:', profile);
    return profile;
  }
);

export interface UpdateXPRequest {
  xpGained: number;
}

export interface LevelRequirement {
  level: number;
  xpRequired: number;
  timeRequirementHours: number;
  requiredAchievements: string[];
  requiredMilestones: string[];
}

export interface Milestone {
  id: string;
  name: string;
  description: string;
  type: string;
  targetValue: number;
  category?: string;
}

export interface UpdateXPResponse {
  newXP: number;
  newLevel: number;
  levelUp: boolean;
  levelUpBlocked: boolean;
  nextLevelRequirement?: LevelRequirement | null;
  missingRequirements?: {
    xp: number;
    timeHours: number;
    achievements: string[];
    milestones: string[];
  } | null;
}

// Updates user XP and handles level-up logic with soft gates.
export const updateXP = api<UpdateXPRequest, UpdateXPResponse>(
  { expose: true, method: "POST", path: "/auth/update-xp", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    console.log('Updating XP for user:', authData.userID, 'XP gained:', req.xpGained);
    
    const currentUser = await db.queryRow<{ xp: number, level: number, created_at: Date }>`
      SELECT xp, level, created_at FROM users WHERE id = ${authData.userID}
    `;

    if (!currentUser) {
      throw APIError.notFound("User not found");
    }

    const newXP = currentUser.xp + req.xpGained;
    
    // Update account age in hours
    const accountAgeHours = Math.floor((new Date().getTime() - currentUser.created_at.getTime()) / (1000 * 60 * 60));
    
    await db.exec`
      UPDATE users 
      SET xp = ${newXP}, account_age_hours = ${accountAgeHours}
      WHERE id = ${authData.userID}
    `;

    // Check if user can level up
    const { canLevelUp, newLevel, requirement, missingRequirements } = await checkLevelUpEligibility(authData.userID, newXP, currentUser.level, accountAgeHours);
    
    let levelUp = false;
    let levelUpBlocked = false;
    let actualNewLevel = currentUser.level;
    
    if (canLevelUp && newLevel > currentUser.level) {
      // User meets all requirements, allow level up
      await db.exec`
        UPDATE users 
        SET level = ${newLevel}
        WHERE id = ${authData.userID}
      `;
      levelUp = true;
      actualNewLevel = newLevel;
      console.log('Level up successful:', { from: currentUser.level, to: newLevel });
    } else if (newLevel > currentUser.level) {
      // User has enough XP but is blocked by soft gates
      levelUpBlocked = true;
      console.log('Level up blocked by requirements:', missingRequirements);
    }

    console.log('XP updated successfully:', { newXP, levelUp, levelUpBlocked });

    return {
      newXP,
      newLevel: actualNewLevel,
      levelUp,
      levelUpBlocked,
      nextLevelRequirement: requirement || null,
      missingRequirements: missingRequirements || null
    };
  }
);

export interface UpdateStreakResponse {
  newStreak: number;
}

// Helper functions for date comparison
function isSameDay(date1: Date, date2: Date): boolean {
    return date1.getFullYear() === date2.getFullYear() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getDate() === date2.getDate();
}

function isYesterday(lastDate: Date, today: Date): boolean {
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    return isSameDay(lastDate, yesterday);
}

// Updates user streak based on last play date.
export const updateStreakAndLastPlayed = api<void, UpdateStreakResponse>(
  { expose: true, method: "POST", path: "/auth/streak", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Updating streak for user:', authData.userID);
    
    const profile = await db.queryRow<{ streak: number, last_played_at: Date | null }>`
      SELECT streak, last_played_at FROM users WHERE id = ${authData.userID}
    `;
    if (!profile) {
      throw APIError.notFound("User not found");
    }

    const now = new Date();
    let newStreak = profile.streak;

    if (profile.last_played_at) {
      const lastPlayed = new Date(profile.last_played_at);
      if (!isSameDay(lastPlayed, now)) {
        if (isYesterday(lastPlayed, now)) {
          newStreak++;
        } else {
          newStreak = 1;
        }
        await db.exec`UPDATE users SET streak = ${newStreak}, last_played_at = NOW() WHERE id = ${authData.userID}`;
      }
    } else {
      // First time playing ever
      newStreak = 1;
      await db.exec`UPDATE users SET streak = ${newStreak}, last_played_at = NOW() WHERE id = ${authData.userID}`;
    }

    console.log('Streak updated successfully:', newStreak);

    return { newStreak };
  }
);

// Upgrades user to premium.
export const upgradeToPremium = api<void, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/upgrade-premium", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Upgrading user to premium:', authData.userID);
    
    await db.exec`
      UPDATE users 
      SET is_premium = true
      WHERE id = ${authData.userID}
    `;

    console.log('User upgraded to premium successfully');

    return { success: true };
  }
);

export interface PublicUser {
  id: string;
  username: string;
  imageUrl?: string;
}

export interface SearchUsersRequest {
  query?: Query<string>;
  limit?: Query<number>;
}

export interface SearchUsersResponse {
  users: PublicUser[];
}

// Search for users to start chats with
export const searchUsers = api<SearchUsersRequest, SearchUsersResponse>(
  { expose: true, method: "GET", path: "/auth/search-users", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    const limit = Math.min(req.limit || 20, 50); // Max 50 users
    const query = req.query?.trim();
    
    console.log('Searching friends for:', authData.userID, 'query:', query);
    
    try {
      // First get the friend IDs from the database
      const friendIds: string[] = [];
      const friendQuery = db.query<{friend_id: string, user_id: string}>`
        SELECT user_id, friend_id FROM friends 
        WHERE (user_id = ${authData.userID} OR friend_id = ${authData.userID})
        AND status = 'accepted'
      `;
      
      for await (const rel of friendQuery) {
        if (rel.user_id === authData.userID) {
          friendIds.push(rel.friend_id);
        } else {
          friendIds.push(rel.user_id);
        }
      }
      
      if (friendIds.length === 0) {
        console.log('No friends found');
        return { users: [] };
      }
      
      // Get friend details from local database
      const users: PublicUser[] = [];
      for (const friendId of friendIds) {
        try {
          const friend = await db.queryRow<{ username: string; image_url: string | null }>`
            SELECT username, image_url FROM users WHERE id = ${friendId}
          `;

          if (!friend) {
            continue;
          }

          const username = friend.username || 'Anonymous';

          // Apply search filter if provided
          if (query && !username.toLowerCase().includes(query.toLowerCase())) {
            continue;
          }

          users.push({
            id: friendId,
            username: username,
            imageUrl: friend.image_url || undefined
          });

          if (users.length >= limit) break;
        } catch (error) {
          console.warn('Could not fetch friend details from database:', friendId, error);
          // Continue with other friends
        }
      }
      
      // Sort by username
      users.sort((a, b) => a.username.localeCompare(b.username));
      
      console.log('Found friends:', users.length);
      
      return { users };
    } catch (error: any) {
      console.error('Error searching friends:', error);
      throw APIError.internal("Failed to search friends", new Error(error.message));
    }
  }
);

export interface FindUsersRequest {
  query?: Query<string>;
  limit?: Query<number>;
}

// Find users to send friend requests to
export const findUsers = api<FindUsersRequest, SearchUsersResponse>(
  { expose: true, method: "GET", path: "/auth/find-users", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    const limit = Math.min(req.limit || 20, 50); // Max 50 users
    const query = req.query?.trim();
    
    console.log('Finding users for:', authData.userID, 'query:', query);

    try {
      const likeQuery = query ? `%${query.toLowerCase()}%` : null;

      const candidates = query
        ? db.query<{ id: string; username: string; email: string; image_url: string | null }>`
            SELECT id, username, email, image_url
            FROM users
            WHERE id != ${authData.userID}
              AND (LOWER(username) LIKE ${likeQuery} OR LOWER(email) LIKE ${likeQuery})
            LIMIT ${limit}
          `
        : db.query<{ id: string; username: string; email: string; image_url: string | null }>`
            SELECT id, username, email, image_url
            FROM users
            WHERE id != ${authData.userID}
            ORDER BY username ASC
            LIMIT ${limit}
          `;

      // Get existing friend relationships to exclude them
      const existingRelationships = new Set<string>();
      const friendQuery = db.query<{friend_id: string, user_id: string}>`
        SELECT user_id, friend_id FROM friends 
        WHERE (user_id = ${authData.userID} OR friend_id = ${authData.userID})
      `;
      
      for await (const rel of friendQuery) {
        if (rel.user_id === authData.userID) {
          existingRelationships.add(rel.friend_id);
        } else {
          existingRelationships.add(rel.user_id);
        }
      }
      
      // Filter and format the results
      const users: PublicUser[] = [];
      for await (const candidate of candidates) {
        if (existingRelationships.has(candidate.id)) {
          continue;
        }

        users.push({
          id: candidate.id,
          username: candidate.username,
          imageUrl: candidate.image_url || undefined,
        });
      }

      console.log('Found potential friends from database:', users.length);

      return { users };
    } catch (error: any) {
      console.error('Error searching users:', error);
      throw APIError.internal("Failed to search users", new Error(error.message));
    }
  }
);

export interface Friend {
  id: string;
  username: string;
  imageUrl?: string;
  status: 'accepted' | 'pending' | 'declined';
  requestedAt: Date;
  respondedAt?: Date;
}

export interface SendFriendRequestRequest {
  friendId: string;
}

export interface RespondToFriendRequestRequest {
  requestId: number;
  accept: boolean;
}

export interface GetFriendsResponse {
  friends: Friend[];
  pendingRequests: Friend[];
  sentRequests: Friend[];
}

// Send a friend request
export const sendFriendRequest = api<SendFriendRequestRequest, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/friend-request", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    if (req.friendId === authData.userID) {
      throw APIError.invalidArgument("Cannot send friend request to yourself");
    }
    
    console.log('Sending friend request from:', authData.userID, 'to:', req.friendId);
    
    // Check if target user exists
    const targetUser = await db.queryRow`
      SELECT id FROM users WHERE id = ${req.friendId}
    `;
    if (!targetUser) {
      throw APIError.notFound("User not found");
    }
    
    // Check if request already exists
    const existingRequest = await db.queryRow`
      SELECT id, status FROM friends 
      WHERE (user_id = ${authData.userID} AND friend_id = ${req.friendId})
      OR (user_id = ${req.friendId} AND friend_id = ${authData.userID})
    `;
    
    if (existingRequest) {
      if (existingRequest.status === 'accepted') {
        throw APIError.alreadyExists("You are already friends");
      } else if (existingRequest.status === 'pending') {
        throw APIError.alreadyExists("Friend request already sent");
      }
    }
    
    await db.exec`
      INSERT INTO friends (user_id, friend_id, status, requested_at)
      VALUES (${authData.userID}, ${req.friendId}, 'pending', NOW())
    `;
    
    console.log('Friend request sent successfully');
    return { success: true };
  }
);

// Respond to a friend request
export const respondToFriendRequest = api<RespondToFriendRequestRequest, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/friend-request/respond", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    console.log('Responding to friend request:', req.requestId, 'accept:', req.accept);
    
    // Verify the request exists and is for this user
    const friendRequest = await db.queryRow`
      SELECT id, user_id, friend_id FROM friends 
      WHERE id = ${req.requestId} AND friend_id = ${authData.userID} AND status = 'pending'
    `;
    
    if (!friendRequest) {
      throw APIError.notFound("Friend request not found");
    }
    
    const status = req.accept ? 'accepted' : 'declined';
    
    await db.exec`
      UPDATE friends 
      SET status = ${status}, responded_at = NOW()
      WHERE id = ${req.requestId}
    `;
    
    console.log('Friend request response processed:', status);
    return { success: true };
  }
);

// Get friends and friend requests
export const getFriends = api<void, GetFriendsResponse>(
  { expose: true, method: "GET", path: "/auth/friends", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    console.log('Getting friends for user:', authData.userID);
    
    try {
      // Get accepted friends
      const acceptedFriendsQuery = db.query<{id: number, user_id: string, friend_id: string, requested_at: Date, responded_at: Date}>`
        SELECT id, user_id, friend_id, requested_at, responded_at
        FROM friends 
        WHERE (user_id = ${authData.userID} OR friend_id = ${authData.userID})
        AND status = 'accepted'
      `;
      
      // Get pending requests sent TO this user
      const pendingRequestsQuery = db.query<{id: number, user_id: string, requested_at: Date}>`
        SELECT id, user_id, requested_at
        FROM friends 
        WHERE friend_id = ${authData.userID} AND status = 'pending'
      `;
      
      // Get pending requests sent BY this user
      const sentRequestsQuery = db.query<{id: number, friend_id: string, requested_at: Date}>`
        SELECT id, friend_id, requested_at
        FROM friends 
        WHERE user_id = ${authData.userID} AND status = 'pending'
      `;
      
      const friends: Friend[] = [];
      const pendingRequests: Friend[] = [];
      const sentRequests: Friend[] = [];
      
      // Process accepted friends
      for await (const rel of acceptedFriendsQuery) {
        const friendId = rel.user_id === authData.userID ? rel.friend_id : rel.user_id;
        try {
          const friend = await db.queryRow<{ username: string; image_url: string | null }>`
            SELECT username, image_url FROM users WHERE id = ${friendId}
          `;
          if (!friend) {
            continue;
          }

          friends.push({
            id: friendId,
            username: friend.username,
            imageUrl: friend.image_url || undefined,
            status: 'accepted',
            requestedAt: rel.requested_at,
            respondedAt: rel.responded_at
          });
        } catch (error) {
          console.warn('Could not fetch friend details from database:', friendId);
        }
      }

      // Process pending requests (TO user)
      for await (const request of pendingRequestsQuery) {
        try {
          const requester = await db.queryRow<{ username: string; image_url: string | null }>`
            SELECT username, image_url FROM users WHERE id = ${request.user_id}
          `;
          if (!requester) {
            continue;
          }

          pendingRequests.push({
            id: request.id.toString(),
            username: requester.username,
            imageUrl: requester.image_url || undefined,
            status: 'pending',
            requestedAt: request.requested_at
          });
        } catch (error) {
          console.warn('Could not fetch user details from database:', request.user_id);
        }
      }

      // Process sent requests (BY user)
      for await (const request of sentRequestsQuery) {
        try {
          const recipient = await db.queryRow<{ username: string; image_url: string | null }>`
            SELECT username, image_url FROM users WHERE id = ${request.friend_id}
          `;
          if (!recipient) {
            continue;
          }

          sentRequests.push({
            id: request.id.toString(),
            username: recipient.username,
            imageUrl: recipient.image_url || undefined,
            status: 'pending',
            requestedAt: request.requested_at
          });
        } catch (error) {
          console.warn('Could not fetch user details from database:', request.friend_id);
        }
      }
      
      console.log('Found friends:', friends.length, 'pending:', pendingRequests.length, 'sent:', sentRequests.length);
      
      return { friends, pendingRequests, sentRequests };
    } catch (error: any) {
      console.error('Error getting friends:', error);
      throw APIError.internal("Failed to get friends", new Error(error.message));
    }
  }
);

// Helper function to check level up eligibility with soft gates
async function checkLevelUpEligibility(userId: string, currentXP: number, currentLevel: number, accountAgeHours: number) {
  const targetLevel = currentLevel + 1;
  
  // Get level requirement
  const requirement = await db.queryRow<{
    level: number;
    xp_required: number;
    time_requirement_hours: number;
    required_achievements: string[];
    required_milestones: string[];
  }>`
    SELECT level, xp_required, time_requirement_hours, required_achievements, required_milestones
    FROM level_requirements 
    WHERE level = ${targetLevel}
  `;

  if (!requirement) {
    return { canLevelUp: false, newLevel: currentLevel, requirement: null, missingRequirements: null };
  }

  const missingRequirements = {
    xp: Math.max(0, requirement.xp_required - currentXP),
    timeHours: Math.max(0, requirement.time_requirement_hours - accountAgeHours),
    achievements: [] as string[],
    milestones: [] as string[]
  };

  // Check XP requirement
  if (currentXP < requirement.xp_required) {
    return { 
      canLevelUp: false, 
      newLevel: currentLevel, 
      requirement: {
        level: requirement.level,
        xpRequired: requirement.xp_required,
        timeRequirementHours: requirement.time_requirement_hours,
        requiredAchievements: requirement.required_achievements,
        requiredMilestones: requirement.required_milestones
      }, 
      missingRequirements 
    };
  }

  // Check time requirement
  if (accountAgeHours < requirement.time_requirement_hours) {
    return { 
      canLevelUp: false, 
      newLevel: currentLevel, 
      requirement: {
        level: requirement.level,
        xpRequired: requirement.xp_required,
        timeRequirementHours: requirement.time_requirement_hours,
        requiredAchievements: requirement.required_achievements,
        requiredMilestones: requirement.required_milestones
      }, 
      missingRequirements 
    };
  }

  // Check achievement requirements
  if (requirement.required_achievements && requirement.required_achievements.length > 0) {
    const userBadges = await db.query<{badge_id: string}>`
      SELECT badge_id FROM user_badges WHERE user_id = ${userId}
    `;
    const userBadgeIds = new Set<string>();
    for await (const badge of userBadges) {
      userBadgeIds.add(badge.badge_id);
    }

    for (const requiredBadge of requirement.required_achievements) {
      if (!userBadgeIds.has(requiredBadge)) {
        missingRequirements.achievements.push(requiredBadge);
      }
    }

    if (missingRequirements.achievements.length > 0) {
      return { 
        canLevelUp: false, 
        newLevel: currentLevel, 
        requirement: {
          level: requirement.level,
          xpRequired: requirement.xp_required,
          timeRequirementHours: requirement.time_requirement_hours,
          requiredAchievements: requirement.required_achievements,
          requiredMilestones: requirement.required_milestones
        }, 
        missingRequirements 
      };
    }
  }

  // Check milestone requirements
  if (requirement.required_milestones && requirement.required_milestones.length > 0) {
    const userMilestones = await db.query<{milestone_id: string}>`
      SELECT milestone_id FROM user_milestones WHERE user_id = ${userId}
    `;
    const userMilestoneIds = new Set<string>();
    for await (const milestone of userMilestones) {
      userMilestoneIds.add(milestone.milestone_id);
    }

    for (const requiredMilestone of requirement.required_milestones) {
      if (!userMilestoneIds.has(requiredMilestone)) {
        missingRequirements.milestones.push(requiredMilestone);
      }
    }

    if (missingRequirements.milestones.length > 0) {
      return { 
        canLevelUp: false, 
        newLevel: currentLevel, 
        requirement: {
          level: requirement.level,
          xpRequired: requirement.xp_required,
          timeRequirementHours: requirement.time_requirement_hours,
          requiredAchievements: requirement.required_achievements,
          requiredMilestones: requirement.required_milestones
        }, 
        missingRequirements 
      };
    }
  }

  // All requirements met
  return { 
    canLevelUp: true, 
    newLevel: targetLevel, 
    requirement: {
      level: requirement.level,
      xpRequired: requirement.xp_required,
      timeRequirementHours: requirement.time_requirement_hours,
      requiredAchievements: requirement.required_achievements,
      requiredMilestones: requirement.required_milestones
    }, 
    missingRequirements 
  };
}

export interface GetLevelInfoResponse {
  currentLevel: number;
  currentXP: number;
  nextLevelRequirement?: LevelRequirement | null;
  canLevelUp: boolean;
  missingRequirements?: {
    xp: number;
    timeHours: number;
    achievements: string[];
    milestones: string[];
  } | null;
  accountAgeHours: number;
}

// Get detailed level information for the user
export const getLevelInfo = api<void, GetLevelInfoResponse>(
  { expose: true, method: "GET", path: "/auth/level-info", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    const user = await db.queryRow<{ xp: number, level: number, created_at: Date, account_age_hours: number }>`
      SELECT xp, level, created_at, account_age_hours FROM users WHERE id = ${authData.userID}
    `;

    if (!user) {
      throw APIError.notFound("User not found");
    }

    // Update account age
    const accountAgeHours = Math.floor((new Date().getTime() - user.created_at.getTime()) / (1000 * 60 * 60));
    
    if (accountAgeHours !== user.account_age_hours) {
      await db.exec`
        UPDATE users 
        SET account_age_hours = ${accountAgeHours}
        WHERE id = ${authData.userID}
      `;
    }

    const { canLevelUp, requirement, missingRequirements } = await checkLevelUpEligibility(authData.userID, user.xp, user.level, accountAgeHours);

    return {
      currentLevel: user.level,
      currentXP: user.xp,
      nextLevelRequirement: requirement || null,
      canLevelUp,
      missingRequirements: missingRequirements || null,
      accountAgeHours
    };
  }
);

export interface GetMilestonesResponse {
  allMilestones: Milestone[];
  completedMilestones: string[];
  progress: { [milestoneId: string]: number };
}

// Get milestones and user progress
export const getMilestones = api<void, GetMilestonesResponse>(
  { expose: true, method: "GET", path: "/auth/milestones", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    // Get all milestones
    const milestones = await db.query<{
      id: string;
      name: string;
      description: string;
      type: string;
      target_value: number;
      category: string | null;
    }>`
      SELECT id, name, description, type, target_value, category
      FROM milestones
      ORDER BY target_value ASC
    `;

    const allMilestones: Milestone[] = [];
    for await (const milestone of milestones) {
      allMilestones.push({
        id: milestone.id,
        name: milestone.name,
        description: milestone.description,
        type: milestone.type,
        targetValue: milestone.target_value,
        category: milestone.category || undefined
      });
    }

    // Get completed milestones
    const completedQuery = await db.query<{milestone_id: string}>`
      SELECT milestone_id FROM user_milestones WHERE user_id = ${authData.userID}
    `;
    const completedMilestones: string[] = [];
    for await (const completed of completedQuery) {
      completedMilestones.push(completed.milestone_id);
    }

    // Calculate progress for each milestone
    const progress: { [milestoneId: string]: number } = {};
    const gameStats = await game.getStatsForUser({ userId: authData.userID });
    const friendsData = await getFriends();

    for (const milestone of allMilestones) {
      let currentValue = 0;
      
      switch (milestone.type) {
        case 'games_played':
          currentValue = gameStats.totalGamesPlayed;
          break;
        case 'questions_answered':
          currentValue = gameStats.totalQuestionsAnswered;
          break;
        case 'streak_days':
          const profile = await getProfile();
          currentValue = profile.streak;
          break;
        case 'category_mastery':
          // Count unique categories with at least 1 question answered
          const categories = Object.keys(gameStats.questionsCompletedByCategory).filter(
            cat => (gameStats.questionsCompletedByCategory as any)[cat] > 0
          );
          currentValue = categories.length;
          break;
        case 'difficulty_mastery':
          // Check if user has 25+ correct at each difficulty
          const difficulties = ['beginner', 'intermediate', 'advanced'];
          currentValue = difficulties.filter(
            diff => (gameStats.correctAnswersByDifficulty as any)[diff] >= 25
          ).length;
          break;
        case 'friends_added':
          currentValue = friendsData.friends.length;
          break;
        case 'category_questions':
          if (milestone.category) {
            currentValue = (gameStats.questionsCompletedByCategory as any)[milestone.category] || 0;
          }
          break;
        case 'timed_challenges':
          currentValue = gameStats.timedChallengesCompleted || 0;
          break;
      }
      
      progress[milestone.id] = Math.min(currentValue, milestone.targetValue);
    }

    return {
      allMilestones,
      completedMilestones,
      progress
    };
  }
);

// Check and award new milestones
export const checkForNewMilestones = api<void, { newMilestones: Milestone[] }>(
  { expose: true, method: "POST", path: "/auth/check-milestones", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    const milestonesData = await getMilestones();
    const newMilestones: Milestone[] = [];

    for (const milestone of milestonesData.allMilestones) {
      if (milestonesData.completedMilestones.includes(milestone.id)) {
        continue; // Already completed
      }

      const currentProgress = milestonesData.progress[milestone.id];
      if (currentProgress >= milestone.targetValue) {
        // Milestone completed, award it
        await db.exec`
          INSERT INTO user_milestones (user_id, milestone_id, completed_at)
          VALUES (${authData.userID}, ${milestone.id}, NOW())
          ON CONFLICT (user_id, milestone_id) DO NOTHING
        `;
        newMilestones.push(milestone);
      }
    }

    return { newMilestones };
  }
);
