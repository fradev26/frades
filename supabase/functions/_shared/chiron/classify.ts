export type Outcome = "sent" | "sent_with_warnings" | "rejected" | "expired" | "retry" | "config_error";
export type Alarm = "none" | "normal" | "config";

export interface Classification {
  outcome: Outcome;
  codes: string[];
  retryable: boolean;
  tokenInvalid: boolean;
  alarm: Alarm;
}

const CONFIG_CODES = new Set(["CH1400", "CH1401", "CH1402", "CH1406", "CH1407"]);
const EXPIRED_CODES = new Set(["CH1403", "CH1404"]);

function codeNum(c: string): number | null {
  const m = /^CH(\d{4})$/.exec(c);
  return m ? parseInt(m[1], 10) : null;
}

export function isWarningCode(c: string): boolean {
  const n = codeNum(c);
  return n != null && ((n >= 1204 && n <= 1210) || (n >= 1300 && n <= 1313));
}

function extractCodes(json: unknown): string[] {
  const f = (json as { fouten?: unknown })?.fouten;
  if (!Array.isArray(f)) return [];
  return f
    .map((e) => (e && typeof e === "object" ? (e as { code?: unknown }).code : e))
    .filter((c): c is string => typeof c === "string" && c.length > 0);
}

function textOf(json: unknown): string {
  if (json == null) return "";
  try { return typeof json === "string" ? json : JSON.stringify(json); } catch { return ""; }
}

const r = (outcome: Outcome, codes: string[], o: Partial<Classification> = {}): Classification => ({
  outcome,
  codes,
  retryable: outcome === "retry",
  tokenInvalid: false,
  alarm: "none",
  ...o,
});

export function classifyResponse(input: {
  httpStatus: number | null | undefined;
  json: unknown;
  networkError?: unknown;
}): Classification {
  const { httpStatus, json, networkError } = input;
  const codes = extractCodes(json);
  const text = textOf(json).toLowerCase();

  if (networkError || httpStatus == null || httpStatus === 0) return r("retry", codes);
  if (httpStatus === 408 || httpStatus === 429 || httpStatus >= 500) return r("retry", codes);
  if (httpStatus === 400 && text.includes("access token invalid")) {
    return r("retry", codes, { tokenInvalid: true });
  }
  if (httpStatus === 401 || text.includes("invalid credentials") || text.includes("error generating token")) {
    return r("config_error", codes, { alarm: "config", retryable: false });
  }

  // CH-code based (heaviest wins): config-rejected > rejected > expired > warnings > sent
  const nonWarn = codes.filter((c) => !isWarningCode(c));
  if (nonWarn.some((c) => CONFIG_CODES.has(c))) return r("rejected", codes, { alarm: "config" });
  const other = nonWarn.filter((c) => !EXPIRED_CODES.has(c));
  if (other.length) return r("rejected", codes, { alarm: "normal" });
  if (nonWarn.length) return r("expired", codes, { alarm: "normal" });

  if (httpStatus >= 200 && httpStatus < 300) {
    return codes.length ? r("sent_with_warnings", codes) : r("sent", codes);
  }
  // Non-2xx without recognisable codes
  return r("rejected", codes, { alarm: "normal" });
}
