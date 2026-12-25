import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { overviewRange } from "@/lib/companyOverview";

export const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
export const TAXI = "#257de0", APEX = "#f47230";
export const POS = "text-green-600 dark:text-green-400", NEG = "text-destructive";
export const shortLabel = (k: string) => `${SHORT[+k.slice(5) - 1]} ${k.slice(2, 4)}`;
export const tooltipStyle = { backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" };
export type Selection = ReturnType<typeof overviewRange>;

export const Tile = ({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "pos" | "neg" }) => (
  <Card><CardContent className="p-4">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className={cn("text-2xl font-bold tabular-nums", tone === "pos" && POS, tone === "neg" && NEG)}>{value}</p>
    {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
  </CardContent></Card>
);

export const Warning = ({ children }: { children: React.ReactNode }) => (
  <Card className="border-destructive/40"><CardContent className="p-4 flex items-center gap-3 text-sm">
    <AlertTriangle className="h-5 w-5 text-destructive shrink-0" />
    <div className="flex-1">{children}</div>
  </CardContent></Card>
);
