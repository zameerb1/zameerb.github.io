"use client";

import { formatClock } from "@/lib/time";
import { useTimerStore } from "./store";

/**
 * Tab-title + favicon countdown — the always-available mini mode. While a
 * session runs, the tab reads "24:31 · task — Deepwell" and the favicon
 * becomes a draining honey ring, so the timer stays visible from any tab.
 */

let refCount = 0;
let interval: ReturnType<typeof setInterval> | null = null;
let originalTitle: string | null = null;
let originalFavicon: string | null = null;

function faviconLink(): HTMLLinkElement {
  let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  return link;
}

function drawFavicon(progress: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // saucer + coffee
  ctx.fillStyle = "#f2e6d2";
  ctx.beginPath();
  ctx.arc(32, 32, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2f2219";
  ctx.beginPath();
  ctx.arc(32, 32, 25, 0, Math.PI * 2);
  ctx.fill();

  // remaining-time ring
  ctx.strokeStyle = "#e9a23b";
  ctx.lineWidth = 8;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(32, 32, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.stroke();

  return canvas.toDataURL("image/png");
}

function update() {
  const store = useTimerStore.getState();
  const running = store.phase === "running" || store.phase === "completing";

  if (running && store.session) {
    if (originalTitle === null) originalTitle = document.title;
    if (originalFavicon === null) {
      originalFavicon = faviconLink().href || "/favicon.ico";
    }
    const remaining = Math.max(0, store.remainingSeconds());
    const task = store.session.taskLabel;
    document.title = `${formatClock(remaining)}${task ? ` · ${task}` : ""} — Deepwell`;
    faviconLink().href = drawFavicon(
      store.session.plannedSeconds > 0
        ? remaining / store.session.plannedSeconds
        : 0,
    );
  } else if (originalTitle !== null) {
    document.title = originalTitle;
    if (originalFavicon !== null) faviconLink().href = originalFavicon;
    originalTitle = null;
    originalFavicon = null;
  }
}

/** Reference-counted: safe to call from every timer surface. */
export function acquireTitleTimer(): () => void {
  refCount++;
  if (refCount === 1) {
    interval = setInterval(update, 1000);
    update();
  }
  return () => {
    refCount--;
    if (refCount === 0 && interval) {
      clearInterval(interval);
      interval = null;
      update();
    }
  };
}
