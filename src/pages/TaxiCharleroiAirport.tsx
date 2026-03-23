import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getTaxiServiceSchema } from "@/lib/structuredData";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plane, Clock, Shield, CheckCircle, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Breadcrumbs from "@/components/seo/Breadcrumbs";

const TaxiCharleroiAirport = () => {
  const { t } = useTranslation('landing');
  const { t: tSeo } = useTranslation('seo');

  const faqs = (t('charleroi.faqs', { returnObjects: true }) as { q: string; a: string }[]);
  const compareRows = (t('charleroi.compareRows', { returnObjects: true }) as string[][]);
  const faqSchema = faqs.map(f => ({ question: f.q, answer: f.a }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={tSeo('taxiCharleroiAirport.title')}
        description={tSeo('taxiCharleroiAirport.description')}
        path="/taxi-charleroi-airport"
        structuredData={[
          getTaxiServiceSchema({
            name: "Taxi Charleroi Airport — Frades",
            description: tSeo('taxiCharleroiAirport.description'),
            url: "https://frades.be/taxi-charleroi-airport",
            priceSpecifications: [
              { name: "Gent → Charleroi Airport", price: "149", description: "Vaste prijs vanuit Gent naar Charleroi Airport" },
            ],
          }),
          getFAQSchema(faqSchema),
        ]}
      />
      <Header />

      <main className="flex-1">
        <Breadcrumbs path="/taxi-charleroi-airport" />

        {/* Hero */}
        <section className="pt-16 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                {t('charleroi.heroTitle')} <span className="text-primary">{t('charleroi.heroHighlight')}</span> {t('charleroi.heroSuffix')}
              </h1>
              <p className="text-lg text-muted-foreground mb-8">{t('charleroi.heroDesc')}</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg"><Link to="/">{t('charleroi.bookTaxi')}</Link></Button>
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
                { icon: Plane, title: t('charleroi.uspFlight'), desc: t('charleroi.uspFlightDesc') },
                { icon: Clock, title: t('charleroi.uspWait'), desc: t('charleroi.uspWaitDesc') },
                { icon: Shield, title: t('charleroi.uspPrice'), desc: t('charleroi.uspPriceDesc') },
                { icon: CheckCircle, title: t('charleroi.uspDoor'), desc: t('charleroi.uspDoorDesc') },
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

        {/* Comparison */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('charleroi.compareTitle')}</h2>
            <div className="max-w-2xl mx-auto">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-card border border-border rounded-xl text-center">
                  <p className="text-sm text-muted-foreground mb-2">{t('charleroi.compareCriterium')}</p>
                </div>
                <div className="p-4 bg-primary/10 border border-primary/30 rounded-xl text-center">
                  <p className="text-sm font-semibold text-primary">{t('charleroi.compareFrades')}</p>
                </div>
                <div className="p-4 bg-card border border-border rounded-xl text-center">
                  <p className="text-sm font-semibold text-muted-foreground">{t('charleroi.compareFlibco')}</p>
                </div>
                {compareRows.map(([label, frades, flibco], idx) => (
                  <div key={idx} className="contents">
                    <div className="p-3 border-t border-border flex items-center">
                      <span className="text-sm text-foreground">{label}</span>
                    </div>
                    <div className="p-3 border-t border-primary/10 flex items-center justify-center">
                      <span className="text-sm text-foreground">{frades}</span>
                    </div>
                    <div className="p-3 border-t border-border flex items-center justify-center">
                      <span className="text-sm text-muted-foreground">{flibco}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('charleroi.contentTitle')}</h2>
              <p className="text-muted-foreground mb-4">{t('charleroi.contentP1')}</p>
              <p className="text-muted-foreground mb-4">{t('charleroi.contentP2')}</p>
              <p className="text-muted-foreground">{t('charleroi.contentP3')}</p>
            </div>
          </div>
        </section>

        {/* Route Info */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto prose prose-sm">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('charleroi.routeInfoTitle')}</h2>
              <p className="text-muted-foreground mb-4">{t('charleroi.routeInfoP1')}</p>
              <p className="text-muted-foreground">{t('charleroi.routeInfoP2')}</p>
            </div>
          </div>
        </section>

        {/* Airlines */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('charleroi.airlinesTitle')}</h2>
              <p className="text-muted-foreground">{t('charleroi.airlinesDesc')}</p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('charleroi.faqTitle')}</h2>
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
              <h2 className="text-3xl font-bold text-background mb-4">{t('charleroi.ctaTitle')}</h2>
              <p className="text-background/80 mb-8">{t('charleroi.ctaDesc')}</p>
              <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                <Link to="/">{t('charleroi.ctaButton')}</Link>
              </Button>
            </div>
          </div>
        </section>

        <OtherServicesSection currentPath="/taxi-charleroi-airport" />
      </main>
      <Footer />
    </div>
  );
};

export default TaxiCharleroiAirport;