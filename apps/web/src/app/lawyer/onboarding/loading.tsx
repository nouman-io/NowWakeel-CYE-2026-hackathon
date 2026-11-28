import { LoadingState } from "@/components/shell";
import { OnboardingFrame } from "./frame";

export default function Loading() {
  return <OnboardingFrame><div className="dossier-card"><LoadingState>Loading your application…</LoadingState></div></OnboardingFrame>;
}
