"use client";

import { useEffect, useState } from "react";
import { useTimerStore } from "./store";

/**
 * Drives the timer wherever it's shown: hydrates from the server on mount,
 * ticks at 4Hz (auto-completion + clock re-render), and re-reconciles on
 * visibility/online changes. Safe to mount in multiple components.
 */
export function useTimerLifecycle() {
  const [, setNow] = useState(0);

  useEffect(() => {
    void useTimerStore.getState().hydrate();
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
  }, []);
}
