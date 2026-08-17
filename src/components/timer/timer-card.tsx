"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { WellMark } from "@/components/well-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DURATION_PRESETS_MINUTES } from "@/lib/economy";
import { useTimerStore } from "@/lib/timer/store";
import { formatClock, formatDuration } from "@/lib/time";
import { cn } from "@/lib/utils";

export function TimerCard() {
  const store = useTimerStore();
  const router = useRouter();
  const [, setNow] = useState(0);
  const prevPhase = useRef(store.phase);

  // Drive the clock display + auto-completion at 4Hz.
  useEffect(() => {
    void store.hydrate();
    const interval = setInterval(() => {
      useTimerStore.getState().tick();
      setNow(Date.now());
    }, 250);

    const rehydrate = () => {
      if (document.visibilityState === "visible") {
        void useTimerStore.getState().hydrate();
      }
    };
    document.addEventListener("visibilitychange", rehydrate);
    window.addEventListener("online", rehydrate);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", rehydrate);
      window.removeEventListener("online", rehydrate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When a session pays out, refresh server components (header coins, stats).
  useEffect(() => {
    if (prevPhase.current !== store.phase && store.phase === "celebrated") {
      router.refresh();
    }
    prevPhase.current = store.phase;
  }, [store.phase, router]);

  const inSession = store.phase === "running" || store.phase === "completing";

  return (
    <section
      aria-label="Focus timer"
      className={cn(
        "rounded-(--radius-plate) border p-8 shadow-lift transition-colors duration-500",
        inSession
          ? "border-night-line bg-night text-linen"
          : "border-sand/60 bg-white/60 backdrop-blur-sm",
      )}
    >
      {store.phase === "loading" && (
        <p className="py-16 text-center text-cocoa-mild">Pulling up a chair…</p>
      )}
      {store.phase === "idle" && <StartForm />}
      {inSession && <RunningView />}
      {store.phase === "celebrated" && <CelebrationView />}
      {store.phase === "expired" && <ExpiredView />}
      {store.phase === "break" && <BreakView />}
    </section>
  );
}

function StartForm() {
  const { start, error } = useTimerStore();
  const [minutes, setMinutes] = useState<number>(50);
  const [customMinutes, setCustomMinutes] = useState("");
  const [useCustom, setUseCustom] = useState(false);
  const [taskLabel, setTaskLabel] = useState("");
  const [starting, setStarting] = useState(false);

  const chosenMinutes = useCustom
    ? Math.min(240, Math.max(1, Number(customMinutes) || 0))
    : minutes;
  const valid = useCustom ? Number(customMinutes) >= 1 : true;

  async function handleStart(event: React.FormEvent) {
    event.preventDefault();
    setStarting(true);
    await start(chosenMinutes * 60, taskLabel.trim());
    setStarting(false);
  }

  return (
    <form onSubmit={handleStart}>
      <h2 className="font-display text-2xl font-bold">Start a session</h2>
      <p className="mt-1 text-cocoa">
        Name the work, pick a length, and settle in.
      </p>

      <label htmlFor="task-label" className="sr-only">
        What are you working on?
      </label>
      <Input
        id="task-label"
        className="mt-5"
        placeholder="What are you working on?"
        maxLength={80}
        value={taskLabel}
        onChange={(e) => setTaskLabel(e.target.value)}
      />

      <fieldset className="mt-4">
        <legend className="sr-only">Session length</legend>
        <div className="flex flex-wrap items-center gap-2">
          {DURATION_PRESETS_MINUTES.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setMinutes(preset);
                setUseCustom(false);
              }}
              aria-pressed={!useCustom && minutes === preset}
              className={cn(
                "h-11 cursor-pointer rounded-full border-2 px-5 font-semibold transition-colors",
                !useCustom && minutes === preset
                  ? "border-honey bg-honey text-espresso"
                  : "border-sand bg-white/60 text-cocoa hover:border-honey",
              )}
            >
              {preset} min
            </button>
          ))}
          <div
            className={cn(
              "flex h-11 items-center gap-1.5 rounded-full border-2 px-4 transition-colors",
              useCustom
                ? "border-honey bg-honey/15"
                : "border-sand bg-white/60",
            )}
          >
            <label
              htmlFor="custom-minutes"
              className="text-sm font-semibold text-cocoa"
            >
              Custom
            </label>
            <input
              id="custom-minutes"
              type="number"
              min={1}
              max={240}
              placeholder="35"
              value={customMinutes}
              onFocus={() => setUseCustom(true)}
              onChange={(e) => {
                setCustomMinutes(e.target.value);
                setUseCustom(true);
              }}
              className="w-14 bg-transparent text-center font-semibold text-espresso focus:outline-none"
            />
            <span className="text-sm text-cocoa-mild">min</span>
          </div>
        </div>
      </fieldset>

      {error ? (
        <p role="alert" className="mt-3 text-sm text-clay">
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        className="mt-6 w-full"
        disabled={starting || !valid}
      >
        {starting
          ? "Taking a seat…"
          : `Start ${chosenMinutes} minute${chosenMinutes === 1 ? "" : "s"}`}
      </Button>
    </form>
  );
}

function RunningView() {
  const store = useTimerStore();
  const [confirmingGiveUp, setConfirmingGiveUp] = useState(false);

  const session = store.session;
  if (!session) return null;

  const remaining = Math.max(0, store.remainingSeconds());
  const progress = remaining / session.plannedSeconds;
  const endsAt = new Date(session.startedAtMs + session.plannedSeconds * 1000);
  const minutesLeft = Math.max(1, Math.ceil(remaining / 60));

  return (
    <div className="flex flex-col items-center text-center">
      <WellMark className="size-44" progress={progress} steam />

      <div
        role="timer"
        aria-label={`${minutesLeft} minute${minutesLeft === 1 ? "" : "s"} left`}
        className="mt-5"
      >
        <span
          aria-hidden="true"
          className="font-mono text-6xl font-medium text-lamplight tabular-nums"
        >
          {formatClock(remaining)}
        </span>
      </div>

      {session.taskLabel ? (
        <p className="mt-3 max-w-xs truncate rounded-full bg-night-soft px-4 py-1.5 text-sm text-linen/85">
          {session.taskLabel}
        </p>
      ) : null}

      <p className="mt-3 text-sm text-linen/55">
        {formatDuration(session.plannedSeconds)} session · done around{" "}
        {endsAt.toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        })}
      </p>

      {store.phase === "completing" ? (
        <p className="mt-6 text-sm font-semibold text-moss">Settling up…</p>
      ) : confirmingGiveUp ? (
        <div className="mt-6 flex items-center gap-3">
          <span className="text-sm text-linen/70">
            Stop now and this session pays nothing.
          </span>
          <Button size="sm" onClick={() => setConfirmingGiveUp(false)}>
            Keep going
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => void store.abandon()}
          >
            Give up
          </Button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmingGiveUp(true)}
          className="mt-6 cursor-pointer text-sm font-semibold text-linen/45 underline-offset-2 hover:text-linen/80 hover:underline"
        >
          Give up
        </button>
      )}
    </div>
  );
}

