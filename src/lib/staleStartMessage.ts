import type { StaleStart } from "./driverBalance";

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const eur = (n: number) => new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(n);

export const staleMessage = (s: StaleStart) =>
  `Startsaldo verouderd: kosten of omzet tot en met ${MONTHS[+s.month.slice(5, 7) - 1]} ${s.month.slice(0, 4)} zijn gewijzigd sinds het vastzetten (nu ${eur(s.current)}, vastgezet ${eur(s.fixed)})`;
