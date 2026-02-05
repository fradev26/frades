import { Wifi, Droplets, Plane } from "lucide-react";

const USPBadges = () => {
  const usps = [
    { icon: Wifi, label: "Gratis Wi-Fi" },
    { icon: Droplets, label: "Water aan boord" },
    { icon: Plane, label: "Flight tracking" },
  ];

  return (
    <div className="flex flex-wrap justify-center gap-4 md:gap-6">
      {usps.map((usp, index) => {
        const Icon = usp.icon;
        return (
          <div key={index} className="flex items-center gap-2 text-sm md:text-base font-medium text-foreground">
            <Icon className="w-5 h-5 text-success" />
            {usp.label}
          </div>
        );
      })}
    </div>
  );
};

export default USPBadges;
