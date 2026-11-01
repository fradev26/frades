// ============= Full file contents =============

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMyBalance } from "@/hooks/useDriverBalance";
import { BalanceMotivation } from "@/components/balance/BalanceMotivation";

/** Alleen-lezen: eigen saldo, prognose en motivatie. Data komt enkel van de eigen chauffeur (server). */
export function MyBalanceCard() {
  const { data, isLoading, error } = useMyBalance();
  if (error) return null;
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Mijn saldo</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !data ? <p className="text-sm text-muted-foreground">Laden…</p> : (
          <BalanceMotivation
            data={data}
            showMovements={false}
            currentAccount={{ perspective: "driver", showMovements: true }}
          />
        )}
      </CardContent>
    </Card>
  );
}
