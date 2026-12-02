"use client";
import { useEffect } from "react";
import { ErrorFallback } from "./ui/primitives/CorePrimitives";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("TowWise route error:", error);
  }, [error]);
  return <ErrorFallback onReset={reset} />;
}
