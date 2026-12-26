// Eenmalige CSV-import van kostenlijnen: maand (yyyy-mm), categorie, omschrijving, bedrag excl. BTW, chauffeur (naam of leeg), optioneel verdeling en activiteit.
import { ACTIVITIES } from "./activities";
import { defaultAllocation, type CostAllocation } from "./profitability";
export interface CsvCostRow { month: string; category: string; description: string; amount: number; driver_id: string | null; driverName: string; allocation: CostAllocation; activity: string | null }
export interface CsvParseResult { rows: CsvCostRow[]; errors: string[] }

const splitLine = (line: string, sep: string) => {
  const out: string[] = []; let cur = ""; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (c === sep && !q) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
};
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

export function parseAmount(raw: string): number | null {
  let s = raw.replace(/[€\s]/g, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else s = s.replace(",", ".");
  const n = Number(s);
  return isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export function parseCostCsv(text: string, drivers: { id: string; name: string }[]): CsvParseResult {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const errors: string[] = []; const rows: CsvCostRow[] = [];
  if (!lines.length) return { rows, errors: ["Leeg bestand"] };
  const sep = (lines[0].match(/;/g)?.length ?? 0) >= (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const first = splitLine(lines[0], sep).map(norm);
  const hasHeader = first[0]?.startsWith("maand");
  const findDriver = (name: string) => {
    const n = norm(name);
    return drivers.find((d) => norm(d.name) === n) ?? drivers.find((d) => norm(d.name).split(" ")[0] === n) ?? null;
  };
  lines.slice(hasHeader ? 1 : 0).forEach((line, i) => {
    const nr = i + (hasHeader ? 2 : 1);
    const [month = "", category = "", description = "", amountRaw = "", driverName = "", allocationRaw = "", activityRaw = ""] = splitLine(line, sep);
    const m = month.match(/^(\d{4})-(\d{1,2})$/);
    if (!m || +m[2] < 1 || +m[2] > 12) { errors.push(`Rij ${nr}: ongeldige maand "${month}"`); return; }
    const allocation = norm(allocationRaw) || defaultAllocation(category, `${m[1]}-${m[2].padStart(2, "0")}`, description);
    if (allocation !== "gelijk" && allocation !== "km" && allocation !== "wagen" && allocation !== "uren") { errors.push(`Rij ${nr}: ongeldige verdeling "${allocationRaw}"`); return; }
    const amount = parseAmount(amountRaw);
    if (amount === null) { errors.push(`Rij ${nr}: ongeldig bedrag "${amountRaw}"`); return; }
    if (!category) { errors.push(`Rij ${nr}: categorie ontbreekt`); return; }
    const act = norm(activityRaw);
    const activity = ACTIVITIES.find((a) => [a.id, a.label].some((x) => norm(x) === act))?.id ?? null;
    if (act && act !== "algemeen" && !activity) { errors.push(`Rij ${nr}: onbekende activiteit "${activityRaw}"`); return; }
    let driver_id: string | null = null;
    if (driverName) {
      const d = findDriver(driverName);
      if (!d) { errors.push(`Rij ${nr}: onbekende chauffeur "${driverName}"`); return; }
      driver_id = d.id;
    }
    rows.push({ month: `${m[1]}-${m[2].padStart(2, "0")}`, category, description, amount, driver_id, driverName, allocation: driver_id ? "gelijk" : allocation, activity });
  });
  return { rows, errors };
}

export interface ImportPreviewMonth { month: string; oldTotal: number; newTotal: number; diff: number; lines: number }
export function importPreview(rows: CsvCostRow[], existing: { month: string; amount: number }[]): ImportPreviewMonth[] {
  const months = [...new Set(rows.map((r) => r.month))].sort();
  return months.map((month) => {
    const newRows = rows.filter((r) => r.month === month);
    const newTotal = newRows.reduce((s, r) => s + r.amount, 0);
    const oldTotal = existing.filter((e) => e.month.slice(0, 7) === month).reduce((s, e) => s + Number(e.amount), 0);
    return { month, oldTotal, newTotal, diff: newTotal - oldTotal, lines: newRows.length };
  });
}
