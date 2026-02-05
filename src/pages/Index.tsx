import { Plane, Clock, PartyPopper, Smartphone, MessageCircle, Star, CheckCircle, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BookingWizard from "@/components/booking/BookingWizard";
import ServiceCard from "@/components/services/ServiceCard";
import USPBadges from "@/components/home/USPBadges";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { usePricingConfig } from "@/hooks/usePricing";

// Gemiddelde waarden voor luchthaventransfer prijsberekening (Gent → Brussels Airport)
const AVERAGE_AIRPORT_DISTANCE_KM = 50;
const AVERAGE_AIRPORT_DURATION_MIN = 45;

const Index = () => {
  const { user } = useAuth();
  const { t } = useTranslation('home');
  const { data: pricing } = usePricingConfig();

  // Dynamische prijsberekening uit database
  const airportStartingPrice = pricing 
    ? `€${Math.round(
        pricing.base_price + 
        (AVERAGE_AIRPORT_DISTANCE_KM * pricing.price_per_km) + 
        (AVERAGE_AIRPORT_DURATION_MIN * pricing.price_per_minute) +
        (pricing.airport_surcharge || 0)
      )}`
    : "€83";
  
  const hourlyPrice = pricing?.hourly_rate 
      ? `€${Math.round(pricing.hourly_rate)}${t('common:perHour')}`
      : `€150${t('common:perHour')}`;

  const services = [
    {
      icon: Plane,
      title: t('airportTransfers'),
      description: t('airportTransfersDesc'),
      features: [t('airportFeature1'), t('airportFeature2')],
      startingPrice: airportStartingPrice,
      link: "/services/airport-transfers",
    },
    {
      icon: Clock,
      title: t('privateChauffeur'),
      description: t('privateChauffeurDesc'),
      features: [t('chauffeurFeature1'), t('chauffeurFeature2')],
      startingPrice: hourlyPrice,
      link: "/services/private-chauffeur",
    },
    {
      icon: PartyPopper,
      title: t('horecaEvents'),
      badge: t('badgeNew'),
      description: t('horecaEventsDesc'),
      features: [t('eventsFeature1'), t('eventsFeature2')],
      link: "/services/horeca-events",
    },
    {
      icon: Smartphone,
      title: t('mobileApp'),
      badge: t('badgeComingSoon'),
      description: t('mobileAppDesc'),
      link: "/services/mobile-app",
    },
  ];
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      {/* Hero Section with Booking Form */}
      <section className="relative pt-16 hero-pattern">
        <div className="container mx-auto px-4 py-12">
           {/* Hero Text */}
           <div className="text-center mb-8">
             <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4">
               {t('heroTitle')} <span className="text-primary">{t('heroTitleHighlight')}</span>
             </h1>
             <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto mb-3">
               {t('heroSubtitle')}
             </p>
             <p className="text-base text-muted-foreground max-w-2xl mx-auto mb-6">
               {t('heroDescription')}
             </p>
            
            {/* Promo Banner */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 text-success text-sm font-medium">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              {t('promoBanner')}
            </div>
          </div>
          
          {/* WhatsApp CTA - Above the fold on mobile */}
          <div className="text-center mb-6 md:hidden">
            <Button size="sm" className="gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white border-0" asChild>
              <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                {t('whatsappAvailable')}
              </a>
            </Button>
          </div>
          
           {/* Booking Wizard - Centered */}
           <div className="max-w-xl lg:max-w-2xl mx-auto">
             <BookingWizard />
           </div>

           {/* USP Badges */}
           <div className="mt-8 flex justify-center">
             <USPBadges />
           </div>

           {/* WhatsApp CTA - Desktop */}
          <div className="hidden md:block text-center mt-6">
            <p className="text-sm text-muted-foreground mb-2">
              {t('preferPhone')}
            </p>
            <Button size="sm" className="gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white border-0" asChild>
              <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                {t('whatsappAvailable')}
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Trust Badge - Focused on ratings */}
      <section className="py-8 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12">
            {/* Main Rating */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-primary text-primary" />
                ))}
              </div>
              <div>
                <span className="text-2xl font-bold text-foreground">{t('trustRating')}</span>
                <span className="text-muted-foreground ml-1">{t('trustRatingMax')}</span>
              </div>
            </div>
            
            {/* Ride Count */}
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="w-5 h-5" />
              <span className="font-medium">{t('satisfiedCustomers')}</span>
            </div>
            
            {/* Quality Promise */}
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle className="w-5 h-5 text-success" />
              <span className="font-medium">{t('professionalDrivers')}</span>
            </div>
          </div>
        </div>
      </section>
      
      {/* Services Section - add padding bottom for mobile nav */}
      <section className="py-16 pb-24 md:pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              {t('ourServices')}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('servicesSubtitle')}
            </p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-4xl mx-auto">
            {services.map((service) => (
              <ServiceCard key={service.title} {...service} />
            ))}
          </div>
        </div>
      </section>

      <Footer className="pb-20 md:pb-0" />
    </div>
  );
};

export default Index;
