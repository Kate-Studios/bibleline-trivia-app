import {
  doc,
  runTransaction,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

import type { User } from "firebase/auth";
import { db } from "./firebase";

export interface UserProfile {
  uid: string;
  username: string;
  xp: number;
  level: number;
  nextLevelXP?: number | null;
  playDays?: number;
  streak: number;
  isPremium: boolean;
  profileBadgeId?: string | null;
}

export async function ensureUserProfile(
  user: User
): Promise<UserProfile> {
  const profileRef = doc(db, "users", user.uid);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(profileRef);

    if (!snapshot.exists()) {
      transaction.set(profileRef, {
        uid: user.uid,
        username: user.displayName?.trim().slice(0, 50) || "Player",
        xp: 0,
        level: 1,
        streak: 0,
        isPremium: false,
        createdAt: serverTimestamp(),
      });
    }
  });

  const snapshot = await getDoc(profileRef);

  if (!snapshot.exists()) {
    throw new Error("User profile could not be loaded.");
  }

  return snapshot.data() as UserProfile;
}