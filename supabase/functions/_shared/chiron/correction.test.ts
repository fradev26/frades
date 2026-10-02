import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { decideCorrectionEvent, NOT_REGISTERED_ERROR } from "./correction.ts";

const both = { vertrek: true, aankomst: true };
const none = { vertrek: false, aankomst: false };

Deno.test("completed + aankomst gemeld → aankomst", () => {
  assertEquals(decideCorrectionEvent("completed", both), { ok: true, event: "aankomst" });
  assertEquals(decideCorrectionEvent("completed", { vertrek: false, aankomst: true }), { ok: true, event: "aankomst" });
});
Deno.test("completed + enkel vertrek gemeld → geweigerd", () => {
  assertEquals(decideCorrectionEvent("completed", { vertrek: true, aankomst: false }), { ok: false, error: NOT_REGISTERED_ERROR });
});
Deno.test("in_progress + vertrek gemeld → vertrek", () => {
  assertEquals(decideCorrectionEvent("in_progress", { vertrek: true, aankomst: false }), { ok: true, event: "vertrek" });
});
Deno.test("in_progress zonder gemeld vertrek → geweigerd", () => {
  assertEquals(decideCorrectionEvent("in_progress", { vertrek: false, aankomst: true }), { ok: false, error: NOT_REGISTERED_ERROR });
});
Deno.test("andere statussen geweigerd", () => {
  for (const s of ["pending", "accepted", "cancelled", null, undefined]) {
    assertEquals(decideCorrectionEvent(s as string, both).ok, false);
    assertEquals(decideCorrectionEvent(s as string, none).ok, false);
  }
});
