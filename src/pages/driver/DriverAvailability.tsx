import { User, LogOut, ArrowLeft, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DriverAvailabilityGrid } from "@/components/driver/DriverAvailabilityGrid";
import fradesLogo from "@/assets/frades-logo.png";
import { useCurrentDriver } from "@/hooks/useCurrentDriver";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate, Link } from "react-router-dom";
import { Loader2, AlertTriangle } from "lucide-react";

const DriverAvailability = () => {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { data: currentDriver, isLoading } = useCurrentDriver();

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Laden...</p>
        </div>
      </div>
    );
  }

  if (!currentDriver) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Geen chauffeur account</h2>
            <p className="text-muted-foreground mb-4">
              Je bent niet geregistreerd als chauffeur.
            </p>
            <Button onClick={handleSignOut}>Uitloggen</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Link to="/chauffeur">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <img src={fradesLogo} alt="FRADES" className="h-10" />
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-foreground">
                  {currentDriver.profile?.full_name || currentDriver.profile?.email}
                </p>
                {currentDriver.vehicle && (
                  <p className="text-xs text-muted-foreground">
                    Wagen: {currentDriver.vehicle.license_plate}
                  </p>
                )}
              </div>
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground" />
              </div>
              <Button variant="ghost" size="icon" onClick={handleSignOut}>
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Mijn Beschikbaarheid
            </CardTitle>
            <CardDescription>
              Stel je wekelijkse werkuren in. Klik op een dag om de volledige dag te selecteren, of sleep over uren om specifieke tijden te kiezen.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DriverAvailabilityGrid driverId={currentDriver.id} />
          </CardContent>
        </Card>

        {/* Quick tips */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Tips
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>• Klik op een dagnaam (Ma, Di, etc.) om de hele dag te selecteren of deselecteren</p>
            <p>• Sleep over meerdere uren om snel een tijdsblok te selecteren</p>
            <p>• Je ontvangt alleen ritten tijdens je beschikbare uren</p>
            <p>• Wijzigingen zijn direct actief na opslaan</p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default DriverAvailability;
