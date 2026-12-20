export function LevelProgressLabel({ level, xp, nextLevelXP, playDays }: {
  level: number;
  xp: number;
  nextLevelXP?: number | null;
  playDays?: number;
}) {
  if (level >= 30) return <p className="text-sm text-sky-300">Max level</p>;
  if (nextLevelXP == null) return null;
  const remaining = Math.max(0, nextLevelXP - xp);
  return (
    <div className="space-y-1 text-sm text-sky-300">
      <p>{remaining ? `${remaining.toLocaleString()} XP to Level ${level + 1}` : "XP goal met"}</p>
      {level === 29 && <p>{playDays ?? 0} of 30 qualifying play days</p>}
    </div>
  );
}
