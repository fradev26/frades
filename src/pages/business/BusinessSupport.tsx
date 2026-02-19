import { BusinessLayout } from "@/components/business/BusinessLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Phone, Mail, MessageCircle } from "lucide-react";

export default function BusinessSupport() {
  return (
    <BusinessLayout>
      <div className="max-w-2xl space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">24/7 Support</h1>
          <p className="text-muted-foreground mt-1">
            Persoonlijke ondersteuning voor zakelijke klanten
          </p>
        </div>

        <div className="space-y-4">
          <Card className="hover:border-primary/30 transition-colors">
            <CardContent className="p-6 flex items-center gap-4">
              <Phone className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold text-lg">Bel ons</p>
                <a href="tel:+32470000000" className="text-primary hover:underline">+32 470 00 00 00</a>
                <p className="text-sm text-muted-foreground mt-1">24/7 bereikbaar</p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:border-primary/30 transition-colors">
            <CardContent className="p-6 flex items-center gap-4">
              <MessageCircle className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold text-lg">WhatsApp</p>
                <a href="https://wa.me/32470000000" target="_blank" rel="noopener" className="text-primary hover:underline">
                  Start een gesprek
                </a>
                <p className="text-sm text-muted-foreground mt-1">Snelste manier om ons te bereiken</p>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:border-primary/30 transition-colors">
            <CardContent className="p-6 flex items-center gap-4">
              <Mail className="h-8 w-8 text-primary" />
              <div>
                <p className="font-semibold text-lg">E-mail</p>
                <a href="mailto:business@frades.be" className="text-primary hover:underline">business@frades.be</a>
                <p className="text-sm text-muted-foreground mt-1">Antwoord binnen 2 uur</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </BusinessLayout>
  );
}
