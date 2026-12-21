import { LevelProgressLabel } from "../components/LevelProgressLabel";
import React, { useEffect, useState } from "react";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";
import {
  ensureUserProfile,
} from "../lib/firebaseProfile";
import type { UserProfile } from "../lib/firebaseProfile";
import {
  Card,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { User, Zap, Trophy, Target } from "lucide-react";

// Keep this display-only copy aligned with the thresholds in functions/progression.js.
const levelStartXP = [
  0, 150, 250, 350, 500, 750, 1050, 1400, 1800, 2250,
  2750, 3300, 3900, 4550, 5250, 6000, 6800, 7650, 8550, 9500,
  10000, 10500, 11000, 11500, 12000, 12500, 13000, 13500, 14000, 15000,
];

function getRingProgress(profile: UserProfile) {
  if (profile.level === levelStartXP.length) return 100;
  const start = levelStartXP[profile.level - 1];
  const next = profile.nextLevelXP;
  if (start === undefined || next == null || next !== levelStartXP[profile.level] || next <= start) return 0;
  return Math.min(100, Math.max(0, ((profile.xp - start) / (next - start)) * 100));
}

export function FirebaseProfilePage() {
  const { user } = useFirebaseAuth();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    setProfile(null);
    setError("");

    if (!user || !user.emailVerified) return;

    ensureUserProfile(user)
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch(() => {
        if (active) {
          setError("Unable to load your profile.");
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  if (!profile || profile.uid !== user?.uid) {
    return <p>Loading profile...</p>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <div className="bibleline-icon-ring mx-auto grid size-18 place-items-center">
          <User className="size-10 text-sky-400" />
        </div>

        <h1 className="text-3xl font-bold text-slate-50">
          {profile.username}
        </h1>

        <p className="text-slate-400">
          {profile.isPremium
            ? "Premium Member"
            : "Free Member"}
        </p>
      </div>

      <Card className="bibleline-feature-card text-slate-50">
        <CardContent className="grid items-stretch gap-6 text-center sm:grid-cols-2">
          <div className="grid justify-items-center gap-3">
            <div className="bibleline-xp-ring grid place-items-center px-6 py-6"
              style={{ "--bibleline-xp-progress": `${getRingProgress(profile)}%` } as React.CSSProperties}>
              <div className="relative space-y-1">
                <CardTitle className="text-sm text-slate-400">Experience</CardTitle>
                <Zap className="mx-auto size-5 text-[#f5c469]" />
                <p className="break-all text-2xl font-bold">{profile.xp} XP</p>
                <p className="flex items-center justify-center gap-2 font-semibold">
                  <Trophy className="size-4 text-[#f5c469]" />
                  <span className="text-slate-400">Level</span> {profile.level}
                </p>
              </div>
            </div>
            <LevelProgressLabel level={profile.level} xp={profile.xp}
              nextLevelXP={profile.nextLevelXP} playDays={profile.playDays} />
          </div>
          <div className="flex flex-col items-center justify-center gap-3 border-t border-sky-300/15 pt-6 sm:border-l sm:border-t-0 sm:pt-0">
            <CardTitle className="text-sm text-slate-400">Streak</CardTitle>
            <div className="bibleline-icon-ring grid size-14 place-items-center">
              <Target className="size-6 text-sky-400" />
            </div>
            <p className="text-2xl font-bold">{profile.streak} days</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}