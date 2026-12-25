import { useQueries } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { driverBalanceQuery } from "@/hooks/useDriverBalance";
import { periodBalance } from "@/lib/driverBalance";
import type { ProfDriver } from "@/lib/profitability";
import { cn } from "@/lib/utils";
import { NEG, POS } from "./shared";

/** Balance per employee for the chosen period. Over all months together it is the outstanding balance on the balances tab. */
export function EmployeeBalances({ drivers, fromKey, toKey, label, onDetails }: { drivers: ProfDriver[]; fromKey: string; toKey: string; label: string; onDetails: () => void }) {
  const queries = useQueries({ queries: drivers.map((d) => driverBalanceQuery(d.id)) });
  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Balans per werknemer · <span className="inline-block first-letter:uppercase">{label}</span></CardTitle>
        <Button size="sm" variant="outline" onClick={onDetails}>Details</Button>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {drivers.map((d, i) => {
          const { data, isError } = queries[i];
          const b = data && periodBalance(data, fromKey, toKey);
          return (
            <div key={d.id} className="rounded-lg border border-border p-4">
              <p className="font-medium">{d.name}</p>
              {b ? (<>
                <p className={cn("text-2xl font-bold tabular-nums", b.balance >= 0 ? POS : NEG)}>{eur(b.balance)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Opbrengst {eur(b.revenue)} · Kosten {eur(b.cost)}
                  {Math.abs(b.moves) >= 0.01 && ` · Correcties en terugbetalingen ${eur(b.moves)}`}
                </p>
              </>) : <p className="text-sm text-muted-foreground">{isError ? "Kon niet geladen worden. Vernieuw de pagina." : "Laden…"}</p>}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
