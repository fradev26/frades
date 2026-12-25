import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { computeMonth, type ProfCost, type ProfDriver, type ProfReceipt, type ProfRide, type ProfSplit } from "./profitability";
import { balanceMonthCost } from "./driverBalance";

// Explicit opt-in: read-only integration test against the actual database.
const query = (sql: string) => JSON.parse(execFileSync("lovable", ["supabase", "query", "--environment", "production", sql], { encoding: "utf8" }));
describe.skipIf(process.env.RUN_COST_SQL_TESTS !== "1")("SQL / TypeScript kostenpariteit", () => {
  it("de toegepaste SQL en beide TypeScript-berekeningen geven dezelfde 24 maandkosten", () => {
    const rows = query(`select jsonb_build_object(
      'drivers',(select jsonb_agg(jsonb_build_object('id',id,'name',id::text,'rating',0)) from drivers),
      'costs',(select jsonb_agg(jsonb_build_object('monthKey',to_char(month,'YYYY-MM'),'amount',amount,'driver_id',driver_id,'allocation',allocation)) from monthly_costs),
      'receipts',(select jsonb_agg(jsonb_build_object('monthKey',to_char(date,'YYYY-MM'),'amount',amount,'driver_id',driver_id,'hours_worked',hours_worked,'km',km_driven)) from driver_daily_receipts),
      'rides',(select jsonb_agg(jsonb_build_object('driver_id',driver_id,'status',status,'price',price,'monthKey',to_char((pickup_time at time zone 'Europe/Brussels')-interval '4 hours','YYYY-MM'))) from rides where status='completed'),
      'splits',(select jsonb_agg(jsonb_build_object('startKey',to_char(start_month,'YYYY-MM'),'endKey',to_char(end_month,'YYYY-MM'),'driverIds',driver_ids,'carBaseId',car_base_driver_id)) from cost_split_periods),
      'body',(select prosrc from pg_proc where oid='public.monthly_driver_cost_share(date)'::regprocedure)) as data`);
    const data = rows[0].data as { drivers: ProfDriver[]; costs: ProfCost[]; receipts: ProfReceipt[]; rides: ProfRide[]; splits: ProfSplit[]; body: string };
    // Execute the exact deployed function body as a SELECT: the private helper itself
    // intentionally cannot be called by the read-only database inspection role.
    const body = data.body.trim().replace(/;$/, "").replace(/p_month/g, "m.month");
    const sql = query(`select to_char(m.month,'YYYY-MM') as month_key,s.* from generate_series(date '2026-04-01',date '2026-11-01',interval '1 month') m(month) cross join lateral (${body}) s(driver_id,shared_equal,shared_km,direct,km_share,km_fallback,has_km_cost,own_km)`);
    expect(sql).toHaveLength(24);
    for (const row of sql) {
      const result = computeMonth(row.month_key, data.drivers, data.rides, data.receipts, data.costs, data.splits).results.find((r) => r.id === row.driver_id);
      expect(result).toBeDefined();
      const ownMonth = { month: row.month_key, shared: 0, shared_equal: Number(row.shared_equal), shared_km: Number(row.shared_km), direct: Number(row.direct), external: 0 };
      expect(balanceMonthCost(ownMonth)).toBeCloseTo(result?.cost ?? NaN, 8);
      expect(Number(row.shared_km)).toBeCloseTo(result?.variableCost ?? NaN, 8);
    }
  }, 60000);
  it("interne functies blijven ontoegankelijk voor chauffeurs en anonieme bezoekers", () => {
    const [row] = query(`select has_function_privilege('authenticated','public.monthly_driver_cost_share(date)','EXECUTE') as helper,
      has_function_privilege('authenticated','public.driver_balance_data(uuid)','EXECUTE') as data,
      has_function_privilege('anon','public.monthly_driver_cost_share(date)','EXECUTE') as anonymous`);
    expect(row).toEqual({ helper: false, data: false, anonymous: false });
  }, 60000);
});