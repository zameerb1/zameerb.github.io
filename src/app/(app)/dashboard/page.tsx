import Link from "next/link";
import { Card } from "@/components/ui/card";
import { TimerCard } from "@/components/timer/timer-card";
import { WelcomeTour } from "@/components/onboarding/welcome-tour";
import { getCurrentProfile } from "@/lib/data/profile";
import { formatDuration } from "@/lib/time";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const profile = await getCurrentProfile();
  if (!profile) return null; // layout already redirects

  const name = profile.display_name || `@${profile.handle}`;

  return (
    <div>
      <WelcomeTour />
      <h1 className="font-display text-3xl font-bold">Welcome back, {name}.</h1>
      <p className="mt-1.5 text-cocoa">Your desk is where you left it.</p>

      <div className="mt-8">
        <TimerCard />
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        <Card>
          <p className="text-sm font-semibold text-cocoa-mild">Focus so far</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">
            {formatDuration(profile.total_focus_seconds)}
          </p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-cocoa-mild">Streak</p>
          <p className="mt-1 font-display text-3xl font-bold tabular-nums">
            {profile.streak_days}
            <span className="ml-1.5 text-base font-semibold text-cocoa">
              {profile.streak_days === 1 ? "day" : "days"}
            </span>
          </p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-cocoa-mild">Coins</p>
          <p className="mt-1 font-display text-3xl font-bold text-honey-deep tabular-nums">
            {profile.coins}
          </p>
        </Card>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold">Rooms</h2>
        <p className="mt-1 text-cocoa">Pick a spot and start a session.</p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <Link
            href="/room/cafe"
            className="group rounded-(--radius-card) border border-sand/60 bg-night p-6 shadow-cozy transition-all duration-200 ease-(--ease-spring) hover:-translate-y-0.5 hover:shadow-lift"
          >
            <h3 className="font-display text-xl font-bold text-linen">
              The Café
            </h3>
            <p className="mt-1.5 leading-relaxed text-linen/65">
              Warm light, low chatter, room for ten. Your timer follows you to
              your desk.
            </p>
            <span className="mt-4 inline-block rounded-full bg-honey px-3 py-1 text-xs font-bold tracking-wide text-espresso uppercase transition-colors group-hover:bg-lamplight">
              Take a seat →
            </span>
          </Link>
          <Link
            href="/room/library"
            className="group rounded-(--radius-card) border border-sand/60 bg-[#26332a] p-6 shadow-cozy transition-all duration-200 ease-(--ease-spring) hover:-translate-y-0.5 hover:shadow-lift"
          >
            <h3 className="font-display text-xl font-bold text-linen">
              The Library
            </h3>
            <p className="mt-1.5 leading-relaxed text-linen/65">
              Tall shelves, banker&apos;s lamps, and the quietest kind of
              company.
            </p>
            <span className="mt-4 inline-block rounded-full bg-moss px-3 py-1 text-xs font-bold tracking-wide text-night uppercase transition-colors group-hover:bg-[#88a06e]">
              Find a desk →
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
