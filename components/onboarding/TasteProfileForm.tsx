"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { COUNTRY_OPTIONS, getCitiesForCountry } from "@/lib/demo-data";
import { Button } from "../ui/Button";

const PROFILE_QUESTIONS = [
  {
    key: "travelStyle",
    label: "How do you like to travel?",
    options: [
      { val: "relaxed", label: "Relaxed — take it easy" },
      { val: "balanced", label: "Balanced — bit of both" },
      { val: "packed", label: "Packed — see everything!" },
    ],
  },
  {
    key: "interests",
    label: "What interests you most?",
    multi: true,
    options: [
      { val: "history", label: "History & culture" },
      { val: "food", label: "Food & drink" },
      { val: "nature", label: "Nature & outdoors" },
      { val: "nightlife", label: "Nightlife" },
      { val: "shopping", label: "Shopping" },
      { val: "art", label: "Art & galleries" },
      { val: "adventure", label: "Adventure & sport" },
      { val: "hidden_gems", label: "Local hidden gems" },
    ],
  },
  {
    key: "budget",
    label: "What's your budget comfort?",
    options: [
      { val: "budget", label: "Budget-friendly" },
      { val: "midrange", label: "Mid-range" },
      { val: "luxury", label: "Luxury / treat yourself" },
    ],
  },
  {
    key: "groupContext",
    label: "Who are you travelling with?",
    options: [
      { val: "solo", label: "Solo" },
      { val: "couple", label: "Couple" },
      { val: "family", label: "Family with kids" },
      { val: "friends", label: "Friends group" },
    ],
  },
  {
    key: "pace",
    label: "Are you an early bird or late riser?",
    options: [
      { val: "early_bird", label: "Early bird — sunrise adventures" },
      { val: "late_riser", label: "Late riser — brunch first" },
    ],
  },
  {
    key: "walkingComfort",
    label: "How far are you happy to walk?",
    options: [
      { val: "1km", label: "Up to 1 km" },
      { val: "3km", label: "Up to 3 km" },
      { val: "5km+", label: "5 km+ no problem" },
    ],
  },
  {
    key: "spontaneity",
    label: "Surprises or plans?",
    options: [
      { val: "love_surprises", label: "Love surprises!" },
      { val: "mix", label: "A bit of both" },
      { val: "plan_everything", label: "Plan everything" },
    ],
  },
];

type Question = {
  key: string;
  label: string;
  multi?: boolean;
  options: ReadonlyArray<{ val: string; label: string }>;
};

export function TasteProfileForm({
  onComplete,
  initialAnswers,
  showDestinationStep = false,
  completeLabel = "Let's go!",
}: {
  onComplete: (profile: Record<string, any>) => void;
  initialAnswers?: Record<string, any>;
  showDestinationStep?: boolean;
  completeLabel?: string;
}) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>(initialAnswers ?? {});

  const destinationCities = answers.destinationCountry ? getCitiesForCountry(answers.destinationCountry) : [];
  const questions = useMemo<Question[]>(() => {
    if (!showDestinationStep) {
      return [...PROFILE_QUESTIONS];
    }

    return [
      {
        key: "destinationCountry",
        label: "Which country are you in or heading to?",
        options: COUNTRY_OPTIONS.map((country) => ({
          val: country.country,
          label: country.country,
        })),
      },
      {
        key: "destinationCity",
        label: "Which city should we plan around?",
        options: destinationCities.map((city) => ({
          val: city.name,
          label: `${city.name} — ${city.country}`,
        })),
      },
      ...PROFILE_QUESTIONS,
    ];
  }, [destinationCities, showDestinationStep]);

  const q = questions[step];
  const isMulti = q.multi;
  const selected = answers[q.key] || (isMulti ? [] : null);

  const toggle = (value: string) => {
    if (isMulti) {
      const existing = selected as string[];
      setAnswers({
        ...answers,
        [q.key]: existing.includes(value)
          ? existing.filter((item: string) => item !== value)
          : [...existing, value],
      });
      return;
    }

    if (q.key === "destinationCountry") {
      setAnswers({
        ...answers,
        destinationCountry: value,
        destinationCity: null,
      });
      return;
    }

    setAnswers({ ...answers, [q.key]: value });
  };

  const canNext =
    q.key === "destinationCity"
      ? destinationCities.length > 0 && selected !== null
      : isMulti
        ? (selected as string[]).length > 0
        : selected !== null;
  const isLast = step === questions.length - 1;

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-8 flex gap-1">
        {questions.map((_, index) => (
          <div
            key={index}
            className={`h-1 flex-1 rounded-full transition-all ${index <= step ? "bg-brand-500" : "bg-surface-200 dark:bg-surface-800"}`}
          />
        ))}
      </div>
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-surface-800/35 dark:text-surface-200/35">
        Step {step + 1} of {questions.length}
      </p>
      <h2 className="mb-6 font-display text-2xl font-bold">{q.label}</h2>
      <div className="grid gap-3">
        {q.key === "destinationCity" && destinationCities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-surface-200 px-5 py-4 text-sm text-surface-800/45 dark:border-surface-800 dark:text-surface-200/45">
            Pick a country first and we&apos;ll show the launch cities available there.
          </div>
        ) : null}
        {q.options.map((option) => {
          const isSelected = isMulti ? (selected as string[]).includes(option.val) : selected === option.val;

          return (
            <button
              key={option.val}
              type="button"
              onClick={() => toggle(option.val)}
              className={`rounded-2xl border-2 px-5 py-4 text-left text-sm font-medium transition-all ${isSelected ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300" : "border-surface-200 hover:border-surface-300 dark:border-surface-800 dark:hover:border-surface-700"}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <div className="mt-8 flex gap-3">
        {step > 0 ? (
          <Button variant="ghost" onClick={() => setStep(step - 1)}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back
          </Button>
        ) : null}
        <Button onClick={() => (isLast ? onComplete(answers) : setStep(step + 1))} disabled={!canNext} className="ml-auto">
          {isLast ? completeLabel : "Next"}
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
