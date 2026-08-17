"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AvatarPreview } from "./avatar-preview";
import { Button } from "@/components/ui/button";
import {
  AVATAR_SLOTS,
  SLOT_LABELS,
  type AvatarConfig,
  type AvatarSlot,
} from "@/lib/cosmetics";
import type { CosmeticRow } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const RARITY_STYLE: Record<CosmeticRow["rarity"], string> = {
  common: "bg-parchment text-cocoa",
  nice: "bg-moss/15 text-moss-deep",
  rare: "bg-honey/20 text-honey-deep",
};

type ShopClientProps = {
  catalog: CosmeticRow[];
  initialCoins: number;
  initialOwned: string[];
  initialEquipped: AvatarConfig;
};

export function ShopClient({
  catalog,
  initialCoins,
  initialOwned,
  initialEquipped,
}: ShopClientProps) {
  const router = useRouter();
  const [coins, setCoins] = useState(initialCoins);
  const [owned, setOwned] = useState(new Set(initialOwned));
  const [equipped, setEquipped] = useState<AvatarConfig>(initialEquipped);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function buy(item: CosmeticRow) {
    setBusy(item.id);
    setError(null);
    const supabase = createClient();
    if (!supabase) {
      // Dev harness: simulate locally.
      if (coins >= item.price_coins) {
        setCoins(coins - item.price_coins);
        setOwned(new Set([...owned, item.id]));
      } else {
        setError("Not enough coins yet — finish a session or two.");
      }
      setBusy(null);
      return;
    }
    const { data, error: rpcError } = await supabase.rpc("purchase_cosmetic", {
      p_cosmetic_id: item.id,
    });
    if (rpcError) {
      setError(
        rpcError.message === "not_enough_coins"
          ? "Not enough coins yet — finish a session or two."
          : "That purchase didn't go through. Try again.",
      );
    } else if (data) {
      setCoins(data.coins);
      setOwned(new Set([...owned, item.id]));
      router.refresh(); // header coin chip
    }
    setBusy(null);
  }

  async function setSlot(slot: AvatarSlot, slug: string | null) {
    const next: AvatarConfig = { ...equipped };
    if (slug === null) {
      delete next[slot];
    } else {
      next[slot] = slug;
    }
    setEquipped(next);
    setBusy(slug ?? `${slot}-off`);
    setError(null);

    const supabase = createClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { error: updateError } = await supabase
          .from("profiles")
          .update({ avatar_config: next })
          .eq("id", user.id);
        if (updateError) {
          setEquipped(equipped); // roll back
          setError("Couldn't equip that. Try again.");
        }
      }
    }
    setBusy(null);
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl font-bold">The shop</h1>
          <p className="mt-1.5 max-w-md text-cocoa">
            Every coin here was a minute of real focus. Spend them on looking
            wonderful while you work.
          </p>
          {error ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-clay">
              {error}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-center rounded-(--radius-card) border border-sand/60 bg-white/55 px-6 py-4 shadow-cozy">
          <AvatarPreview config={equipped} className="size-28" />
          <span className="mt-1 text-xs font-semibold text-cocoa-mild">
            You, currently
          </span>
        </div>
      </div>

      {AVATAR_SLOTS.map((slot) => {
        const items = catalog.filter((c) => c.slot === slot);
        if (items.length === 0) return null;
        return (
          <section key={slot} className="mt-10">
            <h2 className="font-display text-xl font-bold">
              {SLOT_LABELS[slot]}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {items.map((item) => {
                const isOwned = owned.has(item.id);
                const isEquipped = equipped[slot] === item.id;
                const canAfford = coins >= item.price_coins;
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "flex flex-col items-center rounded-(--radius-card) border bg-white/55 p-4 text-center shadow-cozy transition-all",
                      isEquipped
                        ? "border-honey shadow-(--shadow-glow)"
                        : "border-sand/60",
                    )}
                  >
                    <AvatarPreview config={{ [slot]: item.id }} />
                    <p className="mt-1 font-display text-base font-bold">
                      {item.name}
                    </p>
                    <span
                      className={cn(
                        "mt-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase",
                        RARITY_STYLE[item.rarity],
                      )}
                    >
                      {item.rarity}
                    </span>

                    <div className="mt-3 w-full">
                      {!isOwned ? (
                        <Button
                          size="sm"
                          className="w-full"
                          disabled={busy !== null || !canAfford}
                          onClick={() => void buy(item)}
                          title={
                            canAfford
                              ? undefined
                              : `You need ${item.price_coins - coins} more coins`
                          }
                        >
                          {busy === item.id
                            ? "Buying…"
                            : `Buy · ${item.price_coins}`}
                        </Button>
                      ) : isEquipped ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full"
                          disabled={busy !== null}
                          onClick={() => void setSlot(slot, null)}
                        >
                          Take off
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full"
                          disabled={busy !== null}
                          onClick={() => void setSlot(slot, item.id)}
                        >
                          Wear it
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
