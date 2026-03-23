import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getAirportServiceSchema } from "@/lib/structuredData";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plane, Clock, Shield, CheckCircle, MessageCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    question: "Wat kost een taxi van Gent naar Charleroi Airport?",
    answer: "De vaste prijs voor een taxi van Gent naar Charleroi Airport (Brussels South) is vanaf €165. De exacte prijs hangt af van uw ophaaladres. Bereken uw prijs online.",
  },
  {
    question: "Hoe lang duurt de rit Gent–Charleroi Airport?",
    answer: "De rijtijd van Gent naar Charleroi Airport is gemiddeld 1 uur en 15 minuten, afhankelijk van het verkeer.",
  },
  {
    question: "Is een taxi naar Charleroi goedkoper dan Flibco?",
    answer: "Voor 2 of meer personen is onze taxi vaak voordeliger dan individuele Flibco-tickets. Bovendien halen wij u op aan uw deur — geen shuttle-halte of wachten.",
  },
  {
    question: "Kan ik ook een taxi boeken VAN Charleroi Airport?",
    answer: "Ja, wij bieden ook ophaalservice bij Charleroi Airport. Uw chauffeur wacht in de aankomsthal met een naambordje. Flight tracking is inbegrepen.",
  },
  {
    question: "Wat als mijn vlucht vertraging heeft op Charleroi?",
    answer: "Wij volgen uw vlucht automatisch. Bij vertraging past uw chauffeur zijn aankomsttijd aan. De eerste 60 minuten wachttijd zijn gratis.",
  },
];

const TaxiCharleroiAirport = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Taxi Charleroi Airport vanuit Gent — Vaste Prijs | Frades"
        description="Taxi naar Charleroi Airport vanuit Gent. Vaste prijs, comfortabel vervoer, 24/7 beschikbaar. Goedkoper en comfortabeler dan de bus."
        path="/taxi-charleroi-airport"
        structuredData={[
          getAirportServiceSchema("Taxi Charleroi Airport", "Taxi van Gent naar Charleroi Airport (Brussels South) met vaste prijs en flight tracking."),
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
                Taxi naar <span className="text-primary">Charleroi Airport</span> vanuit Gent
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Comfortabel en betrouwbaar naar Brussels South Charleroi Airport met een vaste prijs. 
                Deur-tot-deur vervoer, geen shuttle-haltes, geen wachten. Flight tracking en gratis wachttijd inbegrepen.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg">
                  <Link to="/">Boek uw taxi</Link>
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
                { icon: Plane, title: "Flight tracking", desc: "Automatische vluchtvolgservice" },
                { icon: Clock, title: "60 min gratis wachten", desc: "Bij aankomstvluchten op Charleroi" },
                { icon: Shield, title: "Vaste prijs", desc: "Vanaf €165 vanuit Gent" },
                { icon: CheckCircle, title: "Deur-tot-deur", desc: "Geen shuttle, geen overstappen" },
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
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Frades vs. Flibco shuttle naar Charleroi
            </h2>
            <div className="max-w-2xl mx-auto">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-card border border-border rounded-xl text-center">
                  <p className="text-sm text-muted-foreground mb-2">Criterium</p>
                </div>
                <div className="p-4 bg-primary/10 border border-primary/30 rounded-xl text-center">
                  <p className="text-sm font-semibold text-primary">Frades Taxi</p>
                </div>
                <div className="p-4 bg-card border border-border rounded-xl text-center">
                  <p className="text-sm font-semibold text-muted-foreground">Flibco Shuttle</p>
                </div>
                {[
                  ["Ophalen aan deur", "✓ Ja", "✗ Halteplaats"],
                  ["Directe route", "✓ Non-stop", "✗ Meerdere stops"],
                  ["Reistijd", "±1u15", "±2u00"],
                  ["Bagage hulp", "✓ Inbegrepen", "✗ Zelf dragen"],
                  ["Flight tracking", "✓ Automatisch", "✗ Niet beschikbaar"],
                  ["2 personen prijs", "±€165 totaal", "±€60 totaal"],
                ].map(([label, frades, flibco]) => (
                  <>
                    <div key={`l-${label}`} className="p-3 border-t border-border flex items-center">
                      <span className="text-sm text-foreground">{label}</span>
                    </div>
                    <div key={`f-${label}`} className="p-3 border-t border-primary/10 flex items-center justify-center">
                      <span className="text-sm text-foreground">{frades}</span>
                    </div>
                    <div key={`s-${label}`} className="p-3 border-t border-border flex items-center justify-center">
                      <span className="text-sm text-muted-foreground">{flibco}</span>
                    </div>
                  </>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-4">Taxi Gent – Charleroi Airport: wat u moet weten</h2>
              <p className="text-muted-foreground mb-4">
                Brussels South Charleroi Airport is de thuisbasis van budgetmaatschappijen zoals Ryanair en Wizz Air. 
                Hoewel de luchthaven minder goed bereikbaar is met het openbaar vervoer dan Zaventem, biedt onze 
                taxi service een comfortabel alternatief met ophaling aan uw deur.
              </p>
              <p className="text-muted-foreground mb-4">
                De rit van Gent naar Charleroi Airport duurt gemiddeld 1 uur en 15 minuten via de E17 en E42. 
                Wij adviseren minstens 3 uur voor uw vlucht te vertrekken. Bij terugkomst wacht uw chauffeur 
                in de aankomsthal — herkenbaar aan een naambordje.
              </p>
              <p className="text-muted-foreground">
                Voor gezinnen of kleine groepen is onze service vaak voordeliger dan individuele bustickets, 
                en altijd comfortabeler. Geen haltes, geen wachten, direct van uw deur naar de terminal.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Veelgestelde vragen over taxi naar Charleroi Airport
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
                Taxi naar Charleroi Airport boeken?
              </h2>
              <p className="text-background/80 mb-8">
                Vaste prijs vanaf €165, flight tracking en gratis wachttijd. Direct geboekt.
              </p>
              <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                <Link to="/">Bereken uw prijs</Link>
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
