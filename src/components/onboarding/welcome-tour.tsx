"use client";

import { useState, useSyncExternalStore } from "react";
import { WellMark } from "@/components/well-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "deepwell-welcomed";

let notifyWelcomed: (() => void) | null = null;

function useNeedsWelcome() {
  return useSyncExternalStore(
    (onChange) => {
      notifyWelcomed = onChange;
      return () => {
        notifyWelcomed = null;
      };
    },
    () => !localStorage.getItem(STORAGE_KEY),
    () => false, // never on the server render
  );
}

const STEPS = [
  {
    title: "Welcome to Deepwell",
    body: "A cozy room you share with real people who are also working. Nobody talks. Everybody's timer is ticking. That's the whole magic.",
  },
  {
    title: "The timer pays rent",
    body: "Pick 25, 50, 90 minutes — or your own. Finish the session and you earn a coin per minute, with bonuses at 50 and 90. Give up early and it pays nothing. The server keeps score, always.",
  },
  {
    title: "Make it yours",
    body: "Coins buy hats, hair, sweaters, and desk trinkets in the shop. Add friends to see their streaks, or open a private room and invite them by link.",
  },
] as const;

/** Three-screen intro shown once per browser. */
export function WelcomeTour() {
  const open = useNeedsWelcome();
  const [step, setStep] = useState(0);

  if (!open) return null;

  function finish() {
    localStorage.setItem(STORAGE_KEY, "1");
    notifyWelcomed?.();
  }

  const current = STEPS[step]!;
  const last = step === STEPS.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Deepwell"
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/40 px-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-(--radius-plate) border border-sand/60 bg-linen p-8 text-center shadow-lift">
        <WellMark
          className="mx-auto size-20"
          progress={(step + 1) / STEPS.length}
          steam
        />
        <h2 className="mt-5 font-display text-2xl font-bold">
          {current.title}
        </h2>
        <p className="mt-2.5 leading-relaxed text-cocoa">{current.body}</p>

        <div className="mt-6 flex items-center justify-center gap-1.5">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={cn(
                "size-2 rounded-full transition-colors",
                i === step ? "bg-honey" : "bg-sand",
              )}
            />
          ))}
        </div>

        <div className="mt-6 flex justify-center gap-3">
          {!last ? (
            <>
              <Button variant="ghost" onClick={finish}>
                Skip
              </Button>
              <Button onClick={() => setStep(step + 1)}>Next</Button>
            </>
          ) : (
            <Button size="lg" onClick={finish}>
              Take a seat
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
