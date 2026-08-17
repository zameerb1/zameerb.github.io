import Link from "next/link";
import { redirect } from "next/navigation";
import { WellMark } from "@/components/well-mark";
import { getCurrentProfile } from "@/lib/data/profile";
import { isSupabaseConfigured } from "@/lib/env";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) redirect("/login");

  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-sand/60 bg-linen/80 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <WellMark className="size-8" />
              <span className="font-display text-xl font-bold tracking-tight">
                Deepwell
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm font-semibold">
              <Link
                href="/dashboard"
                className="rounded-full px-3 py-1.5 text-cocoa transition-colors hover:bg-parchment hover:text-espresso"
              >
                Desk
              </Link>
              <Link
                href="/shop"
                className="rounded-full px-3 py-1.5 text-cocoa transition-colors hover:bg-parchment hover:text-espresso"
              >
                Shop
              </Link>
              <Link
                href="/friends"
                className="rounded-full px-3 py-1.5 text-cocoa transition-colors hover:bg-parchment hover:text-espresso"
              >
                Friends
              </Link>
              <Link
                href="/stats"
                className="rounded-full px-3 py-1.5 text-cocoa transition-colors hover:bg-parchment hover:text-espresso"
              >
                Stats
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <span
              className="flex items-center gap-1.5 rounded-full bg-parchment px-3.5 py-1.5 text-sm font-semibold text-espresso"
              title="Your coins"
            >
              <CoinGlyph />
              <span className="tabular-nums">{profile.coins}</span>
              <span className="sr-only">coins</span>
            </span>
            <span className="hidden text-sm font-semibold text-cocoa sm:inline">
              @{profile.handle}
            </span>
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="cursor-pointer rounded-full px-3 py-1.5 text-sm font-semibold text-cocoa-mild transition-colors hover:bg-parchment hover:text-espresso"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        {children}
      </main>
    </div>
  );
}

function CoinGlyph() {
  return (
    <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
      <circle cx="10" cy="10" r="9" className="fill-honey" />
      <circle
        cx="10"
        cy="10"
        r="6"
        className="fill-none stroke-honey-deep"
        strokeWidth="1.5"
      />
    </svg>
  );
}
