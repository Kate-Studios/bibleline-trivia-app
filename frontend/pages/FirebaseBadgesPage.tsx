import { useEffect, useState } from "react";
import { Award, Heart, Star } from "lucide-react";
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
  ...topics.map((topic) => [`${topic} Mastery`, `Answer 50 distinct Hard questions correctly in ${topic}.`]),
  ["Master of All Six", "Earn all six Premium Mastery badges."],
  ["Perfect Under Pressure", "Score 20 out of 20 in Hard Timed Challenge."],
  ["Word for Word", "Score 20 out of 20 in Hard Fill in the Blank."],
  ["Comeback Scholar", "Correctly retry 50 distinct Hard questions you previously missed."],
];

const getBadges = httpsCallable<{ timeZone: string }, { earned: string[] }>(
  functions, "getPlayerBadges"
);

type Group = "progression" | "premium" | "supporter";

function BadgeCard({ name, description, group, earned }: {
  name: string;
  description: string;
  group: Group;
  earned: boolean;
}) {
  const Icon = group === "supporter" ? Heart : group === "premium" ? Star : Award;
  const ring = group === "supporter" ? "border-orange-300/60 text-orange-200" :
    group === "premium" ? "border-amber-300/60 text-amber-200" : "border-sky-400/60 text-sky-200";
  return (
    <li className="flex items-start gap-3 rounded-lg border border-slate-700 bg-slate-800 p-4">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 bg-slate-900 ${ring} ${earned ? "" : "opacity-60"}`}>
        <Icon size={21} aria-hidden="true" />
      </span>
      <div className="space-y-1">
        <h3 className="font-semibold">{name}</h3>
        <p className="text-sm text-slate-300">{description}</p>
        <p className={`text-sm ${earned ? "text-emerald-300" : "text-slate-400"}`}>
          {earned ? "Earned" : group === "progression" ? "Locked" : "Coming soon"}
        </p>
      </div>
    </li>
  );
}

export function FirebaseBadgesPage() {
  const { user } = useFirebaseAuth();
  const uid = user?.uid;
  const [state, setState] = useState<{ uid: string; earned: string[]; error?: string } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    getBadges({ timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC" })
      .then(({ data }) => { if (active) setState({ uid, earned: data.earned }); })
      .catch(() => {
        if (active) setState({ uid, earned: [], error: "Could not load your badges. Refresh to try again." });
      });
    return () => { active = false; };
  }, [uid]);

  if (!uid || state?.uid !== uid) return <p role="status">Loading badges…</p>;
  if (state.error) return <p role="alert" className="text-amber-200">{state.error}</p>;

  const earned = new Set(state.earned);
  return (
    <section className="mx-auto max-w-4xl space-y-8 py-8">
      <h1 className="text-3xl font-bold text-sky-400">Badges</h1>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">
          Progression · {progression.filter(([id]) => earned.has(id)).length} of {progression.length} earned
        </h2>
        <p className="text-sm text-slate-300">A qualifying play day is five questions across completed scored rounds.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {progression.map(([id, name, description]) => (
            <BadgeCard key={id} name={name} description={description} group="progression" earned={earned.has(id)} />
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Premium · {premium.length} badges</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {premium.map(([name, description]) => (
            <BadgeCard key={name} name={name} description={description} group="premium" earned={false} />
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Supporter</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          <BadgeCard name="BibleLine Supporter" description="Recognizes active Supporter plan membership." group="supporter" earned={false} />
        </ul>
      </div>
      <Link to="/game" className="text-sky-400 hover:underline">Play a Game</Link>
    </section>
  );
}
