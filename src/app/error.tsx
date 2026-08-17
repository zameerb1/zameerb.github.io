"use client";

import { useEffect } from "react";
import { WellMark } from "@/components/well-mark";
import { Button } from "@/components/ui/button";
import { reportClientError } from "@/lib/report-error";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <WellMark className="size-16" progress={0.15} />
      <h1 className="mt-5 font-display text-2xl font-bold">
        Something spilled
      </h1>
      <p className="mt-2 max-w-sm text-cocoa">
        That page hit an error. Your timer state lives on the server, so nothing
        is lost — try again.
      </p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
