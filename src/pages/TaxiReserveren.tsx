import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getLocalBusinessSchema } from "@/lib/structuredData";
import BookingWizard from "@/components/booking/BookingWizard";
import { CheckCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Breadcrumbs from "@/components/seo/Breadcrumbs";

const TaxiReserveren = () => {
  const { t } = useTranslation('landing');
  const { t: tSeo } = useTranslation('seo');

  const faqs = (t('reserveren.faqs', { returnObjects: true }) as { q: string; a: string }[]);
  const steps = (t('reserveren.steps', { returnObjects: true }) as { title: string; desc: string }[]);
  const included = (t('reserveren.included', { returnObjects: true }) as string[]);
  const faqSchema = faqs.map(f => ({ question: f.q, answer: f.a }));

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={tSeo('taxiReserveren.title')}
        description={tSeo('taxiReserveren.description')}
        path="/taxi-reserveren"
        structuredData={[getLocalBusinessSchema(), getFAQSchema(faqSchema)]}
      />
      <Header />

      <main className="flex-1">
        <Breadcrumbs path="/taxi-reserveren" />

        {/* Hero + Booking */}
        <section className="pt-16 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                {t('reserveren.heroTitle')} <span className="text-primary">{t('reserveren.heroHighlight')}</span>
              </h1>
              <p className="text-lg text-muted-foreground">{t('reserveren.heroDesc')}</p>
            </div>
            <div className="max-w-xl lg:max-w-2xl mx-auto">
              <BookingWizard />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('reserveren.howTitle')}</h2>
            <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {steps.map((s, i) => (
                <div key={i} className="text-center p-6 bg-card border border-border rounded-xl">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold">
                    {i + 1}
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* What's included */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('reserveren.includedTitle')}</h2>
            <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto">
              {included.map((item) => (
                <div key={item} className="flex items-center gap-3 p-3">
                  <CheckCircle className="w-5 h-5 text-primary shrink-0" />
                  <span className="text-foreground text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-4">{t('reserveren.priceTitle')}</h2>
              <p className="text-muted-foreground mb-4">{t('reserveren.priceP1')}</p>
              <p className="text-muted-foreground mb-4">{t('reserveren.priceP2')}</p>
              <p className="text-muted-foreground">{t('reserveren.priceP3')}</p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">{t('reserveren.faqTitle')}</h2>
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

        <OtherServicesSection currentPath="/taxi-reserveren" />
      </main>
      <Footer />
    </div>
  );
};

export default TaxiReserveren;