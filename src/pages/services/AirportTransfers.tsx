import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { getServiceSchema, getFAQSchema, AIRPORT_FAQS } from "@/lib/structuredData";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plane, Clock, Briefcase, Ship } from "lucide-react";

const AirportTransfers = () => {
  const { t, i18n } = useTranslation('seo');
  const features = [
    { 
      icon: Plane, 
      title: "Flight Tracking",
      description: "We track your flight and automatically adjust pickup time for delays."
    },
    { 
      icon: Clock, 
      title: "Extra Wait Time",
      description: "Free wait time included for baggage claim and customs."
    },
    { 
      icon: Briefcase, 
      title: "Baggage Service",
      description: "Assistance with loading and unloading your luggage."
    },
    { 
      icon: Ship, 
      title: "Cruise & Port Transfers",
      description: "Direct transport to and from cruise terminals and ports, including wait time and baggage service."
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('airportTransfers.title')}
        description={t('airportTransfers.description')}
        path="/services/airport-transfers"
        structuredData={[
          getServiceSchema("Airport & Port Transfers", "Stressvrij vervoer van en naar luchthavens en cruiseterminals met vluchttracking en bagageservice."),
          getFAQSchema(AIRPORT_FAQS[i18n.language] || AIRPORT_FAQS.nl),
        ]}
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Airport & Port Transfers
              </h1>
              <p className="text-lg text-muted-foreground">
                Stress-free transport to and from airports and cruise terminals. Always 
                includes flight or ship tracking, wait time, and baggage service.
              </p>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {features.map((feature, index) => (
                <div key={index} className="text-center p-8 bg-card border border-border rounded-xl">
                  <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-secondary flex items-center justify-center">
                    <feature.icon className="w-7 h-7 text-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section - Dark background */}
        <section className="py-16 mx-4 my-8">
          <div className="bg-foreground rounded-2xl py-16 px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-background mb-4">
                Book Your Airport Transfer Now
              </h2>
              <p className="text-background/80 mb-8">
                Reserve easily online and enjoy a stress-free ride to and from the airport.
              </p>
              <Button 
                asChild 
                size="lg" 
                className="bg-background text-foreground hover:bg-background/90"
              >
                <Link to="/">Book Now</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default AirportTransfers;
