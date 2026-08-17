import { redirect } from "next/navigation";
import {
  FriendsClient,
  type FriendEntry,
  type RequestEntry,
} from "@/components/friends/friends-client";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Friends" };

export default async function FriendsPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/login");

  const { data } = await supabase.rpc("friends_overview");
  const overview = (data ?? {}) as {
    friends?: FriendEntry[];
    incoming?: RequestEntry[];
    outgoing?: RequestEntry[];
  };

  return (
    <FriendsClient
      friends={overview.friends ?? []}
      incoming={overview.incoming ?? []}
      outgoing={overview.outgoing ?? []}
    />
  );
}
