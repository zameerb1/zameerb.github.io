"use client";

/**
 * Minimal client error reporting: batches nothing, just fires a beacon to
 * our own endpoint (which lands in server logs — visible in Vercel).
 * Capped per page load so an error loop can't flood anyone.
 * TODO(post-launch): swap the endpoint for a real Sentry DSN if the
 * product owner wants full traces — needs their account.
 */

let reported = 0;
const MAX_REPORTS_PER_LOAD = 5;

export function reportClientError(error: unknown, context?: string): void {
  if (typeof window === "undefined") return;
  if (reported >= MAX_REPORTS_PER_LOAD) return;
  reported++;

  const payload = JSON.stringify({
    message:
      error instanceof Error ? error.message : String(error).slice(0, 500),
    stack: error instanceof Error ? error.stack?.slice(0, 2000) : undefined,
    context,
    url: window.location.pathname,
    ua: navigator.userAgent,
  });

  try {
    if (!navigator.sendBeacon?.("/api/client-errors", payload)) {
      void fetch("/api/client-errors", {
        method: "POST",
        body: payload,
        keepalive: true,
      });
    }
  } catch {
    // Reporting must never throw.
  }
}

let listenersInstalled = false;

/** Installed once from the root layout. */
export function installErrorListeners(): void {
  if (listenersInstalled || typeof window === "undefined") return;
  listenersInstalled = true;
  window.addEventListener("error", (event) => {
    reportClientError(event.error ?? event.message, "window.onerror");
  });
  window.addEventListener("unhandledrejection", (event) => {
    reportClientError(event.reason, "unhandledrejection");
  });
}
