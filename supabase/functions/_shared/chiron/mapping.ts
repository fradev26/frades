// Pure Chiron payload builder + validator. No I/O, no Date.now() except for the
// age check (injectable via `now` for tests). broncreatiedatum is ALWAYS taken
// from the input (chiron_outbox), never generated here.

export type ChironEvent = "vertrek" | "aankomst";

export interface LatLng {
  lat: number | null | undefined;
  lng: number | null | undefined;
}

export interface ChironInput {
  event: ChironEvent;
  ritnummer: string;
  broncreatiedatum: Date;
  kbo: { registratie: string; naam: string };
  nummerplaat: string | null | undefined;
  bestuurderspasnummer: string | null | undefined;
  started_at: Date | string | null | undefined;
  completed_at?: Date | string | null | undefined;
  vertrek: LatLng | null | undefined;
  aankomst?: LatLng | null | undefined;
  afstand_km?: number | null | undefined;
  prijs?: number | null | undefined;
  contract?: { contractnummer: string; contractant: string } | null;
}

export type BuildResult =
  | { ok: true; payload: Record<string, unknown>; body: string }
  | { ok: false; errors: string[] };

const MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;
const MAX_FUTURE_MS = 5 * 60 * 1000;

export function toChironTime(d: Date): string {
  return d.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function toDate(v: Date | string | null | undefined): Date | null {
  if (v == null || v === "") return null;
  const d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

export function normalizePlate(p: string | null | undefined): string {
  return (p ?? "").replace(/[\s\-.]/g, "").toUpperCase();
}

function checkCoord(c: LatLng | null | undefined, label: string, errors: string[]): { lat: number; lng: number } | null {
  if (!c || c.lat == null || c.lng == null) {
    errors.push(`${label}-coördinaten ontbreken`);
    return null;
  }
  const lat = Number(c.lat), lng = Number(c.lng);
  if (!isFinite(lat) || !isFinite(lng) || lat === 0 || lng === 0) {
    errors.push(`${label}-coördinaten ongeldig (waarde 0)`);
    return null;
  }
  if (lat < 34 || lat > 72 || lng < -25 || lng > 45) {
    errors.push(`${label}-coördinaten buiten Europa (${lat}, ${lng})`);
    return null;
  }
  return { lat, lng };
}

function checkEventTime(d: Date, label: string, now: Date, errors: string[]) {
  const diff = now.getTime() - d.getTime();
  if (diff > MAX_AGE_MS) errors.push(`${label} is ouder dan 5 dagen`);
  if (-diff > MAX_FUTURE_MS) errors.push(`${label} ligt meer dan 5 minuten in de toekomst`);
}

// ---------- fixed-decimal JSON serialisation ----------

/** Marker for a number that must be written with exactly `decimals` decimals. */
export class Fixed {
  constructor(public value: number, public decimals: number) {}
  toNumber() { return Number(this.value.toFixed(this.decimals)); }
  toLiteral() { return this.value.toFixed(this.decimals); }
}

const MARK = "\u0000FIXED:";

/** Serialise a tree (with Fixed leaves) to the exact body string. */
export function serializeBody(tree: unknown): string {
  const json = JSON.stringify(tree, (_k, v) => (v instanceof Fixed ? `${MARK}${v.toLiteral()}` : v));
  return json.replace(/"\\u0000FIXED:(-?\d+(?:\.\d+)?)"/g, "$1");
}

/** Plain object version (Fixed → number). */
export function toPlain(tree: unknown): unknown {
  if (tree instanceof Fixed) return tree.toNumber();
  if (Array.isArray(tree)) return tree.map(toPlain);
  if (tree && typeof tree === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(tree)) out[k] = toPlain(v);
    return out;
  }
  return tree;
}

const coord = (c: { lat: number; lng: number }) => ({
  lengtegraad: new Fixed(c.lng, 5),
  breedtegraad: new Fixed(c.lat, 5),
});

/** Raw tree builder WITHOUT validation (used by acceptance-test S5–S7). */
export function buildTreeUnchecked(i: {
  event: ChironEvent;
  ritnummer: string;
  broncreatiedatum: Date;
  kbo: { registratie: string; naam: string };
  nummerplaat: string;
  bestuurderspasnummer: string;
  started_at: Date;
  completed_at?: Date | null;
  vertrek: { lat: number; lng: number };
  aankomst?: { lat: number; lng: number } | null;
  afstand_km?: number | null;
  prijs?: number | null;
  contract?: { contractnummer: string; contractant: string } | null;
}): Record<string, unknown> {
  const taxibedrijf: Record<string, unknown> = {
    aanbieder: { registratie: i.kbo.registratie, naam: i.kbo.naam },
  };
  if (i.contract) {
    taxibedrijf.contract = { contractnummer: i.contract.contractnummer, contractant: i.contract.contractant };
  }
  const rit: Record<string, unknown> = {
    taxibedrijf,
    voertuig: { nummerplaat: i.nummerplaat },
    uitvoerder: { bestuurderspasnummer: i.bestuurderspasnummer },
    vertrektijdstip: toChironTime(i.started_at),
    vertrekpunt: coord(i.vertrek),
  };
  if (i.event === "aankomst") {
    if (i.completed_at) rit.aankomsttijdstip = toChironTime(i.completed_at);
    if (i.aankomst) rit.aankomstpunt = coord(i.aankomst);
    if (i.afstand_km != null) rit.afstand = { waarde: new Fixed(i.afstand_km, 3) };
    if (i.prijs != null) rit.kostprijs = { waarde: new Fixed(i.prijs, 2) };
  }
  return {
    status: i.event,
    ritnummer: i.ritnummer,
    rit,
    broncreatiedatum: toChironTime(i.broncreatiedatum),
  };
}

export function buildChironPayload(input: ChironInput, now: Date = new Date()): BuildResult {
  const errors: string[] = [];

  if (input.event !== "vertrek" && input.event !== "aankomst") errors.push("Ongeldig event");
  if (!input.ritnummer) errors.push("Ritnummer ontbreekt");
  if (!(input.broncreatiedatum instanceof Date) || isNaN(input.broncreatiedatum.getTime())) {
    errors.push("Broncreatiedatum ontbreekt of is ongeldig");
  }
  if (!input.kbo?.registratie || !input.kbo?.naam) errors.push("KBO-gegevens ontbreken");

  const plate = normalizePlate(input.nummerplaat);
  if (!/^[A-Z0-9]+$/.test(plate)) errors.push("Nummerplaat bevat ongeldige tekens of ontbreekt");
  else if (plate.length < 7) errors.push("Nummerplaat moet minimaal 7 tekens bevatten");

  const pas = (input.bestuurderspasnummer ?? "").trim();
  if (!pas) errors.push("Bestuurderspasnummer ontbreekt");
  else if (!/^[A-Za-z0-9]+$/.test(pas)) errors.push("Bestuurderspasnummer bevat ongeldige tekens");

  const started = toDate(input.started_at);
  if (!started) errors.push("Vertrektijdstip ontbreekt");
  const vp = checkCoord(input.vertrek, "Vertrekpunt", errors);

  let completed: Date | null = null;
  let ap: { lat: number; lng: number } | null = null;
  let afstand: number | null = null;
  let prijs: number | null = null;

  if (input.event === "aankomst") {
    completed = toDate(input.completed_at);
    if (!completed) errors.push("Aankomsttijdstip ontbreekt");
    else if (started && completed.getTime() <= started.getTime()) errors.push("Vertrek ligt niet vóór aankomst");
    ap = checkCoord(input.aankomst, "Aankomstpunt", errors);

    const a = Number(input.afstand_km);
    if (input.afstand_km == null || !isFinite(a) || a <= 0) errors.push("Afstand ontbreekt");
    else afstand = a;

    const p = Number(input.prijs);
    if (input.prijs == null || !isFinite(p) || p < 0) errors.push("Prijs ontbreekt of is ongeldig");
    else if (p === 0 && !input.contract) errors.push("Prijs 0 vereist een Chiron-contract");
    else prijs = p;

    if (completed) checkEventTime(completed, "Aankomsttijdstip", now, errors);
  } else if (started) {
    checkEventTime(started, "Vertrektijdstip", now, errors);
  }

  if (errors.length) return { ok: false, errors };

  const tree = buildTreeUnchecked({
    event: input.event,
    ritnummer: input.ritnummer,
    broncreatiedatum: input.broncreatiedatum,
    kbo: input.kbo,
    nummerplaat: plate,
    bestuurderspasnummer: pas,
    started_at: started!,
    completed_at: completed,
    vertrek: vp!,
    aankomst: ap,
    afstand_km: afstand,
    prijs,
    contract: input.contract ?? null,
  });
  return { ok: true, payload: toPlain(tree) as Record<string, unknown>, body: serializeBody(tree) };
}
