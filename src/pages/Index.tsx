import { Plane, Clock, PartyPopper, Smartphone, MessageCircle, Shield, Star, Award } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BookingWizard from "@/components/booking/BookingWizard";
import ServiceCard from "@/components/services/ServiceCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const services = [
  {
    icon: Plane,
    title: "Luchthaven & Haven Transfers",
    link: "/services/airport-transfers",
  },
  {
    icon: Clock,
    title: "Privé Chauffeur",
    link: "/services/private-chauffeur",
  },
  {
    icon: PartyPopper,
    title: "Horeca & Evenementen",
    badge: "NIEUW" as const,
    link: "/services/horeca-events",
  },
  {
    icon: Smartphone,
    title: "Mobiele App",
    badge: "BINNENKORT" as const,
    link: "/services/mobile-app",
  },
];

const trustIndicators = [
  {
    icon: Shield,
    title: "Gelicentieerd & Verzekerd",
    description: "Volledig gecertificeerde chauffeurs",
  },
  {
    icon: Star,
    title: "4.9★ Beoordeling",
    description: "Gebaseerd op 500+ ritten",
  },
  {
    icon: Award,
    title: "10+ Jaar Ervaring",
    description: "Premium chauffeursdiensten",
  },
];

const Index = () => {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      {/* Hero Section with Booking Form */}
      <section className="relative pt-16 hero-pattern">
        <div className="container mx-auto px-4 py-12">
          {/* Hero Text */}
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4">
              Uw rit, <span className="text-primary">perfect geregeld.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6">
              Boek uw rit online met professionele chauffeurs, premium comfort en gratis Wi-Fi aan boord.
            </p>
            
            {/* Promo Banner */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 text-success text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              Registreer nu en ontvang 10% korting op uw eerste rit
            </div>
          </div>
          
          {/* WhatsApp CTA - Above the fold on mobile */}
          <div className="text-center mb-6 md:hidden">
            <Button size="sm" className="gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white border-0" asChild>
              <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                Beschikbaar via WhatsApp
              </a>
            </Button>
          </div>
          
          {/* Booking Wizard - Centered */}
          <div className="max-w-xl lg:max-w-2xl mx-auto">
            <BookingWizard />
          </div>

          {/* WhatsApp CTA - Desktop */}
          <div className="hidden md:block text-center mt-6">
            <p className="text-sm text-muted-foreground mb-2">
              Liever telefonisch of via chat boeken?
            </p>
            <Button size="sm" className="gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white border-0" asChild>
              <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                Beschikbaar via WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Trust Indicators Section */}
      <section className="py-12 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {trustIndicators.map((indicator) => (
              <div key={indicator.title} className="flex items-center gap-4 p-4 bg-background rounded-lg border border-border">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <indicator.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{indicator.title}</h3>
                  <p className="text-sm text-muted-foreground">{indicator.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* Services Section - add padding bottom for mobile nav when logged in */}
      <section className={`py-16 ${user ? 'pb-24 md:pb-16' : ''}`}>
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Onze Diensten
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Professioneel vervoer voor elke gelegenheid. Van zakelijke afspraken tot speciale evenementen.
            </p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-4xl mx-auto">
            {services.map((service) => (
              <ServiceCard key={service.title} {...service} />
            ))}
          </div>
        </div>
      </section>

      <Footer className={user ? 'pb-20 md:pb-0' : ''} />
    </div>
  );
};

export default Index;
