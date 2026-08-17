"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Room2D } from "./room-2d";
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
import type { RoomKind } from "./scene/environment";

const SMALL_SCREEN_QUERY = "(max-width: 640px)";

function useIsSmallScreen() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(SMALL_SCREEN_QUERY);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(SMALL_SCREEN_QUERY).matches,
    () => false,
  );
}

// The 3D bundle only loads on room routes, and only in the browser.
const RoomCanvas = dynamic(() => import("./room-canvas"), {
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
  roomId = "cafe:main",
  kind = "cafe",
  title = "The Café",
  showInvite = false,
}: {
  handle: string;
  initialConfig?: AvatarConfig;
  /** Realtime room id (Durable Object name). */
  roomId?: string;
  kind?: RoomKind;
  title?: string;
  /** Show a copy-invite-link button (private rooms). */
  showInvite?: boolean;
}) {
  const status = useRoomStore((s) => s.status);
  const occupantCount = useRoomStore((s) => s.occupants.length);
  const [selfConfig, setSelfConfig] = useState<AvatarConfig>(initialConfig);
  const isSmallScreen = useIsSmallScreen();

  useEffect(() => {
    useRoomStore.getState().connect(roomId);
    return () => useRoomStore.getState().disconnect();
  }, [roomId]);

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
      {isSmallScreen ? (
        <Room2D handle={handle} selfConfig={selfConfig} />
      ) : (
        <RoomCanvas kind={kind} handle={handle} selfConfig={selfConfig} />
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <Link
          href="/dashboard"
          className="pointer-events-auto rounded-full border border-night-line bg-night/85 px-4 py-2 text-sm font-semibold text-linen/85 backdrop-blur-sm transition-colors hover:text-linen"
        >
          ← Leave
        </Link>
        <div className="pointer-events-auto flex items-center gap-2">
          <span className="hidden sm:block">
            <MiniModeButton />
          </span>
          <SoundPanel />
          <PresenceChip status={status} count={occupantCount} />
          {showInvite ? <InviteButton /> : null}
          <span className="hidden rounded-full border border-night-line bg-night/85 px-4 py-2 text-sm font-semibold text-linen/85 backdrop-blur-sm sm:block">
            {title}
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
              This room holds ten. Try again in a little while — sessions end
              all the time.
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

function InviteButton() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(window.location.href).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        });
      }}
      className="cursor-pointer rounded-full border border-honey/60 bg-night/85 px-4 py-2 text-sm font-semibold text-honey backdrop-blur-sm transition-colors hover:bg-night"
    >
      {copied ? "Link copied!" : "Copy invite link"}
    </button>
  );
}
