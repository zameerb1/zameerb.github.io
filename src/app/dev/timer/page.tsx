"use client";

import { notFound } from "next/navigation";
import { TimerCard } from "@/components/timer/timer-card";
import { useTimerStore } from "@/lib/timer/store";

/**
 * Dev-only visual harness: force the timer card into each phase without an
 * account or database. Not linked from anywhere; 404s in production.
 */
export default function TimerDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const phase = useTimerStore((s) => s.phase);

  function forceRunning() {
    useTimerStore.setState({
      phase: "running",
      session: {
        id: "dev",
        startedAtMs: Date.now() - 7 * 60 * 1000,
        plannedSeconds: 25 * 60,
        taskLabel: "writing chapter 3",
      },
      serverOffsetMs: 0,
    });
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <DevButton
          label="idle"
          onClick={() =>
            useTimerStore.setState({ phase: "idle", session: null })
          }
        />
        <DevButton label="running" onClick={forceRunning} />
        <DevButton
          label="celebrated"
          onClick={() =>
            useTimerStore.setState({
              phase: "celebrated",
              session: null,
              lastReward: { coins: 60, focusSeconds: 50 * 60 },
            })
          }
        />
        <DevButton
          label="expired"
          onClick={() =>
            useTimerStore.setState({ phase: "expired", session: null })
          }
        />
        <DevButton
          label="break"
          onClick={() =>
            useTimerStore.setState({
              phase: "break",
              session: null,
              breakEndsAtMs: Date.now() + 5 * 60 * 1000,
            })
          }
        />
        <span className="self-center text-cocoa-mild">phase: {phase}</span>
      </div>
      <TimerCard />
    </main>
  );
}

function DevButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer rounded-full border border-sand px-3 py-1 font-semibold text-cocoa hover:bg-parchment"
    >
      {label}
    </button>
  );
}
