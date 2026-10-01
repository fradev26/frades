import { APP_VERSION } from "@/lib/updateBlockers";
import { useState } from "react";
import { User, Car, Star, Phone, Mail, CreditCard, LogOut, Save } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/useAuth";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";
import { useDriverRatingProfile } from "@/hooks/useDriverRatingProfile";
import { toast } from "sonner";

interface ProfileTabProps {
  driver: CurrentDriverData;
}

export const ProfileTab = ({ driver }: ProfileTabProps) => {
  const navigate = useNavigate();
  const { t } = useTranslation("driver");
  const { signOut } = useAuth();
  const { data: ratingProfile, updateUberRating } = useDriverRatingProfile();

  const [uberRating, setUberRating] = useState<string>(
    driver.uber_rating?.toString() || ""
  );
  const [uberCount, setUberCount] = useState<string>(
    driver.uber_total_ratings?.toString() || "0"
  );

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  const handleSaveUber = () => {
    const rating = parseFloat(uberRating);
    const count = parseInt(uberCount, 10);
    if (isNaN(rating) || rating < 0 || rating > 5) {
      toast.error("Rating must be between 0 and 5");
      return;
    }
    if (isNaN(count) || count < 0) {
      toast.error("Count must be 0 or more");
      return;
    }
    updateUberRating.mutate(
      { rating, totalRatings: count },
      { onSuccess: () => toast.success(t("profile.saveUberRating") + " ✓") }
    );
  };

  const maxDistCount = Math.max(
    1,
    ...(ratingProfile?.distribution.map((d) => d.count) || [1])
  );

  return (
    <div className="space-y-4">
      {/* Combined Rating Header */}
      <Card>
        <CardContent className="pt-6 flex flex-col items-center">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-5xl font-bold text-foreground">
              {ratingProfile ? ratingProfile.combinedAverage.toFixed(2) : driver.rating?.toFixed(1) || "-"}
            </span>
            <Star className="w-8 h-8 fill-warning text-warning" />
          </div>
          <p className="text-sm text-muted-foreground">
            {t("profile.basedOnRatings", {
              count: ratingProfile?.combinedTotal || driver.total_rides || 0,
            })}
          </p>
        </CardContent>
      </Card>

      {/* Frades Rating Distribution */}
      {ratingProfile && ratingProfile.fradesCount > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">{t("profile.ratingDistribution")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {ratingProfile.distribution.map((d) => (
              <div key={d.star} className="flex items-center gap-3">
                <span className="text-sm w-6 text-right text-muted-foreground">{d.star}★</span>
                <Progress
                  value={maxDistCount > 0 ? (d.count / maxDistCount) * 100 : 0}
                  className="flex-1 h-2"
                />
                <span className="text-sm w-8 text-muted-foreground">{d.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Uber Rating Input */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{t("profile.uberRating")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">{t("profile.uberRating")}</Label>
              <Input
                type="number"
                min="0"
                max="5"
                step="0.01"
                value={uberRating}
                onChange={(e) => setUberRating(e.target.value)}
                placeholder="4.95"
              />
            </div>
            <div>
              <Label className="text-xs">{t("profile.uberTotalRatings")}</Label>
              <Input
                type="number"
                min="0"
                step="1"
                value={uberCount}
                onChange={(e) => setUberCount(e.target.value)}
                placeholder="500"
              />
            </div>
          </div>
          <Button
            size="sm"
            className="w-full gap-2"
            onClick={handleSaveUber}
            disabled={updateUberRating.isPending}
          >
            <Save className="w-4 h-4" />
            {t("profile.saveUberRating")}
          </Button>
        </CardContent>
      </Card>

      {/* Profile Avatar */}
      <div className="flex flex-col items-center py-2">
        <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-2">
          <User className="w-8 h-8 text-muted-foreground" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">
          {driver.profile?.full_name || driver.profile?.email}
        </h2>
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
      <p className="text-center text-xs text-muted-foreground">Versie {APP_VERSION}</p>
    </div>
  );
};
