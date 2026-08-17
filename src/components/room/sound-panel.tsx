"use client";

import { useState } from "react";
import { LAYERS } from "@/lib/audio/engine";
import { useAudioStore } from "@/lib/audio/store";
import { cn } from "@/lib/utils";

/**
 * Speaker toggle + mixer. Everything is off until the user opts in; the
 * mix (but not the on switch) is remembered between visits.
 */
export function SoundPanel() {
  const [open, setOpen] = useState(false);
  const { enabled, volumes, toggle, setVolume } = useAudioStore();

  return (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Sound settings${enabled ? " (sound on)" : " (sound off)"}`}
        className={cn(
          "flex items-center gap-2 rounded-full border border-night-line bg-night/85 px-3.5 py-2 text-sm font-semibold backdrop-blur-sm transition-colors",
          enabled ? "text-honey" : "text-linen/75 hover:text-linen",
        )}
      >
        <SpeakerGlyph muted={!enabled} />
        Sound
      </button>

      {open ? (
        <div className="absolute top-12 right-0 w-64 rounded-(--radius-card) border border-night-line bg-night/95 p-4 shadow-lift backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-linen">Ambience</span>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => void toggle()}
              className={cn(
                "relative h-6 w-11 cursor-pointer rounded-full transition-colors",
                enabled ? "bg-honey" : "bg-night-line",
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 size-5 rounded-full bg-linen transition-transform",
                  enabled ? "translate-x-5.5" : "translate-x-0.5",
                )}
              />
              <span className="sr-only">
                {enabled ? "Turn sound off" : "Turn sound on"}
              </span>
            </button>
          </div>

          <div
            className={cn(
              "mt-3 space-y-3",
              !enabled && "pointer-events-none opacity-40",
            )}
          >
            {LAYERS.map((layer) => (
              <label key={layer.id} className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-semibold text-linen/70">
                  {layer.label}
                  <span className="tabular-nums">
                    {Math.round((volumes[layer.id] ?? 0) * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round((volumes[layer.id] ?? 0) * 100)}
                  onChange={(e) =>
                    setVolume(layer.id, Number(e.target.value) / 100)
                  }
                  className="w-full accent-(--color-honey)"
                />
              </label>
            ))}
          </div>

          <p className="mt-3 text-[11px] leading-snug text-linen/45">
            Synthesized live — no loops, no seams. Off by default every visit.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function SpeakerGlyph({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
      <path d="M3 7.5v5h3l4 3.5v-12L6 7.5H3Z" className="fill-current" />
      {muted ? (
        <path
          d="m13 8 4 4m0-4-4 4"
          className="stroke-current"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          d="M13 7c1.5 1.8 1.5 4.2 0 6M15 5.5c2.4 2.7 2.4 6.3 0 9"
          className="stroke-current"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />
      )}
    </svg>
  );
}
