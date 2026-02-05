import { useNavigate } from "react-router-dom";
import { ArrowLeft, User, Car, Star, Phone, Mail, CreditCard, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrentDriver } from "@/hooks/useCurrentDriver";
import { useAuth } from "@/hooks/useAuth";
import fradesLogo from "@/assets/frades-logo.png";

const DriverProfile = () => {
  const navigate = useNavigate();
  const { t } = useTranslation("driver");
  const { signOut } = useAuth();
  const { data: driver, isLoading } = useCurrentDriver();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!driver) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground mb-4">{t("dashboard.noDriverAccount")}</p>
            <Button onClick={handleSignOut}>{t("actions.signOut")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center h-14 gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/chauffeur")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <img src={fradesLogo} alt="FRADES" className="h-8" />
            <div className="flex-1">
              <h1 className="font-semibold text-foreground">{t("profile.title")}</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Profile Avatar */}
        <div className="flex flex-col items-center">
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
              <span className="text-sm font-medium">{driver.profile?.email}</span>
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
        <Button variant="outline" className="w-full" onClick={handleSignOut}>
          {t("actions.signOut")}
        </Button>
      </main>
    </div>
  );
};

export default DriverProfile;
