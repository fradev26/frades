import { useMemo, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, CartesianGrid } from "recharts";
import { Flame, Trophy, Target, Clock, Flag, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { getOperationalDateString, addDays as addDaysOp } from "@/lib/operationalTime";
import {
  bestMonthHourly, computeBalance, forecast, hoursNeeded, monthResults, motivation, uberHourly, weekResults,
  type BalanceData, type HourlyRate,
} from "@/lib/driverBalance";
import { cn } from "@/lib/utils";

export const eurB = (v: number, d = 0) =>
  new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR", minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const dateNl = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
const SHORT = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const POS = "text-green-600 dark:text-green-400";
const TYPE_LABEL = { startsaldo: "Startsaldo", correctie: "Correctie", terugbetaling: "Terugbetaling" } as const;

export function useBalanceView(data: BalanceData | undefined) {
  return useMemo(() => {
    if (!data) return null;
    const today = getOperationalDateString();
    const state = computeBalance(data, today.slice(0, 7));
    const mr = monthResults(data);
    const weeks = weekResults(data, today);
    const fc = forecast(state.balance, weeks, mr, today, data.settings?.exit_date ?? null);
    const mo = motivation(data, state, weeks, fc);
    const monthCosts = data.months.map((m) => ({ month: m.month, total: m.shared + m.direct }));
    return { today, state, mr, weeks, fc, mo, monthCosts };
  }, [data]);
}

const Box = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("rounded-lg border border-border p-4 space-y-2", className)}>{children}</div>
);

