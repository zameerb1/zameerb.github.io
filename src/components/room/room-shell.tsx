"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { RoomHud } from "./room-hud";
import { SoundPanel } from "./sound-panel";
import { MiniModeButton } from "@/components/timer/mini-mode";
import { parseAvatarConfig, type AvatarConfig } from "@/lib/room/protocol";
import {
  sendAvatarConfig,
  useRoomStore,
  type RoomStatus,
} from "@/lib/room/store";
import { createClient } from "@/lib/supabase/client";

/** The public café room until private rooms arrive in M6. */
const CAFE_ROOM_ID = "cafe:main";

// The 3D bundle only loads on room routes, and only in the browser.
const CafeCanvas = dynamic(() => import("./cafe-canvas"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <p className="text-sm text-linen/60">Setting the tables…</p>
    </div>
  ),
});

export function RoomShell({
  handle,
  initialConfig = {},
}: {
  handle: string;
  initialConfig?: AvatarConfig;
}) {
  const status = useRoomStore((s) => s.status);
  const occupantCount = useRoomStore((s) => s.occupants.length);
  const [selfConfig, setSelfConfig] = useState<AvatarConfig>(initialConfig);

  useEffect(() => {
    useRoomStore.getState().connect(CAFE_ROOM_ID);
    return () => useRoomStore.getState().disconnect();
  }, []);

  // Coming back to this tab? Re-read our look — a purchase may have
  // happened in the shop tab meanwhile — and tell the room.
  useEffect(() => {
    async function refresh() {
      const supabase = createClient();
      if (!supabase) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("profiles")
        .select("avatar_config")
        .eq("id", user.id)
        .single();
      if (data) {
        const config = parseAvatarConfig(data.avatar_config);
        setSelfConfig(config);
        sendAvatarConfig(config);
      }
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      <CafeCanvas handle={handle} selfConfig={selfConfig} />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <Link
          href="/dashboard"
          className="pointer-events-auto rounded-full border border-night-line bg-night/85 px-4 py-2 text-sm font-semibold text-linen/85 backdrop-blur-sm transition-colors hover:text-linen"
        >
          ← Leave the café
        </Link>
        <div className="pointer-events-auto flex items-center gap-2">
          <MiniModeButton />
          <SoundPanel />
          <PresenceChip status={status} count={occupantCount} />
          <span className="rounded-full border border-night-line bg-night/85 px-4 py-2 text-sm font-semibold text-linen/85 backdrop-blur-sm">
            The Café
          </span>
        </div>
      </div>

      {status === "full" ? (
        <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-6">
          <div className="rounded-(--radius-plate) border border-night-line bg-night/95 px-8 py-6 text-center shadow-lift">
            <p className="font-display text-xl font-bold text-linen">
              Every seat is taken
            </p>
            <p className="mt-1.5 text-sm text-linen/65">
              The café holds ten. Try again in a little while — sessions end all
              the time.
            </p>
          </div>
        </div>
      ) : null}

      <RoomHud />
    </div>
  );
}

function PresenceChip({
  status,
  count,
}: {
  status: RoomStatus;
  count: number;
}) {
  if (status === "disabled") return null;

  const label =
    status === "connected"
      ? `${count} ${count === 1 ? "person" : "people"} here`
      : status === "connecting"
        ? "Joining…"
        : status === "reconnecting"
          ? "Reconnecting…"
          : status === "full"
            ? "Room full"
            : "Presence offline";

  return (
    <span className="flex items-center gap-2 rounded-full border border-night-line bg-night/85 px-3.5 py-2 text-xs font-semibold text-linen/75 backdrop-blur-sm">
      <span
        className={
          status === "connected"
            ? "size-2 rounded-full bg-moss"
            : "size-2 animate-pulse rounded-full bg-honey motion-reduce:animate-none"
        }
      />
      {label}
    </span>
  );
}
