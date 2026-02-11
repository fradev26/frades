import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { Link } from "react-router-dom";
import { Plane, Users, Calendar, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const services = [
  {
    icon: Plane,
    title: "Luchthaven & Haven Transfers",
    description: "Stressvrij vervoer van en naar luchthavens en cruiseterminals. Inclusief vluchttracking, gratis wachttijd en bagageservice.",
    path: "/services/airport-transfers",
    highlight: "Vanaf €116",
  },
  {
    icon: Users,
    title: "Privé Chauffeur",
    description: "Een toegewijde chauffeur tot uw beschikking. Boek per uur of voor een hele dag, met maximale flexibiliteit en comfort.",
    path: "/services/private-chauffeur",
    highlight: "Per uur boekbaar",
  },
  {
    icon: Calendar,
    title: "Horeca & Evenementen",
    description: "Professioneel gastenvervoer voor hotels, restaurants en evenementen. Discrete, stipte en comfortabele service.",
    path: "/services/horeca-events",
    highlight: "Op maat",
  },
];

const Services = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Services | FRADES"
        description="Ontdek onze premium chauffeursdiensten: luchthaventransfers, privé chauffeur en evenementenvervoer in Gent en omgeving."
        path="/services"
      />
      <Header />

      <main className="flex-1">
        {/* Hero */}
        <section className="pt-32 pb-16 px-4">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground mb-4">
              Onze Diensten
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Premium chauffeursdiensten in Gent en heel België. Altijd stipt, comfortabel en professioneel.
            </p>
          </div>
        </section>

        {/* Services Grid */}
        <section className="pb-24 px-4">
          <div className="max-w-5xl mx-auto grid gap-6 md:grid-cols-3">
            {services.map((service) => (
              <Link
                key={service.path}
                to={service.path}
                className="group relative flex flex-col rounded-2xl border border-border bg-card p-8 transition-all hover:shadow-lg hover:border-foreground/20"
              >
                <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-secondary">
                  <service.icon className="h-7 w-7 text-foreground" />
                </div>

                <h2 className="text-xl font-semibold text-foreground mb-3">
                  {service.title}
                </h2>

                <p className="text-muted-foreground text-sm leading-relaxed mb-6 flex-1">
                  {service.description}
                </p>

                <div className="flex items-center justify-between mt-auto">
                  <span className="text-xs font-medium text-muted-foreground bg-secondary px-3 py-1 rounded-full">
                    {service.highlight}
                  </span>
                  <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="pb-24 px-4">
          <div className="max-w-3xl mx-auto text-center bg-card border border-border rounded-2xl p-10">
            <h2 className="text-2xl font-bold text-foreground mb-3">
              Direct een rit boeken?
            </h2>
            <p className="text-muted-foreground mb-6">
              Geen account nodig. Vul uw bestemming in en ontvang direct een prijs.
            </p>
            <Link to="/">
              <Button size="lg">
                Boek nu
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Services;
