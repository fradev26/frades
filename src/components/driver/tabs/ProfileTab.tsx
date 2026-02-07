import { User, Car, Star, Phone, Mail, CreditCard, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";

interface ProfileTabProps {
  driver: CurrentDriverData;
}

export const ProfileTab = ({ driver }: ProfileTabProps) => {
  const navigate = useNavigate();
  const { t } = useTranslation("driver");
  const { signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <div className="space-y-4">
      {/* Profile Avatar */}
      <div className="flex flex-col items-center py-4">
        <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center mb-3">
          <User className="w-10 h-10 text-muted-foreground" />
        </div>
        <h2 className="text-xl font-semibold text-foreground">
          {driver.profile?.full_name || driver.profile?.email}
        </h2>
        {driver.rating && (
          <div className="flex items-center gap-1 mt-1">
            <Star className="w-4 h-4 fill-warning text-warning" />
            <span className="text-sm font-medium">{driver.rating.toFixed(1)}</span>
            <span className="text-sm text-muted-foreground">
              ({driver.total_rides || 0} {t("profile.totalRides").toLowerCase()})
            </span>
          </div>
        )}
      </div>

      {/* Personal Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <User className="w-4 h-4" />
            {t("profile.personalInfo")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-border">
            <span className="text-sm text-muted-foreground">{t("profile.name")}</span>
            <span className="text-sm font-medium">{driver.profile?.full_name || t("profile.notProvided")}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <Mail className="w-3 h-3" />
              {t("profile.email")}
            </span>
            <span className="text-sm font-medium truncate max-w-[180px]">{driver.profile?.email}</span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-border">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <Phone className="w-3 h-3" />
              {t("profile.phone")}
            </span>
            <span className="text-sm font-medium">{driver.profile?.phone || t("profile.notProvided")}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <CreditCard className="w-3 h-3" />
              {t("profile.licenseNumber")}
            </span>
            <span className="text-sm font-medium">{driver.license_number || t("profile.notProvided")}</span>
          </div>
        </CardContent>
      </Card>

      {/* Vehicle Info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Car className="w-4 h-4" />
            {t("profile.vehicleInfo")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {driver.vehicle ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">{t("profile.licensePlate")}</span>
                <span className="text-sm font-medium font-mono">{driver.vehicle.license_plate}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">{t("profile.brand")}</span>
                <span className="text-sm font-medium">{driver.vehicle.brand || "-"}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">{t("profile.model")}</span>
                <span className="text-sm font-medium">{driver.vehicle.model}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">{t("profile.color")}</span>
                <span className="text-sm font-medium">{driver.vehicle.color || "-"}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">{t("profile.seats")}</span>
                <span className="text-sm font-medium">{driver.vehicle.seats}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              {t("profile.noVehicle")}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Sign Out Button */}
      <Button variant="outline" className="w-full gap-2" onClick={handleSignOut}>
        <LogOut className="w-4 h-4" />
        {t("actions.signOut")}
      </Button>
    </div>
  );
};
