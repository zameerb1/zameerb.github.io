import Link from "next/link";
import { WellMark } from "@/components/well-mark";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

const errorMessages: Record<string, string> = {
  "link-expired":
    "That sign-in link has expired or was already used. Request a fresh one below.",
  "oauth-failed": "Google sign-in didn't complete. Try again.",
  "not-configured": "Deepwell isn't connected to a database yet.",
};

export default async function LoginPage(props: PageProps<"/login">) {
  const searchParams = await props.searchParams;
  const errorParam =
    typeof searchParams.error === "string" ? searchParams.error : null;
  const error = errorParam ? (errorMessages[errorParam] ?? null) : null;
  const configured = isSupabaseConfigured();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 py-12">
      <Link href="/" className="mb-8 flex items-center gap-2.5">
        <WellMark className="size-9" />
        <span className="font-display text-2xl font-bold tracking-tight">
          Deepwell
        </span>
      </Link>

      <div className="w-full max-w-sm rounded-(--radius-plate) border border-sand/60 bg-white/60 p-8 shadow-lift backdrop-blur-sm">
        <h1 className="font-display text-2xl font-bold">Come on in</h1>
        <p className="mt-1.5 text-cocoa">
          Sign in with an email link — no password to remember.
        </p>

        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-(--radius-card) border border-clay/30 bg-clay/10 px-4 py-3 text-sm text-clay"
          >
            {error}
          </p>
        ) : null}

        {configured ? (
          <LoginForm />
        ) : (
          <div className="mt-5 rounded-(--radius-card) border border-honey/40 bg-honey/10 px-4 py-4 text-sm leading-relaxed text-cocoa">
            <p className="font-semibold text-espresso">
              Setup needed: no database connected.
            </p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Create a free project at supabase.com</li>
              <li>
                Copy <code className="font-mono">.env.example</code> to{" "}
                <code className="font-mono">.env.local</code> and fill in the
                keys
              </li>
              <li>Apply the SQL migrations (see README → Setup)</li>
              <li>Restart the dev server</li>
            </ol>
          </div>
        )}
      </div>

      <p className="mt-6 max-w-sm text-center text-sm text-cocoa-mild">
        First time here? Signing in creates your account.
      </p>
    </main>
  );
}
