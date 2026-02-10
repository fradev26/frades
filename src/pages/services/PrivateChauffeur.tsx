import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { getServiceSchema, getFAQSchema, PRIVATE_CHAUFFEUR_FAQS } from "@/lib/structuredData";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Users, Clock, MapPin, Star } from "lucide-react";

const PrivateChauffeur = () => {
  const { t, i18n } = useTranslation('seo');
  const features = [
    { 
      icon: Users, 
      title: "Private Chauffeur",
      description: "A dedicated chauffeur at your disposal for the duration of your booking."
    },
    { 
      icon: Clock, 
      title: "Flexible Hours",
      description: "Book by the hour or for a full day, depending on your needs."
    },
    { 
      icon: MapPin, 
      title: "Multiple Destinations",
      description: "Travel between multiple destinations without additional wait time charges during your booking."
    },
    { 
      icon: Star, 
      title: "Premium Comfort",
      description: "Comfortable vehicles with on-board Wi-Fi and complimentary water."
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('privateChauffeur.title')}
        description={t('privateChauffeur.description')}
        path="/services/private-chauffeur"
        structuredData={[
          getServiceSchema("Private Chauffeur", "Flexibele en comfortabele chauffeursservice op maat van uw planning."),
          getFAQSchema(PRIVATE_CHAUFFEUR_FAQS[i18n.language] || PRIVATE_CHAUFFEUR_FAQS.nl),
        ]}
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Private Chauffeur
              </h1>
              <p className="text-lg text-muted-foreground">
                Flexible and comfortable chauffeur service, tailored to your schedule.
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

        {/* Tagline Section */}
        <section className="py-8">
          <div className="container mx-auto px-4">
            <p className="text-center text-muted-foreground">
              Professional chauffeur service with transparent pricing and experienced drivers.
            </p>
          </div>
        </section>

        {/* CTA Section - Light gray background */}
        <section className="py-16 mx-4 my-8">
          <div className="bg-secondary rounded-2xl py-16 px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Ready for your private chauffeur?
              </h2>
              <p className="text-muted-foreground mb-8">
                Book your chauffeur and enjoy flexible, comfortable travel.
              </p>
              <Button 
                asChild 
                size="lg" 
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                <Link to="/">Start Booking</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default PrivateChauffeur;
