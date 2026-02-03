import { Plane, Clock, PartyPopper, Smartphone } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BookingForm from "@/components/booking/BookingForm";
import ServiceCard from "@/components/services/ServiceCard";

const services = [
  {
    icon: Plane,
    title: "Airport & Port Transfers",
    link: "/services/airport-transfers",
  },
  {
    icon: Clock,
    title: "Privé Chauffeur",
    link: "/services/private-chauffeur",
  },
  {
    icon: PartyPopper,
    title: "Horeca & Events",
    badge: "NEW" as const,
    link: "/services/horeca-events",
  },
  {
    icon: Smartphone,
    title: "Digitale Boeking",
    badge: "COMING SOON" as const,
    link: "/services/mobile-app",
  },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      {/* Hero Section with Booking Form */}
      <section className="relative pt-16 bg-secondary/30">
        <div className="container mx-auto px-4 py-12">
          {/* Promo Banner */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 text-success text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              10% korting op uw eerste rit!
            </div>
          </div>
          
          {/* Booking Form - Centered */}
          <div className="max-w-xl mx-auto">
            <BookingForm />
          </div>
        </div>
      </section>
      
      {/* Services Section */}
      <section className="py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Onze Diensten
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Van luchthaven transfers tot privé chauffeur service - wij bieden 
              een breed scala aan vervoersoplossingen voor al uw behoeften.
            </p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-4xl mx-auto">
            {services.map((service) => (
              <ServiceCard key={service.title} {...service} />
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;
