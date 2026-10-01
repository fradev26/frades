import type { Classification } from "./classify.ts";

export const BACKOFF_MINUTES = [1, 5, 15, 60, 180, 360, 720];
export const CONFIG_RETRY_MINUTES = 15;

export interface StateRow {
  /** Number of HTTP attempts INCLUDING the one just classified (>= 1). */
  attempts: number;
  deadline_at: Date | string;
}

export interface NextState {
  status: "pending" | "sent" | "sent_with_warnings" | "rejected" | "expired";
  sent_at: string | null;
  next_attempt_at: string | null;
  alarm: "none" | "normal" | "config";
  last_error_code: string | null;
  final: boolean;
}

export function backoffMinutes(attempts: number): number {
  const i = Math.max(0, attempts - 1);
  return BACKOFF_MINUTES[Math.min(i, BACKOFF_MINUTES.length - 1)];
}

const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);

export function decideNextState(row: StateRow, c: Classification, now: Date): NextState {
  const deadline = new Date(row.deadline_at);
  const code = c.codes[0] ?? null;

  switch (c.outcome) {
    case "sent":
    case "sent_with_warnings":
      return { status: c.outcome, sent_at: now.toISOString(), next_attempt_at: null, alarm: "none", last_error_code: code, final: true };
    case "rejected":
      return { status: "rejected", sent_at: null, next_attempt_at: null, alarm: c.alarm === "config" ? "config" : "normal", last_error_code: code ?? "REJECTED", final: true };
    case "expired":
      return { status: "expired", sent_at: null, next_attempt_at: null, alarm: "normal", last_error_code: code ?? "EXPIRED", final: true };
    case "config_error":
      return { status: "pending", sent_at: null, next_attempt_at: addMin(now, CONFIG_RETRY_MINUTES).toISOString(), alarm: "config", last_error_code: code ?? "CONFIG", final: false };
    case "retry":
    default: {
      const next = addMin(now, backoffMinutes(row.attempts));
      if (next.getTime() > deadline.getTime()) {
        return { status: "expired", sent_at: null, next_attempt_at: null, alarm: "normal", last_error_code: code ?? "DEADLINE", final: true };
      }
      return { status: "pending", sent_at: null, next_attempt_at: next.toISOString(), alarm: "none", last_error_code: code ?? (c.tokenInvalid ? "TOKEN" : "RETRY"), final: false };
    }
  }
}
