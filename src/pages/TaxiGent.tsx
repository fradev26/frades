import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getTaxiServiceSchema } from "@/lib/structuredData";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { MapPin, Clock, Shield, Star, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Breadcrumbs from "@/components/seo/Breadcrumbs";

const TaxiGent = () => {
  const { t } = useTranslation('landing');
  const { t: tSeo } = useTranslation('seo');

  const faqs = (t('taxiGent.faqs', { returnObjects: true }) as { q: string; a: string }[]);
  const routes = (t('taxiGent.routes', { returnObjects: true }) as { from: string; to: string; price: string }[]);
  const faqSchema = faqs.map(f => ({ question: f.q, answer: f.a }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={tSeo('taxiGent.title')}
        description={tSeo('taxiGent.description')}
        path="/taxi-gent"
        structuredData={[
          getTaxiServiceSchema({
            name: "Taxi Gent — Frades Chauffeurs Service",
            description: tSeo('taxiGent.description'),
            url: "https://frades.be/taxi-gent",
            areaServed: "Gent",
            priceSpecifications: [
              { name: "Gent Centrum", price: "15", description: "Vanaf-prijs korte rit in Gent centrum" },
              { name: "Gent → Zaventem", price: "99", description: "Vaste prijs Gent naar Brussels Airport" },
              { name: "Gent → Charleroi", price: "149", description: "Vaste prijs Gent naar Charleroi Airport" },
            ],
          }),
          getFAQSchema(faqSchema),
        ]}
      />
      <Header />

      <main className="flex-1">
        <Breadcrumbs path="/taxi-gent" />

        {/* Hero */}
        <section className="pt-16 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                {t('taxiGent.heroTitle')} <span className="text-primary">{t('taxiGent.heroHighlight')}</span> {t('taxiGent.heroSuffix')}
              </h1>
              <p className="text-lg text-muted-foreground mb-8">{t('taxiGent.heroDesc')}</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg"><Link to="/">{t('taxiGent.bookTaxi')}</Link></Button>
                <Button asChild size="lg" variant="outline" className="gap-2">
                  <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-4 h-4" />WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* USPs */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {[
                { icon: MapPin, title: t('taxiGent.uspArea'), desc: t('taxiGent.uspAreaDesc') },
                { icon: Clock, title: t('taxiGent.usp247'), desc: t('taxiGent.usp247Desc') },
                { icon: Shield, title: t('taxiGent.uspPrice'), desc: t('taxiGent.uspPriceDesc') },
                { icon: Star, title: t('taxiGent.uspRating'), desc: t('taxiGent.uspRatingDesc') },
              ].map((usp) => (
                <div key={usp.title} className="text-center p-6 bg-card border border-border rounded-xl">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-secondary flex items-center justify-center">
                    <usp.icon className="w-6 h-6 text-foreground" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">{usp.title}</h3>
                  <p className="text-sm text-muted-foreground">{usp.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popular Routes */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('taxiGent.routesTitle')}</h2>
            <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {routes.map((route) => (
                <div key={route.to} className="p-4 bg-card border border-border rounded-xl flex justify-between items-center">
                  <p className="font-medium text-foreground text-sm">{route.from} → {route.to}</p>
                  <span className="text-primary font-semibold text-sm">{route.price}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              {t('taxiGent.priceNote')} <Link to="/taxi-reserveren" className="text-primary hover:underline">{t('taxiGent.calcPrice')}</Link>.
            </p>
          </div>
        </section>

        {/* Content */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto prose prose-sm">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('taxiGent.whyTitle')}</h2>
              <p className="text-muted-foreground mb-4">{t('taxiGent.whyP1')}</p>
              <p className="text-muted-foreground mb-4">{t('taxiGent.whyP2')}</p>
              <p className="text-muted-foreground">{t('taxiGent.whyP3')}</p>
            </div>
          </div>
        </section>

        {/* Service Area */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('taxiGent.serviceTitle')}</h2>
              <p className="text-muted-foreground mb-4">{t('taxiGent.serviceP1')}</p>
              <p className="text-muted-foreground mb-6">{t('taxiGent.serviceP2')}</p>
              <h3 className="text-lg font-semibold text-foreground mb-3">{t('taxiGent.neighborhoodsTitle')}</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(t('taxiGent.neighborhoods', { returnObjects: true }) as string[]).map((n) => (
                  <span key={n} className="text-sm text-muted-foreground bg-secondary/50 rounded-lg px-3 py-2 text-center">{n}</span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('taxiGent.faqTitle')}</h2>
            <div className="max-w-2xl mx-auto">
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, i) => (
                  <AccordionItem key={i} value={`faq-${i}`}>
                    <AccordionTrigger className="text-left">{faq.q}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{faq.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-16 mx-4 my-8">
          <div className="bg-foreground rounded-2xl py-16 px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl font-bold text-background mb-4">{t('taxiGent.ctaTitle')}</h2>
              <p className="text-background/80 mb-8">{t('taxiGent.ctaDesc')}</p>
              <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                <Link to="/">{t('taxiGent.ctaButton')}</Link>
              </Button>
            </div>
          </div>
        </section>

        <OtherServicesSection currentPath="/taxi-gent" />
      </main>
      <Footer />
    </div>
  );
};

export default TaxiGent;