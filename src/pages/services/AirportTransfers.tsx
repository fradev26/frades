import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Plane, Clock, CheckCircle, Shield, Users, Award } from "lucide-react";

const AirportTransfers = () => {
  const features = [
    { icon: Clock, text: "Vluchtmonitoring - we volgen uw vlucht" },
    { icon: Shield, text: "Gratis wachttijd bij vertraging" },
    { icon: Users, text: "Professionele chauffeurs" },
    { icon: Award, text: "Comfortabele voertuigen" },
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
                <Plane className="w-10 h-10 text-background" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Luchthaven & Haven Transfers
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Betrouwbaar vervoer van en naar alle Nederlandse luchthavens en havens. 
                Nooit meer stress over uw transfer.
              </p>
              <Button asChild size="lg">
                <Link to="/">Nu Boeken</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Waarom kiezen voor onze transfers?
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {features.map((feature, index) => (
                <div key={index} className="text-center p-6 bg-card border border-border rounded-lg">
                  <feature.icon className="w-8 h-8 text-primary mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Locations Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Beschikbare Locaties
            </h2>
            <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {["Schiphol Airport", "Rotterdam The Hague Airport", "Eindhoven Airport", "Maastricht Aachen Airport", "Haven van Rotterdam", "Haven van Amsterdam"].map((location) => (
                <div key={location} className="flex items-center gap-2 p-4 bg-card border border-border rounded-lg">
                  <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                  <span className="text-sm text-foreground">{location}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">
              Klaar om te boeken?
            </h2>
            <p className="text-muted-foreground mb-6">
              Boek nu uw transfer en reis zorgeloos.
            </p>
            <Button asChild size="lg">
              <Link to="/">Boek Uw Transfer</Link>
            </Button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default AirportTransfers;
