import { api, APIError, Header } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { authHandler, AuthData as EncoreAuthData, getAuthData } from "encore.dev/auth";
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
export interface AuthData extends EncoreAuthData {
  userID: string;
  username: string;
  isPremium: boolean;
}

// The auth handler is responsible for authenticating requests.
// It's used by Encore's API gateway to protect endpoints.
export const handler = authHandler<{ authorization: Header<"Authorization"> }, AuthData>(async ({ authorization }) => {
  const token = authorization?.replace("Bearer ", "");
  if (!token) {
    throw APIError.unauthenticated("missing token");
  }

  let claims;
  try {
    // Verify the token with Clerk
    claims = await verifyToken(token, { secretKey: clerkSecretKey() });
  } catch (err: any) {
    throw APIError.unauthenticated("invalid token", { message: err.message });
  }

  if (!claims.sub) {
    throw APIError.unauthenticated("invalid token: missing sub");
  }

  // Fetch user from DB to get isPremium status.
  // This is a trade-off: one DB query per authenticated request for convenience.
  const user = await db.queryRow<{ is_premium: boolean }>`
    SELECT is_premium FROM users WHERE id = ${claims.sub}
  `;

  // If user is not in our DB yet, they are not premium.
  // The syncUser endpoint will create them.
  const isPremium = user ? user.is_premium : false;
  
  // Clerk's `username` can be null, so we provide a fallback.
  const username = claims.username || (claims.email as string)?.split('@')[0] || 'Anonymous';

  return {
    userID: claims.sub,
    username: username,
    isPremium: isPremium,
  };
});

// syncUser is called by the frontend after a user signs in with Clerk.
// It creates or updates the user in our local database.
export const syncUser = api<void, { user: User }>(
  { auth: true, expose: true, method: "POST", path: "/auth/sync" },
  async () => {
    const auth = getAuthData()!;
    const clerkUser = await clerkClient.users.getUser(auth.userID);

    if (!clerkUser || !clerkUser.primaryEmailAddress) {
      throw APIError.internal("failed to sync user: could not fetch user from Clerk");
    }

    // Use COALESCE to handle potentially null username from Clerk
    const username = clerkUser.username || clerkUser.firstName || clerkUser.primaryEmailAddress.emailAddress.split('@')[0];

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

    return { user };
  }
);

// Retrieves the user's profile information.
export const getProfile = api<void, UserProfile>(
  { expose: true, method: "GET", path: "/auth/profile", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    const profile = await db.queryRow<UserProfile>`
      SELECT id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt", last_played_at as "lastPlayedAt", image_url as "imageUrl"
      FROM users WHERE id = ${authData.userID}
    `;

    if (!profile) {
      throw APIError.notFound("User not found");
    }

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

    return { newStreak };
  }
);

// Upgrades user to premium.
export const upgradeToPremium = api<void, { success: boolean }>(
  { expose: true, method: "POST", path: "/auth/upgrade-premium", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    await db.exec`
      UPDATE users 
      SET is_premium = true
      WHERE id = ${authData.userID}
    `;

    return { success: true };
  }
);
