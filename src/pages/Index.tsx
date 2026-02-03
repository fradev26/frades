import { Plane, Clock, PartyPopper, Smartphone, MessageCircle, MapPin } from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BookingWizard from "@/components/booking/BookingWizard";
import ServiceCard from "@/components/services/ServiceCard";
import { Button } from "@/components/ui/button";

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
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      {/* Hero Section with Booking Form */}
      <section className="relative pt-16 overflow-hidden">
        {/* Animated Gradient Blobs */}
        <div className="absolute inset-0 -z-10">
          {/* Top-left blob */}
          <div 
            className="absolute -top-20 -left-20 w-72 h-72 md:w-96 md:h-96 bg-accent/15 blur-3xl opacity-70"
            style={{
              animation: 'blob-float 12s ease-in-out infinite, blob-morph 15s ease-in-out infinite',
            }}
          />
          {/* Top-right blob */}
          <div 
            className="absolute -top-10 -right-20 w-64 h-64 md:w-80 md:h-80 bg-success/15 blur-3xl opacity-60"
            style={{
              animation: 'blob-float-reverse 14s ease-in-out infinite, blob-morph 18s ease-in-out infinite',
            }}
          />
          {/* Bottom-left blob */}
          <div 
            className="absolute bottom-0 left-1/4 w-56 h-56 md:w-72 md:h-72 bg-accent/12 blur-3xl opacity-50"
            style={{
              animation: 'blob-float 16s ease-in-out infinite 2s, blob-morph 20s ease-in-out infinite',
            }}
          />
          {/* Bottom-right blob */}
          <div 
            className="absolute bottom-10 right-1/4 w-48 h-48 md:w-64 md:h-64 bg-success/12 blur-3xl opacity-40"
            style={{
              animation: 'blob-float-reverse 13s ease-in-out infinite 1s, blob-morph 17s ease-in-out infinite',
            }}
          />
          
          {/* Decorative Route Line */}
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none opacity-20 hidden md:block"
            preserveAspectRatio="none"
          >
            <path
              d="M 50 50% Q 25% 30%, 50% 50% T 95% 50%"
              fill="none"
              stroke="hsl(var(--accent))"
              strokeWidth="2"
              strokeDasharray="8 8"
              style={{
                animation: 'route-dash 2s linear infinite',
              }}
            />
          </svg>
          
          {/* Location Markers */}
          <div className="absolute left-[8%] top-1/2 -translate-y-1/2 hidden lg:flex items-center justify-center w-10 h-10 rounded-full bg-accent/10 border border-accent/20">
            <MapPin className="w-5 h-5 text-accent/60" />
          </div>
          <div className="absolute right-[8%] top-1/2 -translate-y-1/2 hidden lg:flex items-center justify-center w-10 h-10 rounded-full bg-success/10 border border-success/20">
            <MapPin className="w-5 h-5 text-success/60" />
          </div>
        </div>
        
        <div className="container mx-auto px-4 py-12 relative z-10">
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
              <a href="https://wa.me/31201234567" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                We're available on WhatsApp
              </a>
            </Button>
          </div>
        </div>
      </section>
      
      {/* Services Section */}
      <section className="py-16">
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

      <Footer />
    </div>
  );
};

export default Index;
