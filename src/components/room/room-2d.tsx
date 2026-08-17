"use client";

import { useEffect, useState } from "react";
import { AvatarPreview } from "@/components/shop/avatar-preview";
import { useRoomStore } from "@/lib/room/store";
import { useTimerStore } from "@/lib/timer/store";
import { formatClock } from "@/lib/time";
import type { AvatarConfig } from "@/lib/room/protocol";

/**
 * Small-screen room view: same presence, no 3D. Everyone appears as a
 * 2D bean card with their live timer. The brief explicitly trades the
 * canvas away on phones.
 */
export function Room2D({
  handle,
  selfConfig,
}: {
  handle: string;
  selfConfig: AvatarConfig;
}) {
  const occupants = useRoomStore((s) => s.occupants);
  const selfSeatId = useRoomStore((s) => s.selfSeatId);
  const status = useRoomStore((s) => s.status);
  const timerPhase = useTimerStore((s) => s.phase);
  const [, setNow] = useState(0);

  // Tick remote timers once a second.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const store = useTimerStore.getState();
  const online = status === "connected";

  const selfRemaining =
    timerPhase === "running" || timerPhase === "completing"
      ? Math.max(0, store.remainingSeconds())
      : null;

  return (
    <div className="absolute inset-0 overflow-y-auto px-4 pt-20 pb-36">
      <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
        <RoomCard
          handle={handle}
          config={selfConfig}
          remaining={selfRemaining}
          isSelf
        />
        {online
          ? occupants
              .filter((o) => o.seatId !== selfSeatId)
              .map((o) => {
                let remaining: number | null = null;
                if (o.session) {
                  const endMs =
                    Date.parse(o.session.startedAt) +
                    o.session.plannedSeconds * 1000;
                  remaining = Math.max(0, (endMs - store.serverNowMs()) / 1000);
                }
                return (
                  <RoomCard
                    key={o.userId}
                    handle={o.handle}
                    config={o.avatarConfig}
                    remaining={remaining}
                    taskLabel={o.session?.taskLabel}
                  />
                );
              })
          : null}
      </div>
      {online && occupants.length <= 1 ? (
        <p className="mt-6 text-center text-sm text-linen/50">
          Just you for now — the room fills up as people sit down.
        </p>
      ) : null}
      <p className="mt-8 text-center text-xs text-linen/35">
        The full 3D room is waiting on a bigger screen.
      </p>
    </div>
  );
}

function RoomCard({
  handle,
  config,
  remaining,
  taskLabel,
  isSelf = false,
}: {
  handle: string;
  config: AvatarConfig;
  remaining: number | null;
  taskLabel?: string;
  isSelf?: boolean;
}) {
  return (
    <div className="flex flex-col items-center rounded-(--radius-card) border border-night-line bg-night-soft/70 px-3 py-4 text-center">
      <AvatarPreview config={config} className="size-16" />
      <span className="mt-1 max-w-full truncate text-xs font-semibold text-linen/85">
        @{handle}
        {isSelf ? " (you)" : ""}
      </span>
      {remaining !== null ? (
        <span className="mt-1 font-mono text-sm font-semibold text-lamplight tabular-nums">
          {formatClock(remaining)}
        </span>
      ) : (
        <span className="mt-1 text-xs text-linen/40">settling in</span>
      )}
      {taskLabel ? (
        <span className="mt-0.5 max-w-full truncate text-[10px] text-linen/55">
          {taskLabel}
        </span>
      ) : null}
    </div>
  );
}