/** Saldo + prognose + motivatie voor één chauffeur. Enkel vergelijking met zichzelf, nooit met anderen. */
export function BalanceMotivation({ data, showCosts = true }: { data: BalanceData; showCosts?: boolean }) {
  const v = useBalanceView(data);
  if (!v) return null;
  const { state, fc, mo, monthCosts } = v;
  if (!state.hasStart) {
    return <p className="text-sm text-muted-foreground">Nog geen saldo vastgezet.</p>;
  }
  const debt = state.balance < 0;
  const wk = mo.thisWeek;

  return (
    <div className="space-y-4">
      <Box>
        <p className="text-xs text-muted-foreground">{debt ? "Nog af te lossen" : "Openstaand saldo"}</p>
        <p className={cn("text-3xl font-bold tabular-nums", !debt && POS)}>{eurB(debt ? -state.balance : state.balance)}</p>
        {mo.repaidFraction != null && (
          <div className="space-y-1 pt-1">
            <Progress value={mo.repaidFraction * 100} className="h-3" />
            <div className="flex justify-between text-xs">
              {mo.milestones.map((m) => (
                <span key={m.pct} className={cn("flex items-center gap-1", m.reached ? "font-semibold text-foreground" : "text-muted-foreground")}>
                  {m.reached && <Flag className="h-3 w-3" />}{m.pct}%
                </span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{Math.round(mo.repaidFraction * 100)}% van het startsaldo ({eurB(-Number(state.start!.amount))}) afgelost</p>
          </div>
        )}
      </Box>

      {wk && (
        <Box>
          <p className="text-sm font-medium flex items-center gap-2"><TrendingUp className="h-4 w-4" />Deze week</p>
          <p className="text-2xl font-semibold tabular-nums">{eurB(wk.revenue)}</p>
          {mo.reference > 0 && (mo.aboveReference
            ? <p className={cn("text-sm font-medium", POS)}>{eurB(mo.diff)} ({mo.pct != null ? `+${Math.round(mo.pct)}%` : ""}) boven je gemiddelde</p>
            : <p className="text-sm text-muted-foreground">Nog {eurB(-mo.diff)} om je gemiddelde van {eurB(mo.reference)} te halen.</p>)}
          {debt && (
            <p className="text-sm">
              Deze week {eurB(mo.repaidThisWeek)} afgelost · nog {eurB(mo.remaining)} te gaan
              {mo.weeksGained != null && mo.weeksGained >= 0.1 && <> · je nulpunt schuift {new Intl.NumberFormat("nl-BE", { maximumFractionDigits: 1 }).format(mo.weeksGained)} weken naar voren</>}
            </p>
          )}
          <div className="flex flex-wrap gap-4 text-sm pt-1">
            {mo.streak > 0 && <span className="flex items-center gap-1"><Flame className="h-4 w-4" />{mo.streak} {mo.streak === 1 ? "week" : "weken op rij"} beter</span>}
            {mo.hourly != null && <span className="flex items-center gap-1"><Clock className="h-4 w-4" />{eurB(mo.hourly, 2)}/u{mo.referenceHourly ? ` (gem. ${eurB(mo.referenceHourly, 2)}/u)` : ""}</span>}
          </div>
        </Box>
      )}

      {mo.weekGoal > 0 && (
        <Box>
          <p className="text-sm font-medium flex items-center gap-2"><Target className="h-4 w-4" />Weekdoel {eurB(mo.weekGoal)}</p>
          <Progress value={mo.goalProgress * 100} className="h-3" />
          <p className="text-xs text-muted-foreground">
            {mo.goalProgress >= 1 ? "Weekdoel gehaald." : `Nog ${eurB(Math.max(0, mo.weekGoal - (wk?.revenue ?? 0)))} deze week${fc.exit && debt ? " om op schema te blijven voor je nulpunt" : ""}.`}
          </p>
        </Box>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Box><p className="text-xs text-muted-foreground flex items-center gap-1"><Trophy className="h-3 w-3" />Beste dag</p>
          <p className="font-semibold tabular-nums">{mo.bestDay ? eurB(mo.bestDay.revenue) : "—"}</p>
          {mo.bestDay && <p className="text-xs text-muted-foreground">{dateNl(mo.bestDay.date)}</p>}</Box>
        <Box><p className="text-xs text-muted-foreground flex items-center gap-1"><Trophy className="h-3 w-3" />Beste week</p>
          <p className="font-semibold tabular-nums">{mo.bestWeek ? eurB(mo.bestWeek.revenue) : "—"}</p>
          {mo.bestWeek && <p className="text-xs text-muted-foreground">week van {dateNl(mo.bestWeek.weekStart)}</p>}</Box>
      </div>

      {debt && (
        <Box>
          <p className="text-sm font-medium">Prognose nulpunt</p>
          {fc.scenarios.map((s) => (
            <div key={s.key} className="flex justify-between gap-2 text-sm">
              <span className="text-muted-foreground">{s.label} <span className="text-xs">({eurB(s.weeklyResult)}/week)</span></span>
              <span className="font-medium text-right">{s.zeroDate ? dateNl(s.zeroDate) : "geen nulpunt bij dit tempo"}</span>
            </div>
          ))}
          {fc.exit && (
            <div className="border-t border-border pt-2 text-sm space-y-1">
              <p>Op je uitstapdatum ({dateNl(fc.exit.date)}) verwacht saldo: <span className="font-semibold tabular-nums">{eurB(fc.exit.expectedBalance)}</span></p>
              <p className="text-muted-foreground">Nodig om tegen dan op € 0 te staan: {eurB(fc.exit.neededRevenuePerWeek)} omzet per week · {eurB(fc.exit.neededRevenuePerWorkday)} per werkdag</p>
            </div>
          )}
        </Box>
      )}

      {state.series.length > 1 && (
        <Box>
          <p className="text-sm font-medium">Verloop saldo</p>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.series.map((s) => ({ name: `${SHORT[+s.month.slice(5) - 1]} ${s.month.slice(2, 4)}`, saldo: Math.round(s.balance) }))}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(x) => `€${x}`} />
                <Tooltip formatter={(x: number) => eurB(x)} contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <ReferenceLine y={0} className="stroke-border" />
                <Line dataKey="saldo" name="Saldo" stroke="hsl(var(--foreground))" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Box>
      )}

      {showCosts && monthCosts.length > 0 && (
        <Box>
          <p className="text-sm font-medium">Jouw kost per maand</p>
          {monthCosts.slice(-6).map((m) => (
            <div key={m.month} className="flex justify-between text-sm"><span className="capitalize">{SHORT[+m.month.slice(5) - 1]} {m.month.slice(0, 4)}</span><span className="tabular-nums">{eurB(m.total, 2)}</span></div>
          ))}
        </Box>
      )}

      <Box>
        <p className="text-sm font-medium">Bewegingen</p>
        {data.entries.map((e) => (
          <div key={e.id} className={cn("text-sm flex justify-between gap-2", e.revoked_at && "text-muted-foreground line-through")}>
            <span>{TYPE_LABEL[e.type]} · {SHORT[+e.month.slice(5) - 1]} {e.month.slice(0, 4)}{e.note ? ` · ${e.note}` : ""}</span>
            <span className="tabular-nums">{eurB(e.amount, 2)}</span>
          </div>
        ))}
        {data.entries.filter((e) => e.revoked_at).map((e) => (
          <p key={`r${e.id}`} className="text-xs text-muted-foreground">{TYPE_LABEL[e.type]} ingetrokken: {e.revoke_reason}</p>
        ))}
      </Box>
    </div>
  );
}
