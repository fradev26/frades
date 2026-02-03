import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Briefcase, Car, Clock, Euro, Heart, Shield } from "lucide-react";

const Jobs = () => {
  const benefits = [
    { icon: Euro, text: "Competitief salaris en bonussen" },
    { icon: Clock, text: "Flexibele werkuren" },
    { icon: Car, text: "Moderne voertuigen" },
    { icon: Shield, text: "Volledige verzekering" },
    { icon: Heart, text: "Prettige werksfeer" },
    { icon: Briefcase, text: "Doorgroeimogelijkheden" },
  ];

  const openPositions = [
    { title: "Taxi Chauffeur", type: "Fulltime / Parttime", location: "Amsterdam" },
    { title: "Taxi Chauffeur", type: "Fulltime / Parttime", location: "Rotterdam" },
    { title: "Taxi Chauffeur", type: "Fulltime / Parttime", location: "Den Haag" },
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
                Werken bij TaxiFlow
              </h1>
              <p className="text-lg text-muted-foreground">
                Word onderdeel van het beste taxibedrijf van Nederland. 
                Wij zijn altijd op zoek naar gemotiveerde chauffeurs.
              </p>
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Wat wij bieden
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center gap-3 p-4 bg-card border border-border rounded-lg">
                  <benefit.icon className="w-5 h-5 text-success flex-shrink-0" />
                  <span className="text-sm text-foreground">{benefit.text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Open Positions Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Openstaande Vacatures
            </h2>
            <div className="max-w-2xl mx-auto space-y-4">
              {openPositions.map((position, index) => (
                <div key={index} className="flex items-center justify-between p-6 bg-card border border-border rounded-lg">
                  <div>
                    <h3 className="font-semibold text-foreground">{position.title}</h3>
                    <p className="text-sm text-muted-foreground">{position.type} • {position.location}</p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/contact">Solliciteer</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">
              Geen passende vacature?
            </h2>
            <p className="text-muted-foreground mb-6">
              Stuur ons een open sollicitatie. We zijn altijd benieuwd naar gemotiveerde mensen.
            </p>
            <Button asChild size="lg">
              <Link to="/contact">Neem Contact Op</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Jobs;
