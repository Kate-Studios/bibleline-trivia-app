import { LevelProgressLabel } from "../components/LevelProgressLabel";
import React, { useEffect, useState } from "react";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";
import {
  ensureUserProfile,
} from "../lib/firebaseProfile";
import type { UserProfile } from "../lib/firebaseProfile";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { User, Zap, Trophy, Target } from "lucide-react";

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
        <User className="mx-auto h-16 w-16 text-sky-400" />

        <h1 className="text-3xl font-bold">
          {profile.username}
        </h1>

        <p className="text-slate-400">
          {profile.isPremium
            ? "Premium Member"
            : "Free Member"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Experience</CardTitle>
          </CardHeader>
          <CardContent>
            <Zap className="text-yellow-400" />
            <p className="text-2xl font-bold">
              {profile.xp} XP
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Level</CardTitle>
          </CardHeader>
          <CardContent>
            <Trophy className="text-yellow-400" />
            <p className="text-2xl font-bold">
              {profile.level}
            </p>
            <LevelProgressLabel level={profile.level} xp={profile.xp}
              nextLevelXP={profile.nextLevelXP} playDays={profile.playDays} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Streak</CardTitle>
          </CardHeader>
          <CardContent>
            <Target className="text-sky-400" />
            <p className="text-2xl font-bold">
              {profile.streak} days
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}