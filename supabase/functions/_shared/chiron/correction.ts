// Decides which Chiron event a correction sends, based on ride status.
export type CorrectionDecision =
  | { ok: true; event: "vertrek" | "aankomst" }
  | { ok: false; error: string };

export function decideCorrectionEvent(status: string | null | undefined): CorrectionDecision {
  if (status === "completed") return { ok: true, event: "aankomst" };
  if (status === "in_progress") return { ok: true, event: "vertrek" };
  return { ok: false, error: `Correctie niet mogelijk voor rit met status '${status ?? "onbekend"}'` };
}
