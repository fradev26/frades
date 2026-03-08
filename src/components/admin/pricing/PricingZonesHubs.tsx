import { PricingHubs } from "./PricingHubs";
import { PricingZoneTiers } from "./PricingZoneTiers";

export function PricingZonesHubs() {
  return (
    <div className="space-y-8">
      <PricingHubs />
      <PricingZoneTiers />
    </div>
  );
}
