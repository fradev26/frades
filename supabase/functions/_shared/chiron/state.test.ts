import { assert, assertEquals } from "jsr:@std/assert@1";
import { decideNextState, BACKOFF_MINUTES } from "./state.ts";
import type { Classification } from "./classify.ts";

const NOW = new Date("2026-10-01T10:00:00Z");
const FAR = new Date("2026-10-06T10:00:00Z");
const c = (outcome: Classification["outcome"], o: Partial<Classification> = {}): Classification =>
  ({ outcome, codes: [], retryable: outcome === "retry", tokenInvalid: false, alarm: "none", ...o });
const mins = (iso: string | null) => (new Date(iso!).getTime() - NOW.getTime()) / 60_000;

Deno.test("sent / sent_with_warnings", () => {
  const s = decideNextState({ attempts: 1, deadline_at: FAR }, c("sent"), NOW);
  assertEquals([s.status, s.sent_at, s.final, s.alarm], ["sent", NOW.toISOString(), true, "none"]);
  const w = decideNextState({ attempts: 1, deadline_at: FAR }, c("sent_with_warnings", { codes: ["CH1204"] }), NOW);
  assertEquals([w.status, w.last_error_code], ["sent_with_warnings", "CH1204"]);
});

Deno.test("rejected → alarm (normal/config)", () => {
  const r = decideNextState({ attempts: 1, deadline_at: FAR }, c("rejected", { codes: ["CH1212"], alarm: "normal" }), NOW);
  assertEquals([r.status, r.alarm, r.last_error_code, r.final], ["rejected", "normal", "CH1212", true]);
  const k = decideNextState({ attempts: 1, deadline_at: FAR }, c("rejected", { codes: ["CH1400"], alarm: "config" }), NOW);
  assertEquals(k.alarm, "config");
});

Deno.test("expired → alarm", () => {
  const e = decideNextState({ attempts: 1, deadline_at: FAR }, c("expired", { codes: ["CH1403"] }), NOW);
  assertEquals([e.status, e.alarm, e.final], ["expired", "normal", true]);
});

Deno.test("config_error → pending +15 min, alarm config", () => {
  const s = decideNextState({ attempts: 3, deadline_at: FAR }, c("config_error", { alarm: "config" }), NOW);
  assertEquals([s.status, s.alarm, s.final], ["pending", "config", false]);
  assertEquals(mins(s.next_attempt_at), 15);
});

Deno.test("retry backoff-reeks 1,5,15,60,180,360,720, daarna 720", () => {
  const expected = [...BACKOFF_MINUTES, 720, 720];
  expected.forEach((m, i) => {
    const s = decideNextState({ attempts: i + 1, deadline_at: FAR }, c("retry"), NOW);
    assertEquals(s.status, "pending");
    assertEquals(mins(s.next_attempt_at), m, `attempt ${i + 1}`);
  });
});

Deno.test("retry voorbij deadline → expired + alarm", () => {
  const s = decideNextState({ attempts: 5, deadline_at: new Date("2026-10-01T11:00:00Z") }, c("retry"), NOW);
  assertEquals([s.status, s.alarm, s.final], ["expired", "normal", true]);
});

Deno.test("tokenInvalid retry krijgt code TOKEN", () => {
  const s = decideNextState({ attempts: 1, deadline_at: FAR }, c("retry", { tokenInvalid: true }), NOW);
  assert(s.last_error_code === "TOKEN");
});
