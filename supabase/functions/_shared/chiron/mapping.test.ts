import { assert, assertEquals } from "jsr:@std/assert@1";
import { buildChironPayload, type ChironInput } from "./mapping.ts";

const NOW = new Date("2026-10-01T10:00:00Z");
const base = (o: Partial<ChironInput> = {}): ChironInput => ({
  event: "aankomst",
  ritnummer: "rit-1",
  broncreatiedatum: new Date("2026-10-01T09:30:00.123Z"),
  kbo: { registratie: "0123456789", naam: "Frades" },
  nummerplaat: "T-XAS-686",
  bestuurderspasnummer: "AB12345",
  started_at: new Date("2026-10-01T09:00:00.500Z"),
  completed_at: new Date("2026-10-01T09:20:00Z"),
  vertrek: { lat: 51.0547, lng: 3.7 },
  aankomst: { lat: 51.0358, lng: 3.7106 },
  afstand_km: 8.9,
  prijs: 18,
  ...o,
});

Deno.test("geldige aankomst: formaat en literals", () => {
  const r = buildChironPayload(base(), NOW);
  assert(r.ok);
  assert(r.body.includes('"lengtegraad":3.70000'));
  assert(r.body.includes('"waarde":8.900'));
  assert(r.body.includes('"waarde":18.00'));
  assert(r.body.includes('"vertrektijdstip":"2026-10-01T09:00:00Z"'));
  assert(r.body.includes('"broncreatiedatum":"2026-10-01T09:30:00Z"'));
  assertEquals(JSON.parse(r.body), r.payload);
  const rit = r.payload.rit as Record<string, any>;
  assertEquals(rit.voertuig.nummerplaat, "TXAS686");
  assertEquals(r.payload.status, "aankomst");
  assertEquals(rit.taxibedrijf.contract, undefined);
});

Deno.test("geldige vertrek: geen aankomstvelden", () => {
  const r = buildChironPayload(base({ event: "vertrek", completed_at: null, aankomst: null, afstand_km: null, prijs: null }), NOW);
  assert(r.ok);
  const rit = r.payload.rit as Record<string, unknown>;
  assertEquals(rit.aankomsttijdstip, undefined);
  assertEquals(rit.kostprijs, undefined);
  assert(r.body.includes('"breedtegraad":51.05470'));
});

Deno.test("kenteken van 6 tekens → fout", () => {
  const r = buildChironPayload(base({ nummerplaat: "1-ABC-12" }), NOW);
  assert(!r.ok);
  assert(r.errors.some((e) => e.includes("7 tekens")));
});

Deno.test("coördinaten ontbrekend/0/buiten Europa → fout", () => {
  for (const v of [null, { lat: 0, lng: 3.7 }, { lat: 40.71, lng: -74.0 }]) {
    const r = buildChironPayload(base({ vertrek: v as any }), NOW);
    assert(!r.ok, JSON.stringify(v));
    assert(r.errors.some((e) => e.startsWith("Vertrekpunt")));
  }
  const r2 = buildChironPayload(base({ aankomst: { lat: 51, lng: 0 } }), NOW);
  assert(!r2.ok && r2.errors.some((e) => e.startsWith("Aankomstpunt")));
});

Deno.test("aankomst vóór vertrek → fout", () => {
  const r = buildChironPayload(base({ completed_at: new Date("2026-10-01T08:00:00Z") }), NOW);
  assert(!r.ok && r.errors.includes("Vertrek ligt niet vóór aankomst"));
});

Deno.test("tijdstip ouder dan 5 dagen of > 5 min toekomst → fout", () => {
  const old = buildChironPayload(base({ event: "vertrek", started_at: new Date("2026-09-25T09:00:00Z") }), NOW);
  assert(!old.ok && old.errors.some((e) => e.includes("ouder dan 5 dagen")));
  const fut = buildChironPayload(base({ event: "vertrek", started_at: new Date("2026-10-01T10:10:00Z") }), NOW);
  assert(!fut.ok && fut.errors.some((e) => e.includes("toekomst")));
});

Deno.test("prijs 0 zonder contract → fout; met contract → ok", () => {
  const r = buildChironPayload(base({ prijs: 0 }), NOW);
  assert(!r.ok && r.errors.includes("Prijs 0 vereist een Chiron-contract"));
  const c = buildChironPayload(base({ prijs: 0, contract: { contractnummer: "C1", contractant: "Acme" } }), NOW);
  assert(c.ok);
  assert(c.body.includes('"waarde":0.00'));
  assertEquals((c.payload.rit as any).taxibedrijf.contract, { contractnummer: "C1", contractant: "Acme" });
});

Deno.test("meerdere fouten tegelijk", () => {
  const r = buildChironPayload(base({ nummerplaat: "ABC", bestuurderspasnummer: "", afstand_km: 0, prijs: 0, aankomst: null }), NOW);
  assert(!r.ok);
  assert(r.errors.length >= 5, r.errors.join(" | "));
});
