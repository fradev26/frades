// The activities FRADES offers, for the admin only. The id is what apex_revenue.brand and monthly_costs.activity store.
import type { OverviewMonth } from "./companyOverview";
import { VAT_RATE, type ProfCost } from "./profitability";

export const ACTIVITIES = [
  { id: "Taxi", label: "Taxi", slug: "taxi", vatRate: VAT_RATE },
  { id: "Detailing", label: "Detailing", slug: "detailing", vatRate: 0.21 },
  { id: "Collection Care", label: "Collection Care", slug: "collection-care", vatRate: 0.21 },
  { id: "Privé vervoer", label: "Privé vervoer", slug: "prive-vervoer", vatRate: 0.21 },
  { id: "Tracker", label: "Apex Tracker", slug: "tracker", vatRate: 0.21 },
] as const;
export type Activity = (typeof ACTIVITIES)[number];
export type ActivityId = Activity["id"];
export const activityPath = (a: Activity) => `/admin/activiteiten/${a.slug}`;

type Revenue = Pick<OverviewMonth, "taxiRevenue" | "apexByBrand" | "apexExternal">;
/** Revenue excl. BTW of one activity. Over all activities this adds up to totalRevenue. */
export const activityRevenue = (r: Revenue, id: ActivityId) =>
  id === "Taxi" ? r.taxiRevenue : (r.apexByBrand[id] ?? 0) + (id === "Tracker" ? r.apexExternal : 0);

export interface ActivityResult { activity: Activity; revenue: number; cost: number; result: number }
/** Per activity its revenue minus the costs assigned to it. Costs without an activity are only in generalCost. */
export function activityResults(r: Revenue, costs: ProfCost[], monthKeys: string[]) {
  const inPeriod = costs.filter((c) => monthKeys.includes(c.monthKey));
  const sum = (id: string | null) => inPeriod.filter((c) => (c.activity ?? null) === id).reduce((s, c) => s + c.amount, 0);
  const rows: ActivityResult[] = ACTIVITIES.map((activity) => {
    const revenue = activityRevenue(r, activity.id), cost = sum(activity.id);
    return { activity, revenue, cost, result: revenue - cost };
  });
  return { rows, generalCost: sum(null) };
}
