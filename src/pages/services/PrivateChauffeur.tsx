import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { getServiceSchema, getFAQSchema, PRIVATE_CHAUFFEUR_FAQS } from "@/lib/structuredData";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Clock, MapPin, Shield, Receipt, Check, Car, User } from "lucide-react";
import ownVehicleImg from "@/assets/own-vehicle.png";

const PrivateChauffeur = () => {
  const { t, i18n } = useTranslation('seo');

  const pricingOptions = [
    {
      icon: Car,
      title: "Met onze wagen",
      price: "€150",
      unit: "/uur",
      features: [
        "Premium voertuig inbegrepen",
        "WiFi aan boord",
        "Water inbegrepen",
        "Minimum 1 uur",
      ],
      highlighted: true,
    },
    {
      icon: User,
      title: "Met je eigen wagen",
      price: "€45",
      unit: "/uur",
      features: [
        "Enkel een professionele chauffeur",
        "Jij kiest het voertuig",
        "Ideaal voor langere ritten in eigen comfort",
        "Minimum 1 uur",
      ],
      image: ownVehicleImg,
      highlighted: false,
    },
  ];

  const features = [
    {
      icon: Clock,
      title: "Flexibele uren",
      description: "Boek vanaf 1 uur, voor een halve dag of een volledige dag.",
    },
    {
      icon: MapPin,
      title: "Meerdere bestemmingen",
      description: "Rij tussen meerdere locaties zonder extra wachttijdkosten.",
    },
    {
      icon: Shield,
      title: "Ervaren chauffeurs",
      description: "Professionele, discrete chauffeurs met lokale kennis.",
    },
    {
      icon: Receipt,
      title: "Transparante prijzen",
      description: "Geen verrassingen. Vaste uurtarieven, alles inbegrepen.",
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
        <section className="pt-32 pb-12">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Privé Chauffeur
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Boek een professionele chauffeur per uur — met ons premium voertuig of met je eigen wagen. Flexibel, comfortabel en al vanaf 1 uur.
              </p>
            </div>
          </div>
        </section>

        {/* Pricing Cards Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {pricingOptions.map((option, index) => (
                <div
                  key={index}
                  className={`relative rounded-2xl border p-8 flex flex-col ${
                    option.highlighted
                      ? "border-primary bg-card shadow-lg"
                      : "border-border bg-card"
                  }`}
                >
                  {option.highlighted && (
                    <span className="absolute -top-3 left-6 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full">
                      Populair
                    </span>
                  )}

                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      option.highlighted ? "bg-primary/10" : "bg-secondary"
                    }`}>
                      <option.icon className={`w-6 h-6 ${option.highlighted ? "text-primary" : "text-foreground"}`} />
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">{option.title}</h3>
                  </div>

                  {option.image && (
                    <div className="mb-6 flex justify-center">
                      <img src={option.image} alt="Eigen wagen" className="h-24 object-contain opacity-80" />
                    </div>
                  )}

                  <div className="mb-6">
                    <span className="text-sm text-muted-foreground">Vanaf</span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-4xl font-bold text-foreground">{option.price}</span>
                      <span className="text-muted-foreground">{option.unit}</span>
                    </div>
                  </div>

                  <ul className="space-y-3 mb-8 flex-1">
                    {option.features.map((feature, fi) => (
                      <li key={fi} className="flex items-start gap-3 text-sm text-muted-foreground">
                        <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Button
                    asChild
                    size="lg"
                    variant={option.highlighted ? "default" : "outline"}
                    className="w-full"
                  >
                    <Link to="/">Boek nu</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16">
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

        {/* CTA Section */}
        <section className="py-16 mx-4 my-8">
          <div className="bg-secondary rounded-2xl py-16 px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Klaar voor jouw privé chauffeur?
              </h2>
              <p className="text-muted-foreground mb-8">
                Boek je chauffeur en geniet van flexibel, comfortabel reizen.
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
