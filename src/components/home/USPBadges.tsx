import { Wifi, Droplets, Plane } from "lucide-react";
import { useTranslation } from "react-i18next";

const USPBadges = () => {
  const { t } = useTranslation('home');

  const usps = [
    { icon: Wifi, label: t('uspWifi') },
    { icon: Droplets, label: t('uspWater') },
    { icon: Plane, label: t('uspFlightTracking') },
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