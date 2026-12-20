const bonuses = { 3: 5, 7: 15, 30: 30 };
const { awardProgressionXP } = require("./progression");

function normalizeTimeZone(value) {
  if (typeof value !== "string" || value.length > 100) return null;
  try {
    const zone = new Intl.DateTimeFormat("en", { timeZone: value })
      .resolvedOptions().timeZone;
    return zone === "UTC" || zone.includes("/") ? zone : null;
  } catch {
    return null;
  }
}

function localDay(now, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const get = (type) => parts.find((part) => part.type === type).value;
  return [get("year"), get("month"), get("day")].join("-");
}

function planSignIn(profile, now, timeZone) {
  const day = localDay(now, timeZone);
  const previous = profile.dailySignIn || {};
  if (previous.lastDay >= day) return null;

  const yesterday = new Date(day + "T00:00:00Z");
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const streak = previous.lastDay === yesterday.toISOString().slice(0, 10)
    ? (previous.streak || 0) + 1 : 1;
  const milestones = Array.isArray(previous.milestones) ? [...previous.milestones] : [];
  let reward = 3;
  if (bonuses[streak] && !milestones.includes(streak)) {
    milestones.push(streak);
    reward += bonuses[streak];
  }
  const xp = profile.xp || 0;
  const earnedXP = awardProgressionXP(xp, reward);
  return {
    earnedXP,
    xp: xp + earnedXP,
    dailySignIn: { lastDay: day, streak, milestones },
  };
}

module.exports = { normalizeTimeZone, localDay, planSignIn };
