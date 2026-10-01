import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { decideCorrectionEvent } from "./correction.ts";

Deno.test("completed → aankomst", () => {
  assertEquals(decideCorrectionEvent("completed"), { ok: true, event: "aankomst" });
});
Deno.test("in_progress → vertrek", () => {
  assertEquals(decideCorrectionEvent("in_progress"), { ok: true, event: "vertrek" });
});
Deno.test("andere statussen geweigerd", () => {
  for (const s of ["pending", "accepted", "cancelled", null, undefined]) {
    assertEquals(decideCorrectionEvent(s as string).ok, false);
  }
});
