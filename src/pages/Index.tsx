import { useEffect } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Plane, Clock, PartyPopper, Smartphone, MessageCircle, Star, CheckCircle, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import SEOHead from "@/components/seo/SEOHead";
import { getLocalBusinessSchema, getOrganizationSchema, getWebSiteSchema, getHowToBookSchema, getServiceAreaSchema } from "@/lib/structuredData";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BookingWizard from "@/components/booking/BookingWizard";
import ServiceCard from "@/components/services/ServiceCard";
import USPBadges from "@/components/home/USPBadges";
import PromoBanner from "@/components/home/PromoBanner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { usePricingConfig } from "@/hooks/usePricing";
import { useIsMobile } from "@/hooks/use-mobile";

// Gemiddelde waarden voor luchthaventransfer prijsberekening (Gent → Brussels Airport)
const AVERAGE_AIRPORT_DISTANCE_KM = 50;
const AVERAGE_AIRPORT_DURATION_MIN = 45;

const Index = () => {
  const { user, isLoading, isBusinessAccount, isBusinessRider, isAdmin, isDriver, isCustomer } = useAuth();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation(['home', 'seo']);
  const isMobile = useIsMobile();

  // On mobile for logged-in regular customers, the fullscreen FradeX chat takes over (via MobileBottomNav)
  const isRegularCustomer = user && !isBusinessAccount && !isBusinessRider && !isAdmin && !isDriver;
  const showMobileChatOnly = isRegularCustomer && isMobile;

  useEffect(() => {
    if (isLoading) return;
    if (user && (isBusinessAccount || isBusinessRider)) {
      navigate("/business", { replace: true });
    }
  }, [user, isLoading, isBusinessAccount, isBusinessRider, navigate]);

  // Redirect drivers to the driver app
  if (!isLoading && user && isDriver && !isCustomer) {
    return <Navigate to="/chauffeur" replace />;
  }
  const { data: pricing } = usePricingConfig();

  // Minimumprijs voor luchthaven: €116 (Gent → Brussels Airport)
  const airportStartingPrice = "€116";
  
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
  
  // On mobile for logged-in customers, MobileBottomNav renders the fullscreen chat
  // Just render an empty container so the MobileBottomNav overlay works
  if (showMobileChatOnly) {
    return (
      <div className="min-h-screen bg-background">
        <SEOHead
          title={t('seo:home.title')}
          description={t('seo:home.description')}
          path="/"
          structuredData={[getLocalBusinessSchema(), getOrganizationSchema(), getWebSiteSchema(), getHowToBookSchema(i18n.language), getServiceAreaSchema()]}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('seo:home.title')}
        description={t('seo:home.description')}
        path="/"
        structuredData={[getLocalBusinessSchema(), getOrganizationSchema(), getWebSiteSchema(), getHowToBookSchema(i18n.language), getServiceAreaSchema()]}
      />
      <Header />
      
      {/* Hero Section with Booking Form */}
      <section className="relative pt-16 hero-pattern">
        <div className="container mx-auto px-4 py-12">
           {/* Hero Text */}
           <div className="text-center mb-8">
             <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4">
               {t('heroTitle')} <span className="text-primary">{t('heroTitleHighlight')}</span>
             </h1>
              <p className="text-base text-muted-foreground max-w-2xl mx-auto mb-6">
                {t('heroDescription')}
              </p>
          </div>
          
           {/* Booking Wizard - Centered */}
           <div className="max-w-xl lg:max-w-2xl mx-auto">
             <BookingWizard />
           </div>

           {/* USP Badges */}
           <div className="mt-8 flex justify-center">
             <USPBadges />
           </div>

           {/* WhatsApp CTA */}
           <div className="text-center mt-6">
             <p className="hidden md:block text-sm text-muted-foreground mb-2">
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
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="w-5 h-5" />
              <span className="font-medium">{t('satisfiedCustomers')}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <CheckCircle className="w-5 h-5 text-success" />
              <span className="font-medium">{t('professionalDrivers')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SEO Content Section */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto prose prose-sm">
            <h2 className="text-2xl font-bold text-foreground mb-4">{t('contentTitle')}</h2>
            <p className="text-muted-foreground mb-4">{t('contentP1')}</p>
            <p className="text-muted-foreground mb-4">{t('contentP2')}</p>
            <p className="text-muted-foreground">{t('contentP3')}</p>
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

      {!user && <PromoBanner />}
      <Footer className="pb-20 md:pb-0" />
    </div>
  );
};

export default Index;
