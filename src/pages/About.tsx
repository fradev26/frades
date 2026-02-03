import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { MapPin, Clock, ShieldCheck, Star } from "lucide-react";

const About = () => {
  const features = [
    { 
      icon: MapPin, 
      title: "Clear pick-up and drop-off", 
      description: "Pick-up and drop-off locations and timing are clearly communicated in advance." 
    },
    { 
      icon: Clock, 
      title: "24/7 availability", 
      description: "Our services are available day and night, including early and late trips." 
    },
    { 
      icon: ShieldCheck, 
      title: "Safe travel", 
      description: "Our chauffeurs are screened and our vehicles are regularly inspected." 
    },
    { 
      icon: Star, 
      title: "Professional service", 
      description: "Experienced chauffeurs focused on comfort, discretion and reliability." 
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
                Why choose FRADES?
              </h1>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                We focus on clear communication, professional drivers and a smooth booking experience from start to finish.
              </p>
            </div>
          </div>
        </section>

        {/* Feature Cards Section */}
        <section className="pb-20">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {features.map((feature, index) => (
                <div 
                  key={index} 
                  className="flex flex-col items-center text-center p-8 bg-card border border-border rounded-xl"
                >
                  <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mb-5">
                    <feature.icon className="w-6 h-6 text-success" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-3">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Key Service Principles Section */}
        <section className="py-20 bg-secondary/50">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">
              Key service principles
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto">
              {features.map((feature, index) => (
                <div key={index} className="flex flex-col items-center text-center">
                  <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mb-4">
                    <feature.icon className="w-5 h-5 text-success" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
