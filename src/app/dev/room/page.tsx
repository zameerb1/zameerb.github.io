"use client";

import { notFound } from "next/navigation";
import { RoomShell } from "@/components/room/room-shell";

/**
 * Dev-only visual harness for the café scene — no account or database
 * needed. Not linked from anywhere; 404s in production.
 */
export default function RoomDevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <RoomShell handle="dev_preview" />;
}
