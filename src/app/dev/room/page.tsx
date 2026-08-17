"use client";

import { notFound, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { RoomShell } from "@/components/room/room-shell";
import { parseAvatarConfig } from "@/lib/cosmetics";

/**
 * Dev-only visual harness for the café scene — no account or database
 * needed. Cosmetics previewable via query params, e.g.
 * /dev/room?hat=hat_crown&top=top_plum&desk=desk_succulent
 * Not linked from anywhere; 404s in production.
 */
export default function RoomDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Suspense>
      <RoomDevInner />
    </Suspense>
  );
}

function RoomDevInner() {
  const params = useSearchParams();
  const config = parseAvatarConfig(Object.fromEntries(params.entries()));
  const kind = params.get("kind") === "library" ? "library" : "cafe";
  return (
    <RoomShell
      handle="dev_preview"
      initialConfig={config}
      kind={kind}
      roomId={`${kind}:main`}
      title={kind === "library" ? "The Library" : "The Café"}
    />
  );
}
