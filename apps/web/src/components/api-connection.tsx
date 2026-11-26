"use client";

import { useState } from "react";
import { getApiStatus } from "@/lib/api";
import { Button } from "./form-fields";
import { ErrorState, LoadingState } from "./shell";

type CheckState = "idle" | "checking" | "connected" | "failed";

export function ApiConnection() {
  const [state, setState] = useState<CheckState>("idle");

  async function check() {
    setState("checking");
    try {
      await getApiStatus();
      setState("connected");
    } catch {
      setState("failed");
    }
  }

  return (
    <section aria-labelledby="connection-heading">
      <h2 id="connection-heading">Service status</h2>
      <Button onClick={check} disabled={state === "checking"}>
        Check API connection
      </Button>
      <LoadingState>
        {state === "checking" && "Checking the API…"}
        {state === "connected" && "API connected."}
      </LoadingState>
      {state === "failed" && <ErrorState>API unavailable. Try again.</ErrorState>}
    </section>
  );
}
