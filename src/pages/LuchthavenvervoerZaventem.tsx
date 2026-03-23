import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getTaxiServiceSchema } from "@/lib/structuredData";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plane, Clock, Shield, Wifi, MessageCircle, CheckCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Breadcrumbs from "@/components/seo/Breadcrumbs";

const LuchthavenvervoerZaventem = () => {
  const { t } = useTranslation('landing');
  const { t: tSeo } = useTranslation('seo');

  const faqs = (t('zaventem.faqs', { returnObjects: true }) as { q: string; a: string }[]);
  const routes = (t('zaventem.routes', { returnObjects: true }) as { from: string; price: string }[]);
  const whyItems = (t('zaventem.whyItems', { returnObjects: true }) as string[]);
  const faqSchema = faqs.map(f => ({ question: f.q, answer: f.a }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={tSeo('luchthavenvervoerZaventem.title')}
        description={tSeo('luchthavenvervoerZaventem.description')}
        path="/luchthavenvervoer-zaventem"
        structuredData={[
          getTaxiServiceSchema({
            name: "Luchthavenvervoer Zaventem — Frades",
            description: tSeo('luchthavenvervoerZaventem.description'),
            url: "https://frades.be/luchthavenvervoer-zaventem",
            priceSpecifications: [
              { name: "Gent → Zaventem", price: "99", description: "Vaste prijs vanuit Gent naar Brussels Airport" },
              { name: "Antwerpen → Zaventem", price: "79", description: "Vaste prijs vanuit Antwerpen naar Brussels Airport" },
              { name: "Brugge → Zaventem", price: "139", description: "Vaste prijs vanuit Brugge naar Brussels Airport" },
            ],
          }),
          getFAQSchema(faqSchema),
        ]}
      />
      <Header />

      <main className="flex-1">
        <Breadcrumbs path="/luchthavenvervoer-zaventem" />

        {/* Hero */}
        <section className="pt-16 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                {t('zaventem.heroTitle')} <span className="text-primary">{t('zaventem.heroHighlight')}</span> {t('zaventem.heroSuffix')}
              </h1>
              <p className="text-lg text-muted-foreground mb-8">{t('zaventem.heroDesc')}</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg"><Link to="/">{t('zaventem.bookTransfer')}</Link></Button>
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
                { icon: Plane, title: t('zaventem.uspFlight'), desc: t('zaventem.uspFlightDesc') },
                { icon: Clock, title: t('zaventem.uspWait'), desc: t('zaventem.uspWaitDesc') },
                { icon: Shield, title: t('zaventem.uspPrice'), desc: t('zaventem.uspPriceDesc') },
                { icon: Wifi, title: t('zaventem.uspComfort'), desc: t('zaventem.uspComfortDesc') },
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

        {/* Routes + Prices */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('zaventem.routesTitle')}</h2>
            <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {routes.map((route) => (
                <div key={route.from} className="p-4 bg-card border border-border rounded-xl flex justify-between items-center">
                  <p className="font-medium text-foreground text-sm">{route.from} → Zaventem</p>
                  <span className="text-primary font-semibold text-sm">{route.price}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why choose us */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-6 text-center">{t('zaventem.whyTitle')}</h2>
              <div className="grid md:grid-cols-2 gap-4">
                {whyItems.map((item) => (
                  <div key={item} className="flex items-start gap-3 p-3">
                    <CheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Extended Content */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto prose prose-sm">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('zaventem.contentTitle')}</h2>
              <p className="text-muted-foreground mb-4">{t('zaventem.contentP1')}</p>
              <p className="text-muted-foreground mb-4">{t('zaventem.contentP2')}</p>
              <p className="text-muted-foreground">{t('zaventem.contentP3')}</p>
            </div>
          </div>
        </section>

        {/* Tips */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-6 text-center">{t('zaventem.tipsTitle')}</h2>
              <div className="grid md:grid-cols-2 gap-4">
                {(t('zaventem.tips', { returnObjects: true }) as string[]).map((tip) => (
                  <div key={tip} className="flex items-start gap-3 p-3">
                    <CheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground text-sm">{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('zaventem.faqTitle')}</h2>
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
              <h2 className="text-3xl font-bold text-background mb-4">{t('zaventem.ctaTitle')}</h2>
              <p className="text-background/80 mb-8">{t('zaventem.ctaDesc')}</p>
              <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                <Link to="/">{t('zaventem.ctaButton')}</Link>
              </Button>
            </div>
          </div>
        </section>

        <OtherServicesSection currentPath="/luchthavenvervoer-zaventem" />
      </main>
      <Footer />
    </div>
  );
};

export default LuchthavenvervoerZaventem;