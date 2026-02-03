import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Smartphone, Bell, MapPin, CreditCard, Star, Clock } from "lucide-react";

const MobileApp = () => {
  const features = [
    { icon: Bell, title: "Realtime Updates", description: "Volg uw rit live op de kaart" },
    { icon: MapPin, title: "Favoriete Locaties", description: "Sla uw veelgebruikte adressen op" },
    { icon: CreditCard, title: "Eenvoudig Betalen", description: "Betaal veilig in de app" },
    { icon: Star, title: "Beoordeel Ritten", description: "Help ons de service verbeteren" },
    { icon: Clock, title: "Ritgeschiedenis", description: "Al uw ritten op één plek" },
    { icon: Smartphone, title: "Direct Boeken", description: "Taxi binnen seconden geboekt" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-foreground flex items-center justify-center">
                <Smartphone className="w-10 h-10 text-background" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                TaxiFlow App
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Binnenkort beschikbaar! Download de TaxiFlow app en boek 
                nog sneller en makkelijker uw taxi.
              </p>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
                Coming Soon
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Wat kunt u verwachten?
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {features.map((feature, index) => (
                <div key={index} className="text-center p-6 bg-card border border-border rounded-lg">
                  <feature.icon className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Notify Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-xl mx-auto text-center">
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Blijf op de hoogte
              </h2>
              <p className="text-muted-foreground mb-6">
                De app wordt momenteel ontwikkeld. In de tussentijd kunt u 
                gewoon boeken via onze website!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <div className="px-6 py-3 bg-card border border-border rounded-lg flex items-center gap-3 opacity-50 cursor-not-allowed">
                  <div className="w-8 h-8 bg-foreground rounded-lg" />
                  <div className="text-left">
                    <p className="text-xs text-muted-foreground">Binnenkort op</p>
                    <p className="font-medium text-foreground">App Store</p>
                  </div>
                </div>
                <div className="px-6 py-3 bg-card border border-border rounded-lg flex items-center gap-3 opacity-50 cursor-not-allowed">
                  <div className="w-8 h-8 bg-foreground rounded-lg" />
                  <div className="text-left">
                    <p className="text-xs text-muted-foreground">Binnenkort op</p>
                    <p className="font-medium text-foreground">Google Play</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default MobileApp;
