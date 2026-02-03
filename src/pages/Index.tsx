import { Shield, Clock, CreditCard, MapPin, Star, Headphones } from "lucide-react";
import Header from "@/components/layout/Header";
import BookingForm from "@/components/booking/BookingForm";
import FeatureCard from "@/components/features/FeatureCard";

const features = [
  {
    icon: Shield,
    title: "Veilig & Betrouwbaar",
    description: "Gecertificeerde chauffeurs en gecontroleerde voertuigen voor uw veiligheid.",
  },
  {
    icon: Clock,
    title: "Altijd Op Tijd",
    description: "Slimme planning zorgt ervoor dat uw chauffeur altijd stipt arriveert.",
  },
  {
    icon: CreditCard,
    title: "Transparante Prijzen",
    description: "Geen verrassingen. U ziet de prijs vooraf en betaalt exact dat bedrag.",
  },
  {
    icon: MapPin,
    title: "Heel Nederland",
    description: "Van stadsritten tot luchthaven transfers, wij rijden overal.",
  },
  {
    icon: Star,
    title: "Premium Service",
    description: "Kies uw muziekvoorkeur of geniet van een rustige, stille rit.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description: "Ons team staat altijd voor u klaar, dag en nacht.",
  },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-16 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-hero-gradient" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        
        <div className="container mx-auto px-4 py-20 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center min-h-[70vh]">
            {/* Left Content */}
            <div className="text-center lg:text-left animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                Nu beschikbaar in uw regio
              </div>
              
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight mb-6">
                Uw Rit,{" "}
                <span className="text-primary">Uw Gemak</span>
              </h1>
              
              <p className="text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed">
                Boek eenvoudig een taxi met transparante prijzen, betrouwbare chauffeurs 
                en de beste service. Van snelle stadsritten tot comfortabele luchthaven transfers.
              </p>
              
              <div className="flex flex-wrap gap-6 justify-center lg:justify-start text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-success/20 flex items-center justify-center">
                    <Shield className="w-4 h-4 text-success" />
                  </div>
                  <span>Verzekerd</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  <span>24/7 Beschikbaar</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center">
                    <Star className="w-4 h-4 text-primary" />
                  </div>
                  <span>4.9★ Rating</span>
                </div>
              </div>
            </div>
            
            {/* Right - Booking Form */}
            <div className="animate-slide-up">
              <BookingForm />
            </div>
          </div>
        </div>
      </section>
      
      {/* Features Section */}
      <section className="py-20 relative">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Waarom kiezen voor <span className="text-primary">TaxiFlow</span>?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Wij combineren technologie met persoonlijke service voor de beste taxiervaring.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <div key={feature.title} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                <FeatureCard {...feature} />
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5" />
        <div className="container mx-auto px-4 relative">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Klaar om te rijden?
            </h2>
            <p className="text-muted-foreground mb-8">
              Download onze app of boek direct via de website. Uw eerste rit met 10% korting!
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <div className="px-6 py-3 bg-card border border-border/50 rounded-lg flex items-center gap-3 hover:border-primary/30 transition-colors cursor-pointer">
                <div className="w-8 h-8 bg-foreground rounded-lg" />
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Download via</p>
                  <p className="font-semibold text-foreground">App Store</p>
                </div>
              </div>
              <div className="px-6 py-3 bg-card border border-border/50 rounded-lg flex items-center gap-3 hover:border-primary/30 transition-colors cursor-pointer">
                <div className="w-8 h-8 bg-foreground rounded-lg" />
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">Download via</p>
                  <p className="font-semibold text-foreground">Google Play</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-muted-foreground text-sm">
              © 2024 TaxiFlow. Alle rechten voorbehouden.
            </p>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <a href="#" className="hover:text-foreground transition-colors">Voorwaarden</a>
              <a href="#" className="hover:text-foreground transition-colors">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
