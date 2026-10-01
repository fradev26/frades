import { assert, assertEquals } from "jsr:@std/assert@1";
import { classifyResponse } from "./classify.ts";

const f = (...codes: string[]) => ({ fouten: codes.map((code) => ({ code })) });

Deno.test("netwerkfout / 408 / 429 / 5xx → retry", () => {
  assertEquals(classifyResponse({ httpStatus: null, json: null, networkError: new Error("x") }).outcome, "retry");
  for (const s of [408, 429, 500, 503]) {
    const c = classifyResponse({ httpStatus: s, json: null });
    assertEquals(c.outcome, "retry");
    assert(c.retryable);
  }
});

Deno.test("400 Access token invalid → retry + tokenInvalid", () => {
  const c = classifyResponse({ httpStatus: 400, json: { message: "Access token invalid" } });
  assertEquals(c.outcome, "retry");
  assert(c.tokenInvalid && c.retryable);
});

Deno.test("401 / OAuth-fouten → config_error", () => {
  for (const [s, j] of [[401, null], [400, { error: "Invalid credentials" }], [500 - 100, { error: "Error generating token" }]] as const) {
    const c = classifyResponse({ httpStatus: s, json: j });
    assertEquals(c.outcome, "config_error");
    assertEquals(c.alarm, "config");
    assert(!c.retryable);
  }
});

Deno.test("201 met lege fouten → sent", () => {
  const c = classifyResponse({ httpStatus: 201, json: { fouten: [] } });
  assertEquals(c.outcome, "sent");
  assertEquals(c.alarm, "none");
});

Deno.test("CH1204 / CH1310 → sent_with_warnings", () => {
  assertEquals(classifyResponse({ httpStatus: 201, json: f("CH1204") }).outcome, "sent_with_warnings");
  assertEquals(classifyResponse({ httpStatus: 200, json: f("CH1210", "CH1313") }).outcome, "sent_with_warnings");
});

Deno.test("CH1403 / CH1404 → expired", () => {
  assertEquals(classifyResponse({ httpStatus: 400, json: f("CH1403") }).outcome, "expired");
  assertEquals(classifyResponse({ httpStatus: 400, json: f("CH1404") }).outcome, "expired");
});

Deno.test("CH1400 → rejected + config", () => {
  for (const code of ["CH1400", "CH1401", "CH1402", "CH1406", "CH1407"]) {
    const c = classifyResponse({ httpStatus: 400, json: f(code) });
    assertEquals(c.outcome, "rejected");
    assertEquals(c.alarm, "config");
  }
});

Deno.test("andere/onbekende CH-codes → rejected + normal", () => {
  for (const code of ["CH0101", "CH1000", "CH1100", "CH1202", "CH1211", "CH1212", "CH1405", "CH1408", "CH9999"]) {
    const c = classifyResponse({ httpStatus: 400, json: f(code) });
    assertEquals(c.outcome, "rejected", code);
    assertEquals(c.alarm, "normal");
    assert(!c.retryable);
  }
});

Deno.test("zwaarste wint bij gemengde codes", () => {
  assertEquals(classifyResponse({ httpStatus: 201, json: f("CH1204", "CH1212") }).outcome, "rejected");
  assertEquals(classifyResponse({ httpStatus: 400, json: f("CH1204", "CH1403") }).outcome, "expired");
  const c = classifyResponse({ httpStatus: 400, json: f("CH1403", "CH1401") });
  assertEquals(c.outcome, "rejected");
  assertEquals(c.alarm, "config");
});
