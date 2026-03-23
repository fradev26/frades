import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getAirportServiceSchema } from "@/lib/structuredData";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plane, Clock, Shield, Wifi, MessageCircle, CheckCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    question: "Hoeveel kost luchthavenvervoer van Gent naar Zaventem?",
    answer: "De vaste prijs voor luchthavenvervoer van Gent naar Brussels Airport Zaventem is vanaf €116. De exacte prijs hangt af van het ophaaladres en tijdstip. Bereken uw prijs online.",
  },
  {
    question: "Hoe laat moet ik vertrekken naar Brussels Airport?",
    answer: "Wij adviseren minstens 3 uur voor een internationale vlucht en 2,5 uur voor een Europese vlucht te vertrekken. De rijtijd Gent-Zaventem is gemiddeld 45-60 minuten.",
  },
  {
    question: "Wat als mijn vlucht vertraging heeft?",
    answer: "Wij volgen uw vlucht automatisch via flight tracking. Bij vertraging past uw chauffeur zijn aankomsttijd aan. De eerste 60 minuten wachttijd bij vluchten zijn gratis.",
  },
  {
    question: "Kan ik luchthavenvervoer boeken vanuit andere steden dan Gent?",
    answer: "Ja, wij bieden luchthavenvervoer vanuit heel Vlaanderen: Antwerpen, Brugge, Kortrijk, Leuven, Knokke-Heist en meer.",
  },
  {
    question: "Is luchthavenvervoer goedkoper dan met de trein?",
    answer: "Voor gezinnen of groepen is onze service vaak voordeliger dan individuele treintickets. Bovendien brengen wij u deur-tot-deur, zonder overstappen of wachten.",
  },
];

const ROUTES = [
  { from: "Gent", price: "vanaf €116" },
  { from: "Antwerpen", price: "vanaf €85" },
  { from: "Brugge", price: "vanaf €145" },
  { from: "Kortrijk", price: "vanaf €165" },
  { from: "Knokke-Heist", price: "vanaf €185" },
  { from: "Leuven", price: "vanaf €65" },
];

const LuchthavenvervoerZaventem = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Luchthavenvervoer Zaventem vanuit Gent — Vaste Prijs | Frades"
        description="Luchthavenvervoer naar Brussels Airport Zaventem vanuit Gent en heel Vlaanderen. Vaste prijs, flight tracking, gratis wachttijd bij vertraging."
        path="/luchthavenvervoer-zaventem"
        structuredData={[
          getAirportServiceSchema("Luchthavenvervoer Zaventem", "Professioneel luchthavenvervoer van Gent naar Brussels Airport Zaventem met flight tracking en gratis wachttijd."),
          getFAQSchema(FAQS),
        ]}
      />
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="pt-32 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Luchthavenvervoer Zaventem <span className="text-primary">vanuit Gent</span> & heel Vlaanderen
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Stressvrij naar Brussels Airport met vaste prijzen, flight tracking en gratis wachttijd bij vertraging. 
                Professionele chauffeurs halen u op aan uw deur en brengen u rechtstreeks naar de terminal.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg">
                  <Link to="/">Boek luchthavenvervoer</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="gap-2">
                  <a href="https://wa.me/32495816007" target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp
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
                { icon: Plane, title: "Flight tracking", desc: "Wij volgen uw vlucht in realtime" },
                { icon: Clock, title: "Gratis wachttijd", desc: "60 min gratis bij aankomstvluchten" },
                { icon: Shield, title: "Vaste prijs", desc: "Geen verrassingen, vooraf bekend" },
                { icon: Wifi, title: "Comfort aan boord", desc: "Gratis Wi-Fi en water inbegrepen" },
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
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Luchthavenvervoer naar Zaventem — Prijzen per stad
            </h2>
            <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {ROUTES.map((route) => (
                <div key={route.from} className="p-4 bg-card border border-border rounded-xl flex justify-between items-center">
                  <p className="font-medium text-foreground text-sm">{route.from} → Zaventem</p>
                  <span className="text-primary font-semibold text-sm">{route.price}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              Prijzen zijn indicatief. <Link to="/taxi-reserveren" className="text-primary hover:underline">Bereken uw exacte prijs</Link>.
            </p>
          </div>
        </section>

        {/* Why choose us */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-6 text-center">Waarom Frades voor luchthavenvervoer?</h2>
              <div className="grid md:grid-cols-2 gap-4">
                {[
                  "Deur-tot-deur service, geen overstappen",
                  "Automatische flight tracking bij vertraging",
                  "60 minuten gratis wachttijd bij aankomst",
                  "Hulp met bagage tot aan de terminal",
                  "Vaste prijs, geen toeslag voor files",
                  "Comfortabeler en vaak goedkoper dan de trein voor gezinnen",
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3 p-3">
                    <CheckCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                    <span className="text-foreground text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Veelgestelde vragen over luchthavenvervoer Zaventem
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

        {/* CTA */}
        <section className="py-16 mx-4 my-8">
          <div className="bg-foreground rounded-2xl py-16 px-4">
            <div className="max-w-2xl mx-auto text-center">
              <h2 className="text-3xl font-bold text-background mb-4">
                Luchthavenvervoer naar Zaventem boeken?
              </h2>
              <p className="text-background/80 mb-8">
                Vaste prijs, flight tracking en 60 min gratis wachttijd. In 2 minuten geboekt.
              </p>
              <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                <Link to="/">Bereken uw prijs</Link>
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
