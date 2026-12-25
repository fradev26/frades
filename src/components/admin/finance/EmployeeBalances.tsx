import { useQueries } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { driverBalanceQuery } from "@/hooks/useDriverBalance";
import { computeCurrentAccount, currentAccountNote } from "@/lib/currentAccount";
import { totalBalance } from "@/lib/driverBalance";
import { getOperationalDateString } from "@/lib/operationalTime";
import type { ProfDriver } from "@/lib/profitability";
import { cn } from "@/lib/utils";
import { MONTHS, NEG, POS } from "./shared";

/** Balance per employee over all months together: the same figure as the outstanding balance on the balances tab. */
export function EmployeeBalances({ drivers, onDetails }: { drivers: ProfDriver[]; onDetails: () => void }) {
  const month = getOperationalDateString().slice(0, 7);
  const queries = useQueries({ queries: drivers.map((d) => driverBalanceQuery(d.id)) });
  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">Balans per werknemer</CardTitle>
          <p className="text-sm text-muted-foreground">Alle maanden samen, t.e.m. {MONTHS[+month.slice(5) - 1]} {month.slice(0, 4)}. Verandert niet mee met de gekozen periode.</p>
        </div>
        <Button size="sm" variant="outline" onClick={onDetails}>Details</Button>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {drivers.map((d, i) => {
          const { data, isError } = queries[i];
          const t = data && totalBalance(data, month);
          const note = data && currentAccountNote(computeCurrentAccount(data.current_account), d.name, "admin");
          return (
            <div key={d.id} className="rounded-lg border border-border p-4">
              <p className="font-medium">{d.name}</p>
              {t ? (<>
                <p className={cn("text-2xl font-bold tabular-nums", t.balance >= 0 ? POS : NEG)}>{eur(t.balance)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Opbrengst {eur(t.revenue)} · Kosten {eur(t.cost)}
                  {Math.abs(t.moves) >= 0.01 && ` · Correcties en terugbetalingen ${eur(t.moves)}`}
                </p>
                {t.stale && <p className={cn("text-xs mt-1", NEG)}>Het vastgezette startsaldo is verouderd. Herbereken het bij Saldo's.</p>}
                {note && <p className="text-xs text-muted-foreground mt-1">Apart daarvan, {note}</p>}
              </>) : <p className="text-sm text-muted-foreground">{isError ? "Kon niet geladen worden. Vernieuw de pagina." : "Laden…"}</p>}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
