"use client";

import { Button } from "@/components/form-fields";
import { ErrorState } from "@/components/shell";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <main id="main" tabIndex={-1}>
      <h1>Page unavailable</h1>
      <ErrorState>This page could not be loaded.</ErrorState>
      <Button onClick={reset}>Try again</Button>
    </main>
  );
}
