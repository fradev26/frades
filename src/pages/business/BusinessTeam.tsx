import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessRiders } from "@/hooks/useBusinessRiders";
import { useTranslation } from "react-i18next";
import { InviteRiderDialog } from "@/components/business/InviteRiderDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, UserX, UserCheck } from "lucide-react";
import { format } from "date-fns";
import { enUS, nl, fr, de } from "date-fns/locale";
import type { Locale } from "date-fns";

const dateFnsLocales: Record<string, Locale> = { en: enUS, nl, fr, de };

export default function BusinessTeam() {
  const { riders, isLoading, revokeRider, reactivateRider } = useBusinessRiders();
  const { t, i18n } = useTranslation('business');
  const locale = dateFnsLocales[i18n.language] || enUS;

  return (
    <BusinessLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t('team.title')}</h1>
            <p className="text-muted-foreground mt-1">{t('team.subtitle')}</p>
          </div>
          <InviteRiderDialog />
        </div>

        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground">{t('team.loading')}</div>
        ) : riders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 space-y-4">
              <Users className="h-12 w-12 text-muted-foreground/50" />
              <p className="text-muted-foreground">{t('team.noMembers')}</p>
              <InviteRiderDialog />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {riders.map((rider: any) => (
              <Card key={rider.id} className="hover:border-primary/20 transition-colors">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {rider.rider_profile?.full_name || t('team.unknown')}
                        </span>
                        <Badge
                          variant={rider.status === "active" ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {rider.status === "active" ? t('team.active') : t('team.deactivated')}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {rider.rider_profile?.email}
                        {rider.rider_profile?.phone && ` · ${rider.rider_profile.phone}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t('team.invitedOn')} {format(new Date(rider.invited_at), "d MMM yyyy", { locale })}
                      </p>
                    </div>
                    <div>
                      {rider.status === "active" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => revokeRider.mutate(rider.id)}
                          disabled={revokeRider.isPending}
                        >
                          <UserX className="h-4 w-4 mr-1" />
                          {t('team.deactivate')}
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => reactivateRider.mutate(rider.id)}
                          disabled={reactivateRider.isPending}
                        >
                          <UserCheck className="h-4 w-4 mr-1" />
                          {t('team.reactivate')}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </BusinessLayout>
  );
}
