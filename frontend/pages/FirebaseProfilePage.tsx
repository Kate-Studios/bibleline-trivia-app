import { ProfileBadgePicture } from "./FirebaseBadgesPage";
import { LevelProgressLabel } from "../components/LevelProgressLabel";
import React, { useEffect, useState } from "react";
import { updateProfile } from "firebase/auth";
import { Button } from "@/components/ui/button";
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
  const { user, refreshUser } = useFirebaseAuth();

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [error, setError] = useState("");
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [nameError, setNameError] = useState("");
  const [savingName, setSavingName] = useState(false);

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

  useEffect(() => {
    setNameDraft(null);
    setNameError("");
  }, [user?.uid]);

  async function saveUsername(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || savingName || nameDraft === null) return;

    const name = nameDraft.trim();
    if (!name || name.length > 50) {
      setNameError("Enter a username between 1 and 50 characters.");
      return;
    }

    setSavingName(true);
    setNameError("");
    try {
      await updateProfile(user, { displayName: name });
      refreshUser();
      setNameDraft(null);
    } catch {
      setNameError("Could not save your username. Please try again.");
    } finally {
      setSavingName(false);
    }
  }

  if (error) {
    return <p className="text-red-400">{error}</p>;
  }

  if (!profile || profile.uid !== user?.uid) {
    return <p>Loading profile...</p>;
  }

  const username = user?.displayName?.trim() || profile.username?.trim() || "Player";

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <ProfileBadgePicture badgeId={profile.profileBadgeId} fallback={
          <div className="bibleline-icon-ring mx-auto grid size-18 place-items-center">
            <User className="size-10 text-sky-400" />
          </div>
        } />

        <h1 className="break-words text-3xl font-bold text-slate-50">{username}</h1>

        {nameDraft === null ? (
          <Button type="button" variant="ghost" className="text-sky-300" onClick={() => {
            setNameError("");
            setNameDraft(user?.displayName?.trim() || (profile.username === "Player" ? "" : profile.username));
          }}>
            Edit username
          </Button>
        ) : (
          <form className="mx-auto max-w-xs space-y-3" onSubmit={saveUsername}>
            <label htmlFor="profile-username" className="block text-sm text-slate-300">Username</label>
            <input id="profile-username" autoFocus required maxLength={50} value={nameDraft} disabled={savingName}
              aria-invalid={nameError ? true : undefined}
              aria-describedby={nameError ? "profile-username-error" : undefined}
              onChange={(event) => setNameDraft(event.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-50" />
            {nameError && <p id="profile-username-error" role="alert" className="text-sm text-amber-200">{nameError}</p>}
            <div className="flex justify-center gap-2">
              <Button type="submit" disabled={savingName} className="bg-sky-600 text-white">
                {savingName ? "Saving…" : "Save"}
              </Button>
              <Button type="button" variant="ghost" disabled={savingName} onClick={() => setNameDraft(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}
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