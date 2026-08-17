"use client";

import { notFound } from "next/navigation";
import { ShopClient } from "@/components/shop/shop-client";
import { CATALOG_MIRROR } from "@/lib/cosmetics-catalog";

/**
 * Dev-only shop harness with a local catalog + pretend coins — no account
 * or database. 404s in production.
 */
export default function ShopDevPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <ShopClient
        catalog={CATALOG_MIRROR}
        initialCoins={250}
        initialOwned={["hat_beanie_moss", "top_honey"]}
        initialEquipped={{ hat: "hat_beanie_moss" }}
      />
    </main>
  );
}
