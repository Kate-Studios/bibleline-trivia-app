import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import {
  BookOpen, Calendar, Check, CheckCircle, Clock, Compass, Flame, Flag,
  Grid2X2, Layers, ListChecks, Mountain, RotateCcw, Shield, Sparkles,
  Star, Target, Trophy, Type, Users, Zap, ScrollText, Cross, Landmark, Lightbulb,
} from "lucide-react";
import "./FirebaseBadgesPage.css";
import { Link } from "react-router-dom";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";

const topics = ["People", "Miracles", "Salvation", "History", "Prophecy", "Wisdom"];

const progression = [
  ["first_round", "First Steps", "Finish your first scored round."],
  ["perfect_round", "Perfect Round", "Get every answer right in a scored round of at least 5 questions."],
  ["full_round", "Full Round", "Finish a 20-question scored round."],
  ["ten_rounds", "Back for More", "Finish 10 scored rounds."],
  ["fifty_rounds", "Faithful Practice", "Finish 50 scored rounds."],
  ["three_day_streak", "Three-Day Streak", "Play on 3 consecutive qualifying days."],
  ["week_streak", "One Week Strong", "Play on 7 consecutive qualifying days."],
  ["month_streak", "Thirty Days Strong", "Play on 30 consecutive qualifying days."],
  ["hundred_correct", "First Hundred", "Answer 100 questions correctly in scored rounds."],
  ["five_hundred_correct", "Five Hundred Correct", "Answer 500 questions correctly in scored rounds."],
  ["all_modes", "All Four Modes", "Finish a scored round in each of the four named modes."],
  ["multiple_choice_regular", "Multiple Choice Regular", "Answer 25 multiple-choice questions correctly in untimed play."],
  ["true_false_regular", "True or False Regular", "Answer 25 True/False questions correctly."],
  ["fill_blank_regular", "Fill in the Blank Regular", "Answer 25 fill-in-the-blank questions correctly."],
  ["timed_regular", "Against the Clock", "Answer 25 Timed Challenge questions correctly."],
  ["timed_perfect", "Timed and Tested", "Score 10 out of 10 in Timed Challenge."],
  ...topics.map((topic) => [
    topic.toLowerCase() + "_explorer", topic + " Explorer", `Answer 20 ${topic} questions correctly.`,
  ]),
  ["all_categories", "Across the Categories", "Earn all six Explorer badges."],
  ["medium_ten", "Moving Up", "Score at least 8 out of 10 on Medium."],
  ["hard_ten", "Hard Won", "Score at least 8 out of 10 on Hard."],
  ["steady_hand", "Steady Hand", "Score at least 80% in five consecutive scored rounds of at least 10 questions each."],
  ["twenty_perfect", "Twenty for Twenty", "Score 20 out of 20 in a scored round."],
  ["first_study", "Back to the Verse", "Correctly retry a question you missed in Study."],
  ["five_study", "Second Time Right", "Correctly retry 5 distinct questions you previously missed."],
  ["twenty_five_study", "Study Pays Off", "Correctly retry 25 distinct questions you previously missed."],
];

const premium = [
  ...topics.map((topic) => [topic.toLowerCase() + "_mastery", `${topic} Mastery`, `Answer 50 distinct Hard questions correctly in ${topic}.`]),
  ["master_all_six", "Master of All Six", "Earn all six Premium Mastery badges."],
  ["perfect_under_pressure", "Perfect Under Pressure", "Score 20 out of 20 in Hard Timed Challenge."],
  ["word_for_word", "Word for Word", "Score 20 out of 20 in Hard Fill in the Blank."],
  ["comeback_scholar", "Comeback Scholar", "Correctly retry 50 distinct Hard questions you previously missed."],
];

type BadgeResult = {
  earned: string[];
  supporterActive?: boolean;
  premiumActive?: boolean;
  premiumEarned?: string[];
  profileBadgeId?: string | null;
};

const getBadges = httpsCallable<{ timeZone: string; profileBadgeId?: string | null }, BadgeResult>(
  functions, "getPlayerBadges"
);

type Group = "progression" | "premium" | "supporter";

const badgeIcons = {
  "Perfect Round": Target,
  "Full Round": Flag,
  "Back for More": RotateCcw,
  "Faithful Practice": Calendar,
  "Three-Day Streak": Flame,
  "One Week Strong": Flame,
  "Thirty Days Strong": Flame,
  "First Hundred": CheckCircle,
  "Five Hundred Correct": Trophy,
  "All Four Modes": Grid2X2,
  "Multiple Choice Regular": ListChecks,
  "True or False Regular": Check,
  "Fill in the Blank Regular": Type,
  "Against the Clock": Clock,
  "Timed and Tested": Zap,
  "People Explorer": Users,
  "Miracles Explorer": Sparkles,
  "Salvation Explorer": Cross,
  "History Explorer": Landmark,
  "Prophecy Explorer": ScrollText,
  "Wisdom Explorer": Lightbulb,
  "Across the Categories": Compass,
  "Moving Up": Mountain,
  "Hard Won": Shield,
  "Steady Hand": Target,
  "Twenty for Twenty": Trophy,
  "Back to the Verse": BookOpen,
  "Second Time Right": RotateCcw,
  "Study Pays Off": Layers,
  "Miracles Mastery": Sparkles,
  "Salvation Mastery": Cross,
  "History Mastery": Landmark,
  "Prophecy Mastery": ScrollText,
  "Wisdom Mastery": Lightbulb,
  "Master of All Six": Trophy,
  "Perfect Under Pressure": Clock,
  "Word for Word": Type,
  "Comeback Scholar": BookOpen,
} as const;

const originalArt: Readonly<Record<string, string>> = {
  "First Steps": "steps",
  "People Explorer": "people",
  "People Mastery": "mastery",
  "BibleLine Supporter": "supporter",
};

