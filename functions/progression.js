const thresholds = [
  0, 150, 250, 350, 500, 750, 1050, 1400, 1800, 2250,
  2750, 3300, 3900, 4550, 5250, 6000, 6800, 7650, 8550, 9500,
  10000, 10500, 11000, 11500, 12000, 12500, 13000, 13500, 14000, 15000,
];
const maxXP = thresholds.at(-1);
const requiredDays = 30;

function awardProgressionXP(previousXP, reward) {
  return Math.min(reward, Math.max(0, maxXP - previousXP));
}

function levelProgress(xp, playDays, currentLevel = 1) {
  let level = currentLevel;
  while (level < thresholds.length && xp >= thresholds[level]) {
    if (level === thresholds.length - 1 && playDays < requiredDays) break;
    level++;
  }
  return { level, nextLevelXP: thresholds[level] ?? null, playDays };
}

function shiftDay(day, offset) {
  const value = new Date(day + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

function monday(day) {
  const weekday = new Date(day + "T00:00:00Z").getUTCDay();
  return shiftDay(day, -((weekday + 6) % 7));
}

function recordPlay(progress, day, total) {
  const previous = progress ?? {};
  const previousToday = previous.lastDay === day ? previous.questionsToday : 0;
  const questionsToday = Math.min(5, previousToday + total);
  const qualified = previousToday < 5 && questionsToday >= 5;
  const yesterday = shiftDay(day, -1);
  let streak = previous.streak || 0;
  if (qualified) {
    streak = previous.lastQualifiedDay === yesterday ? streak + 1 : 1;
  } else if (previous.lastQualifiedDay !== day && previous.lastQualifiedDay !== yesterday) {
    streak = 0;
  }
  const weekStart = monday(day);
  return {
    lastDay: day,
    questionsToday,
    lastQualifiedDay: qualified ? day : previous.lastQualifiedDay ?? null,
    playDays: Math.min(requiredDays, (previous.playDays || 0) + Number(qualified)),
    streak,
    weekStart,
    questionsThisWeek: (previous.weekStart === weekStart ? previous.questionsThisWeek : 0) + total,
  };
}

function restorePlayProgress(rounds, today, dayForTimestamp) {
  const dailyTotals = new Map();
  for (const { completedAt, totalQuestions } of rounds) {
    if (typeof completedAt?.toDate !== "function" ||
        !Number.isInteger(totalQuestions) || totalQuestions < 1 || totalQuestions > 20) continue;
    const day = dayForTimestamp(completedAt.toDate());
    if (day > today) continue;
    dailyTotals.set(day, (dailyTotals.get(day) ?? 0) + totalQuestions);
  }
  let progress;
  for (const day of [...dailyTotals.keys()].sort()) {
    progress = recordPlay(progress, day, dailyTotals.get(day));
  }
  return progress;
}

module.exports = { awardProgressionXP, levelProgress, recordPlay, restorePlayProgress };
