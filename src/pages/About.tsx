import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Users, Shield, Award, Heart } from "lucide-react";

const About = () => {
  const values = [
    { icon: Shield, title: "Betrouwbaarheid", description: "Altijd op tijd, altijd veilig" },
    { icon: Heart, title: "Klanttevredenheid", description: "Uw comfort is onze prioriteit" },
    { icon: Award, title: "Kwaliteit", description: "Alleen de beste chauffeurs en voertuigen" },
    { icon: Users, title: "Toegankelijkheid", description: "Vervoer voor iedereen" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Over TaxiFlow
              </h1>
              <p className="text-lg text-muted-foreground">
                Wij geloven in betrouwbaar, comfortabel en toegankelijk vervoer voor iedereen.
              </p>
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <h2 className="text-2xl font-bold text-foreground mb-6">Ons Verhaal</h2>
              <div className="space-y-4 text-muted-foreground">
                <p>
                  TaxiFlow is opgericht met één doel: het beste taxibedrijf van Nederland worden. 
                  We combineren moderne technologie met persoonlijke service om elke rit tot een 
                  aangename ervaring te maken.
                </p>
                <p>
                  Onze chauffeurs zijn zorgvuldig geselecteerd en getraind om u de beste service 
                  te bieden. Of het nu gaat om een snelle stadsrit of een transfer naar de luchthaven, 
                  wij staan voor u klaar.
                </p>
                <p>
                  Met onze slimme planningssoftware zorgen we ervoor dat er altijd een taxi 
                  beschikbaar is wanneer u die nodig heeft. 24 uur per dag, 7 dagen per week.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Onze Kernwaarden
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {values.map((value, index) => (
                <div key={index} className="text-center p-6 bg-card border border-border rounded-lg">
                  <value.icon className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold text-foreground mb-2">{value.title}</h3>
                  <p className="text-sm text-muted-foreground">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">
              Ervaar het TaxiFlow verschil
            </h2>
            <p className="text-muted-foreground mb-6">
              Boek nu uw eerste rit en ontdek waarom onze klanten voor ons kiezen.
            </p>
            <Button asChild size="lg">
              <Link to="/">Boek Nu</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
