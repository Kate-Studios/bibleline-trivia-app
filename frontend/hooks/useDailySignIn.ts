import { createElement, useEffect } from "react";
import { Zap } from "lucide-react";
import { httpsCallable } from "firebase/functions";
import { toast } from "@/components/ui/use-toast";
import { functions } from "../lib/firebase";

type Reward = { earnedXP: number; day: string; timeZone: string };
const claim = httpsCallable<{ timeZone: string }, Reward>(functions, "claimDailySignIn");

function todayIn(timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts();
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)?.value)
    .join("-");
}

export function useDailySignIn(uid: string | undefined) {
  useEffect(() => {
    if (!uid) return;
    let active = true;
    let pending = false;
    let lastCheckedDay: string | undefined;
    let timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    let retryAfter = 0;

    async function check() {
      if (!active || pending || document.hidden || Date.now() < retryAfter ||
          lastCheckedDay === todayIn(timeZone)) return;
      pending = true;
      try {
        const { data } = await claim({ timeZone });
        if (!active) return;
        timeZone = data.timeZone;
        lastCheckedDay = data.day;
        if (data.earnedXP > 0) {
          toast({
            title: "Daily sign-in reward",
            description: createElement(
              "span",
              { className: "inline-flex items-center gap-1.5 font-semibold text-amber-300" },
              createElement(Zap, { className: "h-4 w-4", "aria-hidden": true }),
              `+${data.earnedXP} XP`
            ),
            className: "rounded-xl border-sky-700/60 bg-slate-950 bg-gradient-to-br from-slate-800 to-slate-950 text-slate-100 shadow-lg shadow-slate-950/40",
          });
        }
      } catch {
        retryAfter = Date.now() + 60000;
      } finally {
        pending = false;
      }
    }

    void check();
    document.addEventListener("visibilitychange", check);
    const timer = window.setInterval(check, 60000);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", check);
      window.clearInterval(timer);
    };
  }, [uid]);
}
