import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const plans = [
  {
    name: "Free Forever",
    monthly: "$0",
    yearly: null,
    description: "All four game modes, XP, and Game History.",
  },
  {
    name: "Supporter",
    monthly: "$4.99",
    yearly: "$49.99",
    description: "Everything in Free, plus a supporter badge.",
  },
  {
    name: "Premium",
    monthly: "$7.99",
    yearly: "$59.99",
    description: "Everything in Free, plus exclusive themed trivia packs.",
  },
];

export function FirebasePricingPage() {
  return (
    <section className="mx-auto max-w-5xl space-y-8">
      <h1 className="text-center text-3xl font-bold text-sky-400">
        BibleLine Plans
      </h1>

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card
            key={plan.name}
            className="flex flex-col border-slate-700 bg-slate-800 text-slate-100 transition duration-200 hover:border-sky-400 hover:shadow-lg hover:shadow-sky-950/60 motion-safe:hover:-translate-y-2"
          >
            <CardHeader>
              <CardTitle>{plan.name}</CardTitle>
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
                <p className="text-sm font-medium text-slate-300">Coming soon</p>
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