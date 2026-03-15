import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getServiceSchema, getFAQSchema, PRIVATE_CHAUFFEUR_FAQS } from "@/lib/structuredData";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Clock, MapPin, Shield, Receipt, Check, Car, User } from "lucide-react";

const featureIcons = [Clock, MapPin, Shield, Receipt];

const PrivateChauffeur = () => {
  const { t: tSeo, i18n } = useTranslation('seo');
  const { t } = useTranslation('services');

  const pricingOptions = [
    {
      icon: Car,
      title: t('privateChauffeurPage.pricingOurVehicle.title'),
      price: t('privateChauffeurPage.pricingOurVehicle.price'),
      unit: t('privateChauffeurPage.pricingOurVehicle.unit'),
      features: t('privateChauffeurPage.pricingOurVehicle.features', { returnObjects: true }) as string[],
      highlighted: true,
    },
    {
      icon: User,
      title: t('privateChauffeurPage.pricingOwnVehicle.title'),
      price: t('privateChauffeurPage.pricingOwnVehicle.price'),
      unit: t('privateChauffeurPage.pricingOwnVehicle.unit'),
      features: t('privateChauffeurPage.pricingOwnVehicle.features', { returnObjects: true }) as string[],
      highlighted: false,
    },
  ];

  const features = (t('privateChauffeurPage.features', { returnObjects: true }) as { title: string; description: string }[]).map((f, i) => ({
    ...f,
    icon: featureIcons[i],
  }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={tSeo('privateChauffeur.title')}
        description={tSeo('privateChauffeur.description')}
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
                {t('privateChauffeurPage.heroTitle')}
              </h1>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                {t('privateChauffeurPage.heroSubtitle')}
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
                      {t('privateChauffeurPage.popular')}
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

                  <div className="mb-6">
                    <span className="text-sm text-muted-foreground">{t('privateChauffeurPage.from')}</span>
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
                    <Link to="/">{t('privateChauffeurPage.bookNow')}</Link>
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
                {t('privateChauffeurPage.cta.title')}
              </h2>
              <p className="text-muted-foreground mb-8">
                {t('privateChauffeurPage.cta.subtitle')}
              </p>
              <Button
                asChild
                size="lg"
                className="bg-foreground text-background hover:bg-foreground/90"
              >
                <Link to="/">{t('privateChauffeurPage.cta.button')}</Link>
              </Button>
            </div>
          </div>
        </section>

        <OtherServicesSection currentPath="/services/private-chauffeur" />
      </main>

      <Footer />
    </div>
  );
};

export default PrivateChauffeur;