import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import OtherServicesSection from "@/components/seo/OtherServicesSection";
import { getFAQSchema, getLocalBusinessSchema } from "@/lib/structuredData";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { MapPin, Clock, Shield, Star, MessageCircle } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    question: "Hoeveel kost een taxi in Gent?",
    answer: "De prijs hangt af van de afstand en het tijdstip. Een rit binnen Gent centrum kost vanaf €15. Gebruik onze online calculator voor een exacte prijs op maat.",
  },
  {
    question: "Hoe boek ik een taxi in Gent?",
    answer: "Boek eenvoudig online via frades.be, via WhatsApp (+32 495 81 60 07) of telefonisch. U ontvangt direct een bevestiging met de prijs.",
  },
  {
    question: "Is er een taxi beschikbaar in Gent 's nachts?",
    answer: "Ja, onze taxiservice in Gent is 24/7 beschikbaar, ook 's nachts, in het weekend en op feestdagen.",
  },
  {
    question: "Rijden jullie ook naar Gent-Sint-Pieters station?",
    answer: "Absoluut. Gent-Sint-Pieters is een van onze populairste bestemmingen. We halen u op aan de stationsingang of brengen u naar elk perron.",
  },
  {
    question: "Wat is het verschil tussen Frades en een gewone taxi?",
    answer: "Frades biedt premium chauffeursservice met professionele chauffeurs, luxe voertuigen, vaste prijzen en gratis Wi-Fi en water aan boord. Geen taximeter, geen verrassingen.",
  },
];

const POPULAR_ROUTES = [
  { from: "Gent Centrum", to: "Gent-Sint-Pieters", price: "vanaf €15" },
  { from: "Gent", to: "UZ Gent", price: "vanaf €18" },
  { from: "Gent", to: "Gentbrugge", price: "vanaf €15" },
  { from: "Gent", to: "Sint-Denijs-Westrem", price: "vanaf €18" },
  { from: "Gent", to: "Merelbeke", price: "vanaf €20" },
  { from: "Gent", to: "Zwijnaarde", price: "vanaf €15" },
];

const TaxiGent = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Taxi Gent — Betrouwbaar vervoer door heel Gent | Frades"
        description="Taxi in Gent nodig? Professionele taxi service in Gent centrum, Gent-Sint-Pieters, UZ Gent en omgeving. Vaste prijzen, 24/7 beschikbaar."
        path="/taxi-gent"
        structuredData={[
          getLocalBusinessSchema(),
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
                Taxi in Gent — <span className="text-primary">Betrouwbaar vervoer</span> door heel Gent
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Op zoek naar een betrouwbare taxi in Gent? Frades biedt professioneel vervoer met vaste prijzen, 
                luxe voertuigen en ervaren chauffeurs. Van Gent centrum naar het station, de luchthaven of elke 
                bestemming in Oost-Vlaanderen.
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
                { icon: MapPin, title: "Heel Gent & omgeving", desc: "Centrum, Sint-Pieters, Gentbrugge, Merelbeke" },
                { icon: Clock, title: "24/7 beschikbaar", desc: "Dag en nacht, ook weekends en feestdagen" },
                { icon: Shield, title: "Vaste prijzen", desc: "Geen taximeter, geen verrassingen" },
                { icon: Star, title: "4.9/5 beoordeling", desc: "1000+ tevreden klanten in Gent" },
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
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Populaire taxi routes in Gent
            </h2>
            <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {POPULAR_ROUTES.map((route) => (
                <div key={route.to} className="p-4 bg-card border border-border rounded-xl flex justify-between items-center">
                  <div>
                    <p className="font-medium text-foreground text-sm">{route.from} → {route.to}</p>
                  </div>
                  <span className="text-primary font-semibold text-sm">{route.price}</span>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              Prijzen zijn indicatief. <Link to="/taxi-reserveren" className="text-primary hover:underline">Bereken uw exacte prijs</Link>.
            </p>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-12 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto prose prose-sm">
              <h2 className="text-2xl font-bold text-foreground mb-4">Waarom kiezen voor Frades als taxi in Gent?</h2>
              <p className="text-muted-foreground mb-4">
                Frades is meer dan een gewone taxi in Gent. Als professionele chauffeursservice combineren we het gemak 
                van een taxi met de kwaliteit van een privéchauffeur. Onze chauffeurs zijn ervaren, discreet en kennen 
                elke hoek van Gent en omgeving.
              </p>
              <p className="text-muted-foreground mb-4">
                Of u nu naar Gent-Sint-Pieters station moet, een zakenafspraak heeft in het centrum, of vervoer nodig 
                heeft naar UZ Gent — wij zorgen dat u op tijd en in stijl arriveert. Met vaste prijzen weet u vooraf 
                precies wat u betaalt, zonder verrassingen van een taximeter.
              </p>
              <p className="text-muted-foreground">
                Boek online in minder dan 2 minuten, of stuur ons een WhatsApp-bericht. Wij bevestigen direct met een 
                vaste prijs en chauffeurdetails. Gratis Wi-Fi en water aan boord inbegrepen.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl font-bold text-foreground text-center mb-8">
              Veelgestelde vragen over taxi in Gent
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
                Taxi nodig in Gent? Boek nu.
              </h2>
              <p className="text-background/80 mb-8">
                Vaste prijs, professionele chauffeur, gratis Wi-Fi en water. In 2 minuten geboekt.
              </p>
              <Button asChild size="lg" className="bg-background text-foreground hover:bg-background/90">
                <Link to="/">Bereken uw prijs</Link>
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