function CelebrationView() {
  const store = useTimerStore();
  const reward = store.lastReward;
  if (!reward) return null;

  return (
    <div className="flex flex-col items-center py-4 text-center">
      <WellMark className="size-24" progress={1} />
      <p className="mt-5 font-display text-4xl font-bold text-honey-deep">
        +{reward.coins} coins
      </p>
      <p className="mt-2 text-cocoa">
        You focused for {formatDuration(reward.focusSeconds)}. Well earned.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={() => store.startBreak(5)}>
          Take a 5-minute break
        </Button>
        <Button onClick={() => store.dismiss()}>Start another session</Button>
      </div>
    </div>
  );
}

function ExpiredView() {
  const store = useTimerStore();
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <WellMark className="size-20" progress={0} />
      <h2 className="mt-5 font-display text-2xl font-bold">
        That one went cold
      </h2>
      <p className="mt-2 max-w-sm text-cocoa">
        The timer ended more than 15 minutes ago, so the session closed without
        coins. Pull up a fresh cup.
      </p>
      <Button className="mt-6" onClick={() => store.dismiss()}>
        Back to work
      </Button>
    </div>
  );
}

function BreakView() {
  const store = useTimerStore();
  const remaining = Math.max(0, store.breakRemainingSeconds());

  return (
    <div className="flex flex-col items-center py-6 text-center">
      <p className="font-display text-xl font-bold text-moss-deep">
        Break time
      </p>
      <span className="mt-3 font-mono text-5xl font-medium text-espresso tabular-nums">
        {formatClock(remaining)}
      </span>
      <p className="mt-2 text-sm text-cocoa-mild">
        Stretch, water, look out a window.
      </p>
      <Button
        variant="secondary"
        className="mt-6"
        onClick={() => store.dismiss()}
      >
        Back to it early
      </Button>
    </div>
  );
}
