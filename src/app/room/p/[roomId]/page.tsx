import { notFound, redirect } from "next/navigation";
import { RoomShell } from "@/components/room/room-shell";
import { parseAvatarConfig } from "@/lib/cosmetics";
import { getCurrentProfile } from "@/lib/data/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Private room" };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function PrivateRoomPage(
  props: PageProps<"/room/p/[roomId]">,
) {
  const { roomId } = await props.params;
  if (!UUID_RE.test(roomId)) notFound();

  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  if (!supabase) redirect("/login");
  const { data: room } = await supabase.rpc("get_room", {
    p_room_id: roomId,
  });
  if (!room?.id) notFound();

  return (
    <RoomShell
      handle={profile.handle}
      initialConfig={parseAvatarConfig(profile.avatar_config)}
      roomId={`private:${room.id}`}
      kind={room.kind}
      title={room.kind === "library" ? "Private library" : "Private café"}
      showInvite
    />
  );
}
