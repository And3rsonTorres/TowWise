"use client";
import { ErrorFallback } from "./ui/primitives/CorePrimitives";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0B1120] text-slate-100 px-4">
        <ErrorFallback title="TowWise encountered an unexpected error" onReset={reset} />
      </body>
    </html>
  );
}
