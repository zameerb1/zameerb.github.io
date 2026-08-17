import { redirect } from "next/navigation";
import { ShopClient } from "@/components/shop/shop-client";
import { parseAvatarConfig } from "@/lib/cosmetics";
import { getCurrentProfile } from "@/lib/data/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Shop" };

export default async function ShopPage() {
  const supabase = await createClient();
  const profile = await getCurrentProfile();
  if (!supabase || !profile) redirect("/login");

  const [{ data: catalog }, { data: unlocks }] = await Promise.all([
    supabase.from("cosmetics").select("*").order("slot").order("sort"),
    supabase.from("unlocks").select("cosmetic_id"),
  ]);

  return (
    <ShopClient
      catalog={catalog ?? []}
      initialCoins={profile.coins}
      initialOwned={(unlocks ?? []).map((u) => u.cosmetic_id)}
      initialEquipped={parseAvatarConfig(profile.avatar_config)}
    />
  );
}
