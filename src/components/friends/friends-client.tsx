"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export type FriendEntry = {
  id: string;
  handle: string;
  display_name: string;
  streak_days: number;
  focusing: boolean;
};

export type RequestEntry = {
  id: string;
  handle: string;
  display_name: string;
};

type FriendsClientProps = {
  friends: FriendEntry[];
  incoming: RequestEntry[];
  outgoing: RequestEntry[];
};

const REQUEST_ERRORS: Record<string, string> = {
  no_such_handle: "No one goes by that handle.",
  thats_you: "That's you — you're already great company.",
  already_friends: "You're already friends.",
};

export function FriendsClient({
  friends,
  incoming,
  outgoing,
}: FriendsClientProps) {
  const router = useRouter();
  const [handle, setHandle] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendRequest(event: React.FormEvent) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase || !handle.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const { data, error: rpcError } = await supabase.rpc("request_friend", {
      p_handle: handle.trim().replace(/^@/, ""),
    });
    if (rpcError) {
      setError(REQUEST_ERRORS[rpcError.message] ?? "That didn't go through.");
    } else {
      setNotice(
        data === "accepted"
          ? "They'd already asked you — you're friends now!"
          : "Request sent.",
      );
      setHandle("");
      router.refresh();
    }
    setBusy(false);
  }

  async function respond(userId: string, accept: boolean) {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.rpc("respond_friend", {
      p_user_id: userId,
      p_accept: accept,
    });
    router.refresh();
  }

  async function remove(userId: string) {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.rpc("remove_friend", { p_other: userId });
    router.refresh();
  }

  async function openPrivateRoom(kind: "cafe" | "library") {
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const { data } = await supabase.rpc("create_private_room", {
      p_kind: kind,
    });
    setBusy(false);
    if (data?.id) router.push(`/room/p/${data.id}`);
  }

  return (
    <div>
      <h1 className="font-display text-3xl font-bold">Friends</h1>
      <p className="mt-1.5 max-w-md text-cocoa">
        Quiet company is better with people you know.
      </p>

      <Card className="mt-6">
        <form
          onSubmit={sendRequest}
          className="flex flex-wrap items-center gap-3"
        >
          <label htmlFor="friend-handle" className="sr-only">
            Friend&apos;s handle
          </label>
          <Input
            id="friend-handle"
            className="w-64"
            placeholder="@their_handle"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
          />
          <Button type="submit" disabled={busy || !handle.trim()}>
            Send request
          </Button>
          {notice ? (
            <span className="text-sm font-semibold text-moss-deep">
              {notice}
            </span>
          ) : null}
          {error ? (
            <span role="alert" className="text-sm font-semibold text-clay">
              {error}
            </span>
          ) : null}
        </form>
      </Card>

      {incoming.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold">
            Wants to sit with you
          </h2>
          <div className="mt-3 space-y-2">
            {incoming.map((request) => (
              <Card
                key={request.id}
                className="flex items-center justify-between gap-4 py-4"
              >
                <span>
                  <span className="font-semibold">
                    {request.display_name || `@${request.handle}`}
                  </span>{" "}
                  <span className="text-cocoa-mild">@{request.handle}</span>
                </span>
                <span className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => void respond(request.id, true)}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void respond(request.id, false)}
                  >
                    Decline
                  </Button>
                </span>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Your people</h2>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => void openPrivateRoom("cafe")}
            >
              Open a private café
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => void openPrivateRoom("library")}
            >
              Open a private library
            </Button>
          </div>
        </div>
        <p className="mt-1 text-sm text-cocoa-mild">
          Private rooms are invite-by-link — open one and copy the link from
          inside.
        </p>

        {friends.length === 0 ? (
          <Card className="mt-4 py-8 text-center text-cocoa">
            No friends yet. Ask for a handle and send the first request.
          </Card>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {friends.map((friend) => (
              <Card
                key={friend.id}
                className="flex items-center justify-between gap-3 py-4"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "size-2.5 rounded-full",
                      friend.focusing ? "bg-moss" : "bg-sand",
                    )}
                    title={friend.focusing ? "Focusing right now" : "Away"}
                  />
                  <span>
                    <span className="block font-semibold">
                      {friend.display_name || `@${friend.handle}`}
                    </span>
                    <span className="text-sm text-cocoa-mild">
                      @{friend.handle}
                      {friend.focusing ? " · focusing now" : ""}
                      {friend.streak_days > 0
                        ? ` · ${friend.streak_days}-day streak`
                        : ""}
                    </span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void remove(friend.id)}
                  className="cursor-pointer text-xs font-semibold text-cocoa-mild hover:text-clay"
                >
                  Remove
                </button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {outgoing.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-display text-xl font-bold">Waiting on</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {outgoing.map((request) => (
              <span
                key={request.id}
                className="rounded-full bg-parchment px-3.5 py-1.5 text-sm text-cocoa"
              >
                @{request.handle}
                <button
                  type="button"
                  onClick={() => void remove(request.id)}
                  className="ml-2 cursor-pointer font-semibold text-cocoa-mild hover:text-clay"
                  aria-label={`Cancel request to ${request.handle}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
