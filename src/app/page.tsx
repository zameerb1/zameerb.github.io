import Link from "next/link";
import { WellMark } from "@/components/well-mark";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const steps = [
  {
    title: "Pick a room",
    body: "A café or a library, already humming with other people mid-session.",
  },
  {
    title: "Name your task",
    body: "Set 25, 50, 90 minutes — or your own. Your task shows on your desk.",
  },
  {
    title: "Sit with company",
    body: "Real people, live timers. Finish the session, earn coins, keep the streak.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <WellMark className="size-8" />
          <span className="font-display text-2xl font-bold tracking-tight">
            Deepwell
          </span>
        </Link>
        <Link
          href="/login"
          className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
        >
          Sign in
        </Link>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid w-full max-w-5xl items-center gap-12 px-6 pt-14 pb-20 md:grid-cols-[1.1fr_0.9fr] md:pt-20">
          <div>
            <p className="mb-4 inline-block rounded-full bg-parchment px-4 py-1.5 text-sm font-semibold text-cocoa">
              Shared focus rooms, in your browser
            </p>
            <h1 className="font-display text-5xl leading-[1.05] font-bold tracking-tight md:text-6xl">
              Deep work,
              <br />
              warm company.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-cocoa">
              Take a seat in a cozy room full of real people who are also
              working. Start your timer, name your task, and let the quiet
              company keep you in the chair.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className={cn(buttonVariants({ size: "lg" }))}
              >
                Take a seat
              </Link>
              <a
                href="#how"
                className={cn(buttonVariants({ variant: "ghost", size: "lg" }))}
              >
                How it works
              </a>
            </div>
          </div>

          <div className="flex flex-col items-center gap-5">
            <WellMark
              className="size-56 drop-shadow-lg md:size-72"
              progress={0.68}
              steam
            />
            <div className="flex items-center gap-3 rounded-full bg-espresso px-5 py-2.5 shadow-lift">
              <span className="size-2.5 animate-pulse rounded-full bg-moss motion-reduce:animate-none" />
              <span className="font-mono text-xl font-medium text-lamplight tabular-nums">
                34:12
              </span>
              <span className="text-sm text-linen/70">writing chapter 3</span>
            </div>
          </div>
        </section>

        <section id="how" className="border-t border-sand/60 bg-parchment/40">
          <div className="mx-auto w-full max-w-5xl px-6 py-16">
            <h2 className="font-display text-3xl font-bold">How it works</h2>
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {steps.map((step, i) => (
                <Card key={step.title}>
                  <span className="font-display text-sm font-bold text-honey-deep">
                    Step {i + 1}
                  </span>
                  <h3 className="mt-1 font-display text-xl font-bold">
                    {step.title}
                  </h3>
                  <p className="mt-2 leading-relaxed text-cocoa">{step.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-sand/60">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-8 text-sm text-cocoa-mild">
          <span>Deepwell — made for quiet company.</span>
          <Link href="/login" className="hover:text-espresso">
            Sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
