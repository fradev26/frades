import { Plane, Clock, PartyPopper, Smartphone, MessageCircle } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import BookingWizard from "@/components/booking/BookingWizard";
import ServiceCard from "@/components/services/ServiceCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const services = [
  {
    icon: Plane,
    title: "Airport & Port Transfers",
    link: "/services/airport-transfers",
  },
  {
    icon: Clock,
    title: "Private Chauffeur",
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
    title: "Mobile App",
    badge: "COMING SOON" as const,
    link: "/services/mobile-app",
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
              Your ride, <span className="text-primary">done right.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-6">
              Book your ride online with professional drivers, premium comfort and free Wi-Fi on board.
            </p>
            
            {/* Promo Banner */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 text-success text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              Sign up now and get 10% off on your first ride
            </div>
          </div>
          
          {/* Booking Wizard - Centered */}
          <div className="max-w-xl lg:max-w-2xl mx-auto">
            <BookingWizard />
          </div>

          {/* WhatsApp CTA */}
          <div className="text-center mt-6">
            <p className="text-sm text-muted-foreground mb-2">
              Prefer to book by phone or chat?
            </p>
            <Button size="sm" className="gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white border-0" asChild>
              <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                We're available on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </section>
      
      {/* Services Section - add padding bottom for mobile nav when logged in */}
      <section className={`py-16 ${user ? 'pb-24 md:pb-16' : ''}`}>
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Our Services
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Professional transportation for every occasion. From business meetings to special events.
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
      
      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
};

export default Index;
