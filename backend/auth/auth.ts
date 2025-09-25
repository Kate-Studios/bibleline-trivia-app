import { api, APIError, Header, Gateway, Query } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { authHandler } from "encore.dev/auth";
import { getAuthData } from "~encore/auth";
import { secret } from "encore.dev/config";
import { createClerkClient, verifyToken } from "@clerk/backend";

// Define secrets for Clerk. You need to set this in the Encore dashboard.
const clerkSecretKey = secret("ClerkSecretKey");

// Initialize Clerk client
const clerkClient = createClerkClient({ secretKey: clerkSecretKey() });

const db = new SQLDatabase("auth", {
  migrations: "./migrations",
});

// The User type for our application's user model in the database.
export interface User {
  id: string;
  username: string;
  email: string;
  xp: number;
  streak: number;
  isPremium: boolean;
  createdAt: Date;
  imageUrl?: string;
  lastPlayedAt?: Date | null;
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

  let claims;
  try {
    // Verify the token with Clerk
    console.log('Verifying Clerk token, length:', token.length);
    claims = await verifyToken(token, { 
      secretKey: clerkSecretKey(),
      // Don't restrict authorized parties in development mode
      // This allows tokens from any origin during development
      // In production, you should restrict this to your actual domains
    });
    console.log('Token verification successful, claims:', { sub: claims.sub, aud: claims.aud });
  } catch (err: any) {
    console.error('Clerk token verification failed:', {
      error: err.message,
      tokenLength: token.length,
      tokenStart: token.substring(0, 20) + '...',
      errorDetails: err
    });
    throw APIError.unauthenticated("invalid token", new Error(err.message));
  }

  if (!claims.sub) {
    throw APIError.unauthenticated("invalid token: missing sub");
  }

  // Get user data from database for the auth context
  const user = await db.queryRow<{ username: string; is_premium: boolean }>`
    SELECT username, is_premium FROM users WHERE id = ${claims.sub}
  `;

  // If user doesn't exist in our DB yet, use fallback values
  const username: string = user?.username || (typeof claims.username === 'string' ? claims.username : null) || (claims.email as string)?.split('@')[0] || 'Anonymous';
  const isPremium: boolean = user?.is_premium || false;

  return {
    userID: claims.sub,
    username: username,
    isPremium: isPremium,
  };
});

// Configure the API gateway to use the auth handler.
export const gateway = new Gateway({ authHandler: handler });

// syncUser is called by the frontend after a user signs in with Clerk.
// It creates or updates the user in our local database.
export const syncUser = api<void, { user: User }>(
  { auth: true, expose: true, method: "POST", path: "/auth/sync" },
  async () => {
    const auth = getAuthData()!;
    
    try {
      const clerkUser = await clerkClient.users.getUser(auth.userID);

      if (!clerkUser || !clerkUser.primaryEmailAddress) {
        console.error('Failed to fetch user from Clerk:', auth.userID);
        throw APIError.internal("failed to sync user: could not fetch user from Clerk");
      }

      // Use COALESCE to handle potentially null username from Clerk
      const username = clerkUser.username || clerkUser.firstName || clerkUser.primaryEmailAddress.emailAddress.split('@')[0];

      console.log('Syncing user to database:', { id: clerkUser.id, username, email: clerkUser.primaryEmailAddress.emailAddress });

      const user = await db.queryRow<User>`
        INSERT INTO users (id, username, email, image_url, created_at)
        VALUES (${clerkUser.id}, ${username}, ${clerkUser.primaryEmailAddress.emailAddress}, ${clerkUser.imageUrl}, ${new Date(clerkUser.createdAt)})
        ON CONFLICT (id) DO UPDATE SET
          username = EXCLUDED.username,
          email = EXCLUDED.email,
          image_url = EXCLUDED.image_url
        RETURNING id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt", image_url as "imageUrl", last_played_at as "lastPlayedAt"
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
      SELECT id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt", last_played_at as "lastPlayedAt", image_url as "imageUrl"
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

export interface UpdateXPResponse {
  newXP: number;
  levelUp: boolean;
}

// Updates user XP and handles level-up logic.
export const updateXP = api<UpdateXPRequest, UpdateXPResponse>(
  { expose: true, method: "POST", path: "/auth/update-xp", auth: true },
  async (req) => {
    const authData = getAuthData()!;
    
    console.log('Updating XP for user:', authData.userID, 'XP gained:', req.xpGained);
    
    const currentUser = await db.queryRow<{ xp: number }>`
      SELECT xp FROM users WHERE id = ${authData.userID}
    `;

    if (!currentUser) {
      throw APIError.notFound("User not found");
    }

    const newXP = currentUser.xp + req.xpGained;
    const currentLevel = Math.floor(currentUser.xp / 100);
    const newLevel = Math.floor(newXP / 100);
    const levelUp = newLevel > currentLevel;

    await db.exec`
      UPDATE users 
      SET xp = ${newXP}
      WHERE id = ${authData.userID}
    `;

    console.log('XP updated successfully:', { newXP, levelUp });

    return {
      newXP,
      levelUp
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
    
    console.log('Searching users for:', authData.userID, 'query:', query);
    
    let users: PublicUser[] = [];
    
    if (query && query.length > 0) {
      // Search by username
      const userQuery = db.query<PublicUser>`
        SELECT id, username, image_url as "imageUrl"
        FROM users 
        WHERE id != ${authData.userID}
        AND username ILIKE ${'%' + query + '%'}
        ORDER BY username
        LIMIT ${limit}
      `;
      for await (const user of userQuery) {
        users.push(user);
      }
    } else {
      // Get recent active users
      const userQuery = db.query<PublicUser>`
        SELECT id, username, image_url as "imageUrl"
        FROM users 
        WHERE id != ${authData.userID}
        ORDER BY last_played_at DESC NULLS LAST, created_at DESC
        LIMIT ${limit}
      `;
      for await (const user of userQuery) {
        users.push(user);
      }
    }
    
    console.log('Found users:', users.length);
    
    return { users };
  }
);
