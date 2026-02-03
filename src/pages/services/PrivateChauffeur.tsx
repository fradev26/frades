import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Clock, Shield, Star, Car, Coffee, Briefcase } from "lucide-react";

const PrivateChauffeur = () => {
  const features = [
    { icon: Clock, text: "Flexibele uren - u bepaalt de planning" },
    { icon: Shield, text: "Discrete en professionele service" },
    { icon: Star, text: "Topklasse voertuigen" },
    { icon: Car, text: "Chauffeur op afroep" },
  ];

  const useCases = [
    { icon: Briefcase, title: "Zakelijk", description: "Indruk maken op klanten met premium vervoer" },
    { icon: Coffee, title: "Dagje uit", description: "Ontspannen genieten zonder rijden" },
    { icon: Star, title: "Speciale gelegenheid", description: "Bruiloften, galas en meer" },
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
                <Clock className="w-10 h-10 text-background" />
              </div>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Privé Chauffeur Service
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                Uw persoonlijke chauffeur, wanneer u maar wilt. 
                Luxe, comfort en discretie verzekerd.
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
              Onze Privé Chauffeur Service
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

        {/* Use Cases Section */}
        <section className="py-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <h2 className="text-2xl font-bold text-foreground text-center mb-10">
              Ideaal Voor
            </h2>
            <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {useCases.map((useCase, index) => (
                <div key={index} className="text-center p-6 bg-card border border-border rounded-lg">
                  <useCase.icon className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h3 className="font-semibold text-foreground mb-2">{useCase.title}</h3>
                  <p className="text-sm text-muted-foreground">{useCase.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold text-foreground mb-4">
              Ervaar het verschil
            </h2>
            <p className="text-muted-foreground mb-6">
              Boek nu uw privé chauffeur en reis in stijl.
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

export default PrivateChauffeur;
