import { api, APIError } from "encore.dev/api";
import { SQLDatabase } from "encore.dev/storage/sqldb";
import { getAuthData } from "~encore/auth";
import type { User } from "./auth.js";

const db = SQLDatabase.named("auth");

export interface UserProfile extends User {
  lastPlayedAt?: Date;
}

export interface UpdateXPRequest {
  xpGained: number;
}

export interface UpdateXPResponse {
  newXP: number;
  levelUp: boolean;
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

// Retrieves the user's profile information.
export const getProfile = api<void, UserProfile>(
  { expose: true, method: "GET", path: "/auth/profile", auth: true },
  async () => {
    const authData = getAuthData()!;
    
    const profile = await db.queryRow<UserProfile>`
      SELECT id, username, email, xp, streak, is_premium as "isPremium", created_at as "createdAt", last_played_at as "lastPlayedAt"
      FROM users WHERE id = ${authData.userID}
    `;

    if (!profile) {
      throw APIError.notFound("User not found");
    }

    return profile;
  }
);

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
