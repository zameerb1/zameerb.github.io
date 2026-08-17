"use client";

import { useEffect } from "react";
import { installErrorListeners } from "@/lib/report-error";

export function ErrorListeners() {
  useEffect(() => {
    installErrorListeners();
  }, []);
  return null;
}
