import { useEffect, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";
import { useFirebaseAuth } from "../contexts/FirebaseAuthContext";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Plan = "free" | "supporter" | "premium";

const getMembership = httpsCallable<void, { plan: Plan }>(functions, "getMembership");

const plans = [
  {
    id: "free",
    name: "Free Forever",
    monthly: "$0",
    yearly: null,
    description: "All four game modes, XP, Game History, and 30 progression badges.",
  },
  {
    id: "supporter",
    name: "Supporter",
    monthly: "$4.99",
    yearly: "$49.99",
    description: "Everything in Free, plus the exclusive BibleLine Supporter badge.",
  },
  {
    id: "premium",
    name: "Premium",
    monthly: "$7.99",
    yearly: "$59.99",
    description: "Everything in Free, plus 10 Premium badges and chat with mutual consent.",
  },
];

export function FirebasePricingPage() {
  const { user } = useFirebaseAuth();
  const uid = user?.uid;
  const [membership, setMembership] = useState<{ uid: string; plan: Plan | null }>();

  useEffect(() => {
    if (!uid) return;
    let active = true;
    getMembership().then(
      ({ data }) => { if (active) setMembership({ uid, plan: data.plan }); },
      () => { if (active) setMembership({ uid, plan: null }); }
    );
    return () => { active = false; };
  }, [uid]);

  const planStatus = membership?.uid === uid ? membership : undefined;

  return (
    <section className="mx-auto max-w-5xl space-y-8">
      <h1 className="text-center text-3xl font-bold text-sky-400">
        BibleLine Plans
      </h1>

      {planStatus === undefined ? (
        <p role="status" className="text-center text-sm text-slate-300">Checking your plan…</p>
      ) : planStatus.plan === null ? (
        <p role="status" className="text-center text-sm text-slate-300">Could not check your plan. Refresh to try again.</p>
      ) : null}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            className="flex flex-col border-slate-700 bg-slate-800 text-slate-100 transition duration-200 hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2"
          >
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
              {planStatus?.plan === plan.id && (
                <p className="text-sm font-medium text-emerald-300">Your current plan</p>
              )}
              <p className="text-3xl font-bold text-sky-400">
                {plan.monthly}
                {plan.yearly && (
                  <span className="text-base font-normal text-slate-300">
                    /month
                  </span>
                )}
              </p>
              {plan.yearly && (
                <p className="text-sm text-slate-300">
                  or {plan.yearly}/year
                </p>
              )}
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-6">
              <p className="text-slate-300">{plan.description}</p>
              {plan.yearly ? (
                <p className="text-sm font-medium text-slate-300">Checkout coming soon</p>
              ) : (
                <Button asChild className="bg-sky-600 text-white hover:bg-sky-500">
                  <Link to="/game">Play Free</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}