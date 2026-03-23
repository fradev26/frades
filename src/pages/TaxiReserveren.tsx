import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getLocalBusinessSchema } from "@/lib/structuredData";
import BookingWizard from "@/components/booking/BookingWizard";
import { CheckCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    question: "Hoe reserveer ik een taxi?",
    answer: "Vul uw ophaaladres, bestemming, datum en tijdstip in op deze pagina. U ziet direct uw prijs en kunt in 2 minuten boeken. U kunt ook reserveren via WhatsApp (+32 495 81 60 07).",
  },
  {
    question: "Hoe wordt de taxi prijs berekend?",
    answer: "De prijs is gebaseerd op de afstand, reistijd en het type voertuig. Er zijn geen verborgen kosten — de prijs die u ziet is de prijs die u betaalt, inclusief BTW.",
  },
  {
    question: "Kan ik mijn reservering annuleren?",
    answer: "Ja, gratis annuleren kan tot 24 uur voor de rit. Bij annulering binnen 24 uur wordt een annuleringsvergoeding in rekening gebracht.",
  },
  {
    question: "Moet ik vooraf betalen?",
    answer: "U kunt online betalen bij het boeken (creditcard, Bancontact) of contant betalen na de rit. Zakelijke klanten kunnen op factuur betalen.",
  },
  {
    question: "Hoe weet ik wanneer mijn chauffeur er is?",
    answer: "U ontvangt een bevestiging per e-mail met de naam en het telefoonnummer van uw chauffeur. Op de dag zelf krijgt u een melding wanneer uw chauffeur onderweg is.",
  },
];

const STEPS = [
  { step: "1", title: "Vul uw route in", desc: "Kies uw ophaaladres, bestemming, datum en tijdstip" },
  { step: "2", title: "Kies uw voertuig", desc: "Selecteer het gewenste voertuig en aantal passagiers" },
  { step: "3", title: "Bevestig en betaal", desc: "Controleer uw boeking en betaal veilig online" },
];

const TaxiReserveren = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Taxi Reserveren — Bereken Direct Uw Prijs | Frades"
        description="Taxi reserveren in Gent of luchthavenvervoer boeken? Bereken direct uw prijs online. Professionele chauffeurs, vaste tarieven."
        path="/taxi-reserveren"
        structuredData={[
          getLocalBusinessSchema(),
          getFAQSchema(FAQS),
        ]}
      />
      <Header />

      <main className="flex-1">
        {/* Hero + Booking */}
        <section className="pt-32 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center mb-8">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Taxi reserveren — <span className="text-primary">Bereken direct uw prijs</span>
              </h1>
              <p className="text-lg text-muted-foreground">
                Vul uw ophaaladres en bestemming in en ontvang direct een vaste prijs. 
                Boek uw taxi in Gent of luchthavenvervoer in minder dan 2 minuten.
              </p>
            </div>
            
            {/* Embedded Booking Wizard */}
            <div className="max-w-xl lg:max-w-2xl mx-auto">
              <BookingWizard />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Hoe werkt taxi reserveren?
            </h2>
            <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {STEPS.map((s) => (
                <div key={s.step} className="text-center p-6 bg-card border border-border rounded-xl">
                  <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl font-bold">
                    {s.step}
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
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Wat is inbegrepen in de prijs?
            </h2>
            <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto">
              {[
                "Professionele chauffeur in pak",
                "Luxe voertuig (Mercedes/BMW)",
                "Gratis Wi-Fi aan boord",
                "Water en verfrissingen",
                "Hulp met bagage",
                "Flight tracking bij luchthavenritten",
                "60 min gratis wachttijd (luchthaven)",
                "Kinderzitje op aanvraag",
              ].map((item) => (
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
              <h2 className="text-2xl font-bold text-foreground mb-4">Taxi prijs berekenen: zo werkt het</h2>
              <p className="text-muted-foreground mb-4">
                Bij Frades werken we met vaste prijzen. Dat betekent dat u altijd vooraf weet wat uw rit kost — 
                ongeacht files, omleidingen of wachttijd. De prijs wordt berekend op basis van de afstand tussen 
                uw ophaaladres en bestemming, het gekozen voertuig en het tijdstip van de rit.
              </p>
              <p className="text-muted-foreground mb-4">
                Voor ritten binnen Gent begint de prijs vanaf €15. Luchthavenvervoer naar Brussels Airport Zaventem 
                start vanaf €116 vanuit Gent. Voor Charleroi Airport rekenen we vanaf €165 vanuit Gent.
              </p>
              <p className="text-muted-foreground">
                Na het boeken ontvangt u een bevestiging per e-mail met de exacte prijs, chauffeurgegevens en alle 
                details van uw rit. Betaal online bij het boeken of contant na de rit — u kiest.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Veelgestelde vragen over taxi reserveren
            </h2>
            <div className="max-w-2xl mx-auto">
              <Accordion type="single" collapsible className="w-full">
                {FAQS.map((faq, i) => (
                  <AccordionItem key={i} value={`faq-${i}`}>
                    <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{faq.answer}</AccordionContent>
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
