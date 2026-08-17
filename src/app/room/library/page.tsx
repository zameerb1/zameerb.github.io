import { redirect } from "next/navigation";
import { RoomShell } from "@/components/room/room-shell";
import { parseAvatarConfig } from "@/lib/cosmetics";
import { getCurrentProfile } from "@/lib/data/profile";

export const metadata = { title: "The Library" };

export default async function LibraryRoomPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  return (
    <RoomShell
      handle={profile.handle}
      initialConfig={parseAvatarConfig(profile.avatar_config)}
      roomId="library:main"
      kind="library"
      title="The Library"
    />
  );
}
