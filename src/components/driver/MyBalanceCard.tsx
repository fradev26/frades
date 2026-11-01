import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useMyBalance } from "@/hooks/useDriverBalance";
import { BalanceMotivation, eurB } from "@/components/balance/BalanceMotivation";
import { CA_TYPE_LABEL, computeCurrentAccount, currentAccountText } from "@/lib/currentAccount";
import { cn } from "@/lib/utils";

const SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const dateNl = (s: string) => { const [y, m, d] = s.split("-"); return `${Number(d)} ${SHORT[Number(m) - 1]} ${y}`; };

/** Alleen-lezen rekening courant van de eigen chauffeur; los van het openstaand saldo. */
function CurrentAccountLine({ data }: { data: NonNullable<ReturnType<typeof useMyBalance>["data"]> }) {
  const [open, setOpen] = useState(false);
  const ca = computeCurrentAccount(data.current_account);
  if (!ca.hasEntries) return null;
  const active = ca.entries.filter((e) => !e.revoked_at);
  return (
    <div className="rounded-lg border border-border p-4 space-y-2">
      <p className="text-xs text-muted-foreground">Rekening courant</p>
      <p className="text-sm font-semibold">{currentAccountText(ca.balance, "", "driver")}</p>
      {active.length > 0 && (
        <>
          <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
            {open ? "Verberg bewegingen" : `Toon bewegingen (${active.length})`}
          </button>
          {open && active.slice(-10).reverse().map((e) => (
            <div key={e.id} className="text-sm flex justify-between gap-2">
              <span className="text-muted-foreground">{dateNl(e.date)} · {CA_TYPE_LABEL[e.type]}{e.note ? ` · ${e.note}` : ""}</span>
              <span className="tabular-nums">{eurB(e.amount, 2)}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/** Alleen-lezen: eigen saldo, prognose en motivatie. Data komt enkel van de eigen chauffeur (server). */
export function MyBalanceCard() {
  const { data, isLoading, error } = useMyBalance();
  if (error) return null;
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Mijn saldo</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {isLoading || !data ? <p className="text-sm text-muted-foreground">Laden…</p> : (
          <>
            <BalanceMotivation data={data} showMovements={false} />
            <CurrentAccountLine data={data} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
