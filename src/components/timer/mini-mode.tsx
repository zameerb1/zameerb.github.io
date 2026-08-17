"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useTimerStore } from "@/lib/timer/store";
import { formatClock } from "@/lib/time";
import { cn } from "@/lib/utils";

const PIP_CSS = `
  :root { color-scheme: dark; }
  body {
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 100vh;
    background: #211913;
    color: #faf3e9;
    font-family: ui-sans-serif, system-ui, sans-serif;
    user-select: none;
  }
  .clock {
    font-family: ui-monospace, monospace;
    font-variant-numeric: tabular-nums;
    font-size: 44px;
    font-weight: 600;
    color: #ffd9a0;
    line-height: 1;
  }
  .task {
    max-width: 90%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 13px;
    color: rgb(250 243 233 / 0.65);
  }
  .idle { font-size: 15px; color: rgb(250 243 233 / 0.6); }
  .done { font-size: 20px; font-weight: 700; color: #e9a23b; }
`;

/**
 * "Pop out timer" via Document Picture-in-Picture: a small always-on-top
 * window with the live clock. Browsers without the API rely on the
 * tab-title + favicon countdown instead (always active), so the button
 * simply doesn't render there.
 */
export function MiniModeButton({ dark = true }: { dark?: boolean }) {
  const supported = useSyncExternalStore(
    () => () => {},
    () => "documentPictureInPicture" in window,
    () => false,
  );
  const [pipWindow, setPipWindow] = useState<Window | null>(null);

  useEffect(() => {
    return () => pipWindow?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!supported) return null;

  async function open() {
    if (pipWindow) {
      pipWindow.close();
      setPipWindow(null);
      return;
    }
    const w = await window.documentPictureInPicture!.requestWindow({
      width: 300,
      height: 150,
    });
    const style = w.document.createElement("style");
    style.textContent = PIP_CSS;
    w.document.head.appendChild(style);
    w.document.title = "Deepwell timer";
    w.addEventListener("pagehide", () => setPipWindow(null));
    setPipWindow(w);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void open()}
        className={cn(
          "cursor-pointer rounded-full border px-3.5 py-2 text-xs font-semibold backdrop-blur-sm transition-colors",
          dark
            ? "border-night-line bg-night/85 text-linen/75 hover:text-linen"
            : "border-sand bg-white/60 text-cocoa hover:border-honey hover:text-espresso",
        )}
      >
        {pipWindow ? "Close pop-out" : "Pop out timer"}
      </button>
      {pipWindow ? createPortal(<PipContent />, pipWindow.document.body) : null}
    </>
  );
}

function PipContent() {
  const store = useTimerStore();
  const [, setNow] = useState(0);

  // The PiP window keeps its own second tick; the opener tab may be
  // hidden (that's the whole point) and thus throttled.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (store.phase === "running" || store.phase === "completing") {
    const remaining = Math.max(0, store.remainingSeconds());
    return (
      <>
        <span className="clock">{formatClock(remaining)}</span>
        {store.session?.taskLabel ? (
          <span className="task">{store.session.taskLabel}</span>
        ) : null}
      </>
    );
  }
  if (store.phase === "celebrated" && store.lastReward) {
    return <span className="done">+{store.lastReward.coins} coins</span>;
  }
  if (store.phase === "break") {
    return (
      <>
        <span className="clock">
          {formatClock(Math.max(0, store.breakRemainingSeconds()))}
        </span>
        <span className="task">break</span>
      </>
    );
  }
  return <span className="idle">No session running</span>;
}
