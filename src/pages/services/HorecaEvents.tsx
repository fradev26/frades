import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { PartyPopper, Utensils, Wine, Music, Users, Clock } from "lucide-react";

const HorecaEvents = () => {
  const services = [
    { icon: Utensils, title: "Restaurant Vervoer", description: "Breng uw gasten veilig naar huis" },
    { icon: Wine, title: "Evenementen", description: "Festivals, concerten en feesten" },
    { icon: Music, title: "Uitgaansleven", description: "Clubs en bars, zonder zorgen" },
    { icon: Users, title: "Groepsvervoer", description: "Tot 8 personen per rit" },
  ];

  const benefits = [
    "Vaste tarieven voor horeca partners",
    "Snelle ophaaltijden",
    "Ervaren nachtchauffeurs",
    "Directe facturatie mogelijk",
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-foreground flex items-center justify-center">
                <PartyPopper className="w-10 h-10 text-background" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Horeca & Evenementen
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Speciaal vervoer voor de horeca en evenementensector. 
                Uw gasten veilig thuisbrengen is onze prioriteit.
              </p>
              <Button asChild size="lg">
                <Link to="/contact">Word Partner</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Onze Diensten
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {services.map((service, index) => (
                <div key={index} className="text-center p-6 bg-card border border-border rounded-lg">
                  <service.icon className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold text-foreground mb-2">{service.title}</h3>
                  <p className="text-sm text-muted-foreground">{service.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Voordelen voor Partners
            </h2>
            <div className="grid md:grid-cols-2 gap-4 max-w-2xl mx-auto">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-center gap-3 p-4 bg-card border border-border rounded-lg">
                  <Clock className="w-5 h-5 text-success flex-shrink-0" />
                  <span className="text-sm text-foreground">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">
              Word een TaxiFlow Partner
            </h2>
            <p className="text-muted-foreground mb-6">
              Neem contact op voor een vrijblijvend gesprek over samenwerking.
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

export default HorecaEvents;
