import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings, Bell, Globe, Volume2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const Preferences = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1 pt-24 pb-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <h1 className="text-3xl font-bold text-foreground mb-8">Preferences</h1>
          
          {/* Notifications */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notificaties
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="email-notifications" className="flex-1">
                  E-mail notificaties
                  <p className="text-sm text-muted-foreground font-normal">
                    Ontvang updates over je ritten via e-mail
                  </p>
                </Label>
                <Switch id="email-notifications" defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="sms-notifications" className="flex-1">
                  SMS notificaties
                  <p className="text-sm text-muted-foreground font-normal">
                    Ontvang SMS-berichten over je ritten
                  </p>
                </Label>
                <Switch id="sms-notifications" />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="marketing" className="flex-1">
                  Marketing
                  <p className="text-sm text-muted-foreground font-normal">
                    Ontvang aanbiedingen en nieuws
                  </p>
                </Label>
                <Switch id="marketing" />
              </div>
            </CardContent>
          </Card>
          
          {/* Language */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Taal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Select defaultValue="nl">
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecteer taal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="nl">Nederlands</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="de">Deutsch</SelectItem>
                  <SelectItem value="fr">Français</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>
          
          {/* Ride Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Volume2 className="w-5 h-5" />
                Ritvoorkeuren
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="silent-ride" className="flex-1">
                  Stille rit
                  <p className="text-sm text-muted-foreground font-normal">
                    Geef de voorkeur aan een rustige rit
                  </p>
                </Label>
                <Switch id="silent-ride" />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="music" className="flex-1">
                  Muziek aan
                  <p className="text-sm text-muted-foreground font-normal">
                    Standaard muziek tijdens de rit
                  </p>
                </Label>
                <Switch id="music" defaultChecked />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Preferences;
