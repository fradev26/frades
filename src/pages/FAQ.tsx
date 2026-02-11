import { useTranslation } from "react-i18next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { getFAQSchema, ABOUT_FAQS, AIRPORT_FAQS, PRIVATE_CHAUFFEUR_FAQS, HORECA_FAQS } from "@/lib/structuredData";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { HelpCircle } from "lucide-react";

const FAQ = () => {
  const { t, i18n } = useTranslation(["seo"]);
  const lang = i18n.language?.substring(0, 2) || "nl";

  const categories = [
    {
      titleKey: "faqPage.categories.general",
      faqs: ABOUT_FAQS[lang] || ABOUT_FAQS.nl,
    },
    {
      titleKey: "faqPage.categories.airport",
      faqs: AIRPORT_FAQS[lang] || AIRPORT_FAQS.nl,
    },
    {
      titleKey: "faqPage.categories.privateChauffeur",
      faqs: PRIVATE_CHAUFFEUR_FAQS[lang] || PRIVATE_CHAUFFEUR_FAQS.nl,
    },
    {
      titleKey: "faqPage.categories.horecaEvents",
      faqs: HORECA_FAQS[lang] || HORECA_FAQS.nl,
    },
  ];

  const allFaqs = categories.flatMap((c) => c.faqs);

  return (
    <>
      <SEOHead
        title={t("seo:faq.title")}
        description={t("seo:faq.description")}
        path="/faq"
        structuredData={getFAQSchema(allFaqs)}
      />
      <Header />
      <main className="min-h-screen bg-background">
        {/* Hero */}
        <section className="bg-secondary/30 py-16 md:py-24">
          <div className="container mx-auto px-4 text-center">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-6">
              <HelpCircle className="w-4 h-4" />
              {t("seo:faqPage.badge")}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
              {t("seo:faqPage.heroTitle")}
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {t("seo:faqPage.heroSubtitle")}
            </p>
          </div>
        </section>

        {/* FAQ Sections */}
        <section className="container mx-auto px-4 py-12 md:py-20 max-w-3xl">
          {categories.map((category, catIdx) => (
            <div key={catIdx} className="mb-10">
              <h2 className="text-xl font-semibold text-foreground mb-4 border-b border-border pb-2">
                {t(category.titleKey)}
              </h2>
              <Accordion type="single" collapsible className="w-full">
                {category.faqs.map((faq, idx) => (
                  <AccordionItem key={idx} value={`cat${catIdx}-item${idx}`}>
                    <AccordionTrigger className="text-left text-foreground hover:text-primary">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
};

export default FAQ;
