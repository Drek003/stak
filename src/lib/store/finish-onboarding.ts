import { toLocalDate } from "@/lib/domain/dates";
import { suggestProgram } from "@/lib/domain/programs";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useOnboarding } from "./onboarding";
import { onboardingPayload } from "./onboarding-payload";

export type FinishResult = "ok" | "needs-account" | "error";

/** Guarda el onboarding: en Supabase (RPC complete_onboarding) o en el dispositivo. */
export async function finishOnboarding(): Promise<FinishResult> {
  const { answers, legalAcceptedAt, complete, setStep } = useOnboarding.getState();
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const program = suggestProgram(answers.goal, answers.daysPerWeek);

  if (!isSupabaseConfigured) {
    complete(program.id, toLocalDate(new Date(), timezone));
    return "ok";
  }

  const client = supabase();
  const { data } = await client.auth.getUser();
  if (!data.user) return "needs-account";

  const { error } = await client.rpc("complete_onboarding", {
    payload: onboardingPayload(answers, program.id, legalAcceptedAt, timezone),
  });
  if (error) return "error";
  setStep(null);
  return "ok";
}
