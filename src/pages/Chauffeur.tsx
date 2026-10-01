import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { DriverChatsSheet } from "@/components/driver/DriverChatsSheet";
import { useTranslation } from "react-i18next";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import fradesLogo from "@/assets/frades-logo.png";
import { useCurrentDriver } from "@/hooks/useCurrentDriver";
import { useDriverRides } from "@/hooks/useDriverRides";
import { useAuth } from "@/hooks/useAuth";
import { useSessionKeepAlive } from "@/hooks/useSessionKeepAlive";
import { DriverBottomNav, DriverTab } from "@/components/driver/DriverBottomNav";
import { DayPlanningTab } from "@/components/driver/tabs/DayPlanningTab";
import { WeekPlanningTab } from "@/components/driver/tabs/WeekPlanningTab";
import { EarningsTab } from "@/components/driver/tabs/EarningsTab";
import { ProfileTab } from "@/components/driver/tabs/ProfileTab";
import { WaybillTab } from "@/components/driver/tabs/WaybillTab";
import { RideTrackIndicator } from "@/components/driver/RideTrackIndicator";

const Chauffeur = () => {
  const navigate = useNavigate();
  const { t } = useTranslation("driver");
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const { data: currentDriver, isLoading: isLoadingDriver } = useCurrentDriver();
  const { pendingRides, isLoading: isLoadingRides } = useDriverRides();

  const [activeTab, setActiveTab] = useState<DriverTab>("day");

  // Keep session alive when driver is online or on a ride
  const driverIsActive = currentDriver?.status === "online" || currentDriver?.status === "on_ride";
  useSessionKeepAlive(driverIsActive);

  const handleSignOut = async () => {
    await signOut();
    queryClient.clear();
    navigate("/auth");
  };

  const isLoading = isLoadingDriver || isLoadingRides;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">{t("dashboard.loading")}</p>
        </div>
      </div>
    );
  }

  // Check if user is a driver
  if (!currentDriver) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-12 h-12 text-warning mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">{t("dashboard.noDriverAccount")}</h2>
            <p className="text-muted-foreground mb-4">
              {t("dashboard.contactAdmin")}
            </p>
            <Button onClick={handleSignOut}>{t("actions.signOut")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const hasVehicle = !!currentDriver.vehicle_id && !!currentDriver.vehicle;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header - Simplified */}
      <header className="bg-background border-b border-border sticky top-0 z-50 pt-safe">
        <div className="container mx-auto px-4">
          <div className="relative flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <Link to="/"><img src={fradesLogo} alt="FRADES" className="h-8" /></Link>
            </div>

            {/* Status indicator in center */}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                currentDriver.status === "online" ? "bg-green-500" :
                currentDriver.status === "on_ride" ? "bg-primary animate-pulse" :
                currentDriver.status === "break" ? "bg-warning" :
                "bg-muted-foreground"
              }`} />
              <span className="text-xs text-muted-foreground">
                {t(`status.${currentDriver.status === "on_ride" ? "onRide" : currentDriver.status}`)}
              </span>
            </div>

            {/* Chat + License plate */}
            <div className="flex items-center gap-2">
              <DriverChatsSheet />
              {hasVehicle && (
                <span className="text-xs font-mono text-muted-foreground">
                  {currentDriver.vehicle?.license_plate}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Tab Content */}
      <main className="container mx-auto px-4 py-4">
        <RideTrackIndicator driverId={currentDriver.id} />
        {activeTab === "day" && <DayPlanningTab driver={currentDriver} onNavigateToWeek={() => setActiveTab("week")} />}
        {activeTab === "week" && <WeekPlanningTab driver={currentDriver} />}
        {activeTab === "waybill" && <WaybillTab />}
        {activeTab === "earnings" && <EarningsTab driver={currentDriver} />}
        {activeTab === "profile" && <ProfileTab driver={currentDriver} />}
      </main>

      {/* Bottom Navigation */}
      <DriverBottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        pendingCount={pendingRides.length}
      />
    </div>
  );
};

export default Chauffeur;
