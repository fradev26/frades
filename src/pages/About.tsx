import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";
import { getFAQSchema, ABOUT_FAQS } from "@/lib/structuredData";
import { MapPin, Clock, ShieldCheck, Star, Award, Users, TrendingUp } from "lucide-react";

const About = () => {
  const { t, i18n } = useTranslation('seo');
  const features = [
    { 
      icon: MapPin, 
      title: "Duidelijke pick-up en drop-off", 
      description: "Pick-up en drop-off locaties zijn vooraf duidelijk gecommuniceerd." 
    },
    { 
      icon: Clock, 
      title: "24/7 beschikbaarheid", 
      description: "Onze services zijn beschikbaar dag en nacht, inclusief vroege en late ritten." 
    },
    { 
      icon: ShieldCheck, 
      title: "Veilige reizen", 
      description: "Onze chauffeurs zijn gescreend en voertuigen zijn regelmatig geïnspecteerd." 
    },
    { 
      icon: Star, 
      title: "Professionele service", 
      description: "Ervaren chauffeurs gericht op comfort, discretie en betrouwbaarheid." 
    },
  ];

  const story = [
    {
      icon: Award,
      title: "Onze Missie",
      description: "FRADES biedt betrouwbare, luxe chauffeursservice met uitzonderlijke kwaliteit. Wij geloven dat elke rit een ervaring moet zijn, niet zomaar vervoer."
    },
    {
      icon: Users,
      title: "Het Team",
      description: "Onze chauffeurs zijn niet alleen goed opgeleid, maar ook passioneel over het verlenen van service. Ze begrijpen dat punctualiteit en professionaliteit niet verhandelbaar zijn."
    },
    {
      icon: TrendingUp,
      title: "Onze Belofte",
      description: "Elke rit, elke klant en elke detail telt. We streven naar 100% tevredenheid door voortdurend onze service te verbeteren."
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('about.title')}
        description={t('about.description')}
        path="/about"
        structuredData={getFAQSchema(ABOUT_FAQS[i18n.language] || ABOUT_FAQS.nl)}
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-6">
                Waarom FRADES kiezen?
              </h1>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                We richten ons op duidelijke communicatie, professionele chauffeurs en een soepele boeking van begin tot einde.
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

        {/* Story Section */}
        <section className="py-20 bg-secondary/50">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">
              Onze verhaal
            </h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {story.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div key={index} className="flex flex-col items-center text-center">
                    <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center mb-6">
                      <Icon className="w-7 h-7 text-primary-foreground" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-3">{item.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Core Values Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">
              Onze kernwaarden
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
