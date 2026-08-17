"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { TaskChecklist } from "@/components/timer/task-checklist";
import { DURATION_PRESETS_MINUTES } from "@/lib/economy";
import { useTaskStore } from "@/lib/tasks/store";
import { useTimerStore } from "@/lib/timer/store";
import { useTimerLifecycle } from "@/lib/timer/use-timer-lifecycle";
import { formatClock } from "@/lib/time";
import { cn } from "@/lib/utils";

/**
 * Compact timer controls docked at the bottom of the 3D room. Same store
 * and rules as the dashboard TimerCard, just squeezed into a pill.
 */
export function RoomHud() {
  const store = useTimerStore();
  const router = useRouter();
  const prevPhase = useRef(store.phase);

  useTimerLifecycle();

  useEffect(() => {
    if (prevPhase.current !== store.phase && store.phase === "celebrated") {
      router.refresh();
    }
    prevPhase.current = store.phase;
  }, [store.phase, router]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4">
      <div className="pointer-events-auto rounded-(--radius-plate) border border-night-line bg-night/90 px-5 py-4 text-linen shadow-lift backdrop-blur-sm">
        {store.phase === "loading" && (
          <p className="px-4 py-1 text-sm text-linen/60">Pulling up a chair…</p>
        )}
        {store.phase === "idle" && <HudStartForm />}
        {(store.phase === "running" || store.phase === "completing") && (
          <HudRunning />
        )}
        {store.phase === "celebrated" && <HudCelebrated />}
        {store.phase === "expired" && <HudExpired />}
        {store.phase === "break" && <HudBreak />}
      </div>
    </div>
  );
}

function HudStartForm() {
  const { start, error } = useTimerStore();
  const [minutes, setMinutes] = useState(50);
  const [taskLabel, setTaskLabel] = useState("");
  const [starting, setStarting] = useState(false);

  async function handleStart(event: React.FormEvent) {
    event.preventDefault();
    setStarting(true);
    await start(minutes * 60, taskLabel.trim());
    setStarting(false);
  }

  return (
    <form
      onSubmit={handleStart}
      className="flex flex-wrap items-center justify-center gap-2.5"
    >
      <label htmlFor="hud-task" className="sr-only">
        What are you working on?
      </label>
      <input
        id="hud-task"
        placeholder="What are you working on?"
        maxLength={80}
        value={taskLabel}
        onChange={(e) => setTaskLabel(e.target.value)}
        className="h-10 w-52 rounded-full border-2 border-night-line bg-night-soft px-4 text-sm text-linen placeholder:text-linen/40 focus:border-honey focus:outline-none"
      />
      <div
        className="flex items-center gap-1.5"
        role="group"
        aria-label="Session length"
      >
        {DURATION_PRESETS_MINUTES.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setMinutes(preset)}
            aria-pressed={minutes === preset}
            className={cn(
              "h-10 cursor-pointer rounded-full border-2 px-3.5 text-sm font-semibold transition-colors",
              minutes === preset
                ? "border-honey bg-honey text-espresso"
                : "border-night-line text-linen/75 hover:border-honey/60",
            )}
          >
            {preset}m
          </button>
        ))}
      </div>
      <Button type="submit" size="sm" disabled={starting} className="h-10">
        {starting ? "Sitting down…" : "Start"}
      </Button>
      {error ? (
        <p role="alert" className="w-full text-center text-xs text-clay">
          {error}
        </p>
      ) : null}
    </form>
  );
}

function HudRunning() {
  const store = useTimerStore();
  const [confirming, setConfirming] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);
  const tasks = useTaskStore((s) => s.items);
  const session = store.session;
  if (!session) return null;

  const remaining = Math.max(0, store.remainingSeconds());
  const done = tasks.filter((t) => t.done).length;

  return (
    <div className="relative flex items-center gap-4">
      {tasksOpen ? (
        <div className="absolute bottom-full left-1/2 mb-3 w-72 -translate-x-1/2 rounded-(--radius-card) border border-night-line bg-night/95 p-4 shadow-lift">
          <TaskChecklist />
        </div>
      ) : null}
      <span className="size-2.5 animate-pulse rounded-full bg-moss motion-reduce:animate-none" />
      <span className="font-mono text-2xl font-medium text-lamplight tabular-nums">
        {formatClock(remaining)}
      </span>
      {session.taskLabel ? (
        <span className="max-w-44 truncate text-sm text-linen/70">
          {session.taskLabel}
        </span>
      ) : null}
      <button
        type="button"
        onClick={() => setTasksOpen((o) => !o)}
        aria-expanded={tasksOpen}
        className={cn(
          "cursor-pointer rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors",
          tasksOpen
            ? "border-honey text-honey"
            : "border-night-line text-linen/60 hover:text-linen",
        )}
      >
        Tasks {tasks.length > 0 ? `${done}/${tasks.length}` : "+"}
      </button>
      {store.phase === "completing" ? (
        <span className="text-sm font-semibold text-moss">Settling up…</span>
      ) : confirming ? (
        <span className="flex items-center gap-2">
          <span className="text-xs text-linen/60">No coins if you stop.</span>
          <Button
            size="sm"
            className="h-8 px-3 text-xs"
            onClick={() => setConfirming(false)}
          >
            Keep going
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="h-8 px-3 text-xs"
            onClick={() => void store.abandon()}
          >
            Give up
          </Button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="cursor-pointer text-xs font-semibold text-linen/40 underline-offset-2 hover:text-linen/80 hover:underline"
        >
          Give up
        </button>
      )}
    </div>
  );
}

function HudCelebrated() {
  const store = useTimerStore();
  const reward = store.lastReward;
  if (!reward) return null;
  return (
    <div className="flex items-center gap-4">
      <span className="font-display text-xl font-bold text-honey">
        +{reward.coins} coins
      </span>
      <Button
        size="sm"
        variant="secondary"
        className="h-9 border-night-line bg-night-soft text-linen hover:bg-night-soft/70"
        onClick={() => store.startBreak(5)}
      >
        5-minute break
      </Button>
      <Button size="sm" className="h-9" onClick={() => store.dismiss()}>
        Start another
      </Button>
    </div>
  );
}

function HudExpired() {
  const store = useTimerStore();
  return (
    <div className="flex items-center gap-4">
      <span className="text-sm text-linen/75">
        That one went cold — no coins this time.
      </span>
      <Button size="sm" className="h-9" onClick={() => store.dismiss()}>
        Back to work
      </Button>
    </div>
  );
}

function HudBreak() {
  const store = useTimerStore();
  const remaining = Math.max(0, store.breakRemainingSeconds());
  return (
    <div className="flex items-center gap-4">
      <span className="text-sm font-semibold text-moss">Break</span>
      <span className="font-mono text-2xl font-medium text-linen tabular-nums">
        {formatClock(remaining)}
      </span>
      <Button
        size="sm"
        variant="secondary"
        className="h-9 border-night-line bg-night-soft text-linen hover:bg-night-soft/70"
        onClick={() => store.dismiss()}
      >
        Back to it
      </Button>
    </div>
  );
}