function BadgeMedallion({ name, group, earned }: { name: string; group: Group; earned: boolean }) {
  const art = originalArt[name];
  const Icon = badgeIcons[name as keyof typeof badgeIcons] ?? Star;
  return (
      <span
        className="bibleline-medallion"
        data-art={art ?? group}
        data-earned={earned}
        aria-hidden="true"
      >
        {!art && (
          <span className="bibleline-medallion-face">
            <Icon size={29} />
            {group === "premium" && <Star size={12} fill="currentColor" className="bibleline-medallion-star" />}
          </span>
        )}
      </span>
  );
}

export function ProfileBadgePicture({ badgeId, fallback }: { badgeId?: string | null; fallback: ReactNode }) {
  const free = progression.find(([id]) => id === badgeId);
  const badge = free ?? premium.find(([id]) => id === badgeId);
  if (!badge) return <>{fallback}</>;
  return (
    <div role="img" aria-label={`Profile badge: ${badge[1]}`} className="flex justify-center">
      <BadgeMedallion name={badge[1]} group={free ? "progression" : "premium"} earned />
    </div>
  );
}

function BadgeCard({ name, description, group, earned, requiresPremium, pictureAction }: {
  name: string;
  description: string;
  group: Group;
  earned: boolean;
  requiresPremium?: boolean;
  pictureAction?: ReactNode;
}) {
  const hover = earned ? "bibleline-lift" : "";

  return (
    <li data-earned={earned} data-group={group} className={`bibleline-badge-card flex items-start gap-4 rounded-lg border border-slate-700 bg-slate-800 p-4 ${hover}`}>
      <BadgeMedallion name={name} group={group} earned={earned} />
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1">
        <h3 className="break-words font-semibold text-slate-50">{name}</h3>
        <p className="col-span-2 row-start-2 text-sm text-slate-400">{description}</p>
        <p className={`text-right text-xs ${earned ? "rounded-full bg-sky-400/10 px-2 py-1 text-sky-200" : "py-1 text-slate-400"}`}>
          {earned ? (group === "supporter" ? "Active" : "Earned") : requiresPremium ? "Premium required" : "Locked"}
        </p>
        {pictureAction}
      </div>
    </li>
  );
}

export function FirebaseBadgesPage() {
  const { user } = useFirebaseAuth();
  const uid = user?.uid;
  const [state, setState] = useState<BadgeResult & { uid: string; error?: string } | null>(null);

  const [savingPicture, setSavingPicture] = useState(false);
  const [pictureError, setPictureError] = useState("");

  useEffect(() => {
    if (!uid) return;
    let active = true;
    getBadges({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" })
      .then(({ data }) => { if (active) setState({ ...data, uid }); })
      .catch(() => {
        if (active) setState({ uid, earned: [], error: "Could not load your badges. Refresh to try again." });
      });
    return () => { active = false; };
  }, [uid]);

  if (!uid || state?.uid !== uid) return <p role="status">Loading badges…</p>;
  if (state.error) return <p role="alert" className="text-amber-200">{state.error}</p>;

  const earned = new Set(state.earned);
  const premiumEarned = new Set(state.premiumEarned);
  async function setPicture(profileBadgeId: string | null) {
    if (savingPicture || !uid) return;
    setSavingPicture(true);
    setPictureError("");
    try {
      const { data } = await getBadges({
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        profileBadgeId,
      });
      setState((previous) => previous?.uid === uid ? { ...data, uid } : previous);
    } catch (error) {
      setPictureError(error instanceof Error ? error.message : "Could not change the profile picture.");
    } finally {
      setSavingPicture(false);
    }
  }

  function pictureAction(id: string, eligible: boolean) {
    if (state?.profileBadgeId === id) return <span className="col-span-2 text-sm text-emerald-300">Current profile picture</span>;
    if (!eligible) return null;
    return (
      <button type="button" className="bibleline-control col-span-2 justify-self-start rounded-lg border px-3 py-2 text-sm text-sky-200"
        disabled={savingPicture} onClick={() => void setPicture(id)}>Use as profile picture</button>
    );
  }

  return (
    <section className="mx-auto max-w-4xl space-y-8 py-8">
      <h1 className="text-3xl font-bold text-sky-400">Badges</h1>
      {pictureError && <p role="alert" className="text-amber-200">{pictureError}</p>}
      {state.profileBadgeId && (
        <button type="button" className="bibleline-control rounded-lg border px-3 py-2 text-sm text-sky-200"
          disabled={savingPicture} onClick={() => void setPicture(null)}>Restore default profile picture</button>
      )}
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">
          Progression · {progression.filter(([id]) => earned.has(id)).length} of {progression.length} earned
        </h2>
        <p className="text-sm text-slate-300">A qualifying play day is five questions across completed scored rounds.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {progression.map(([id, name, description]) => (
            <BadgeCard key={id} name={name} description={description} group="progression" earned={earned.has(id)}
              pictureAction={pictureAction(id, earned.has(id))} />
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Premium · {premium.length} badges</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {premium.map(([id, name, description]) => (
            <BadgeCard
              key={id}
              name={name}
              description={description}
              group="premium"
              earned={state.premiumActive === true && premiumEarned.has(id)}
              requiresPremium={!state.premiumActive}
              pictureAction={pictureAction(id, state.premiumActive === true && premiumEarned.has(id))}
            />
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Supporter</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <BadgeCard name="BibleLine Supporter" description="Recognizes active Supporter plan membership." group="supporter" earned={state.supporterActive === true} />
        </ul>
      </div>
      <Link to="/game" className="text-sky-400 hover:underline">Play a Game</Link>
    </section>
  );
}
