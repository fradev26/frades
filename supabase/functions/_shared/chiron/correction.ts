// Decides which Chiron event a correction sends, based on ride status and on
// whether THAT event was already registered successfully at Chiron.
export type CorrectionDecision =
  | { ok: true; event: "vertrek" | "aankomst" }
  | { ok: false; error: string };

export type Registered = { vertrek: boolean; aankomst: boolean };

export const NOT_REGISTERED_ERROR =
  "Dit bericht is nog niet aan Chiron gemeld. Vul de ontbrekende gegevens aan en sla op; de wachtrij verstuurt het automatisch.";

export function decideCorrectionEvent(
  status: string | null | undefined,
  registered: Registered,
): CorrectionDecision {
  let event: "vertrek" | "aankomst";
  if (status === "completed") event = "aankomst";
  else if (status === "in_progress") event = "vertrek";
  else return { ok: false, error: `Correctie niet mogelijk voor rit met status '${status ?? "onbekend"}'` };
  if (!registered[event]) return { ok: false, error: NOT_REGISTERED_ERROR };
  return { ok: true, event };
}
