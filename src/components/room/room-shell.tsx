"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { RoomHud } from "./room-hud";

// The 3D bundle only loads on room routes, and only in the browser.
const CafeCanvas = dynamic(() => import("./cafe-canvas"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <p className="text-sm text-linen/60">Setting the tables…</p>
    </div>
  ),
});

export function RoomShell({ handle }: { handle: string }) {
  return (
    <div className="fixed inset-0 overflow-hidden bg-night">
      <CafeCanvas handle={handle} />

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
        <Link
          href="/dashboard"
          className="pointer-events-auto rounded-full border border-night-line bg-night/85 px-4 py-2 text-sm font-semibold text-linen/85 backdrop-blur-sm transition-colors hover:text-linen"
        >
          ← Leave the café
        </Link>
        <span className="rounded-full border border-night-line bg-night/85 px-4 py-2 text-sm font-semibold text-linen/85 backdrop-blur-sm">
          The Café
        </span>
      </div>

      <RoomHud />
    </div>
  );
}
