import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { 
  Car, 
  ShieldCheck, 
  Clock, 
  Users, 
  TrendingUp, 
  Award,
  MapPin,
  Building,
  ArrowRight
} from "lucide-react";

const Jobs = () => {
  const benefits = [
    { 
      icon: Car, 
      title: "Premium Fleet", 
      description: "Drive our latest luxury vehicles and enjoy the best." 
    },
    { 
      icon: ShieldCheck, 
      title: "Stability", 
      description: "Secure contracts and reliable income for full-time drivers." 
    },
    { 
      icon: Clock, 
      title: "Flexibility", 
      description: "Choose your work schedule with freedom and ease, work-life balance matters." 
    },
    { 
      icon: Users, 
      title: "Elite Clients", 
      description: "Work with VIP clientele, alongside our exclusive partners." 
    },
    { 
      icon: TrendingUp, 
      title: "Growth", 
      description: "Reward outstanding performance with career growth opportunities." 
    },
    { 
      icon: Award, 
      title: "Excellence", 
      description: "Join a team that values professionalism and attention to detail." 
    },
  ];

  const openPositions = [
    { 
      number: "01",
      title: "Professional Chauffeur", 
      type: "Full-time / Freelance", 
      location: "Belgium",
      description: "As a professional chauffeur at FRADES, you represent our brand. Safely and stylishly transport clients to their destinations.",
      tags: ["Presentable & discreet", "Client-focused", "5+ years experience", "Dutch & English"]
    },
    { 
      number: "02",
      title: "VIP Event Chauffeur", 
      type: "Part-time / Flexible", 
      location: "Belgium",
      description: "Chauffeur for exclusive hospitality events and special occasions. Flexible schedule with focus on premium service.",
      tags: ["Hospitality experience", "Flexible availability", "Excellent presentation", "Service-oriented mindset"]
    },
    { 
      number: "03",
      title: "Office & Planning Support", 
      type: "Full-time / Part-time", 
      location: "Belgium",
      description: "Support our team with planning, dispatch, and customer service. You are the link between our chauffeurs and clients.",
      tags: ["Planning & dispatch", "Customer service skills", "Administrative support", "Flemish-required"]
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Werken bij FRADES — Vacatures Chauffeur"
        description="Word chauffeur bij FRADES. Professioneel werk met premium voertuigen, flexibele uren en uitstekende arbeidsvoorwaarden."
        path="/jobs"
      />
      <Header />
      
      <main className="flex-1">
        {/* Why Choose Us Section */}
        <section className="pt-24 pb-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center mb-12">
              <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase mb-4">
                Why Choose Us
              </p>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                A Career of Distinction
              </h1>
              <p className="text-lg text-muted-foreground">
                At FRADES, we offer more than employment. We offer a path to premium careers.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {benefits.map((benefit, index) => (
                <div 
                  key={index} 
                  className="flex flex-col items-center text-center p-8 bg-card border border-border rounded-xl hover:shadow-md transition-shadow"
                >
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-4">
                    <benefit.icon className="w-5 h-5 text-foreground" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{benefit.title}</h3>
                  <p className="text-sm text-muted-foreground">{benefit.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Open Positions Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto text-center mb-12">
              <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase mb-4">
                Open Positions
              </p>
              <h2 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Join Our Team
              </h2>
              <p className="text-lg text-muted-foreground">
                Find your place within the FRADES family.
              </p>
            </div>

            <div className="max-w-4xl mx-auto space-y-6">
              {openPositions.map((position) => (
                <div 
                  key={position.number} 
                  className="flex flex-col md:flex-row md:items-start justify-between gap-6 p-6 md:p-8 bg-card border border-border rounded-xl"
                >
                  <div className="flex-1">
                    <div className="flex items-start gap-4 mb-3">
                      <span className="text-sm text-muted-foreground font-medium">{position.number}</span>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground mb-2">{position.title}</h3>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-4 h-4" />
                            {position.location}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Building className="w-4 h-4" />
                            {position.type}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <p className="text-muted-foreground mb-4 ml-8">
                      {position.description}
                    </p>
                    
                    <div className="flex flex-wrap gap-2 ml-8">
                      {position.tags.map((tag, tagIndex) => (
                        <span 
                          key={tagIndex}
                          className="px-3 py-1 text-sm text-muted-foreground bg-secondary rounded-full border border-border"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <Button 
                    asChild 
                    className="bg-foreground text-background hover:bg-foreground/90 md:self-start"
                  >
                    <a href="mailto:taxi@frades.be?subject=Application: Professional Chauffeur">
                      Apply Now
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </a>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-24 bg-foreground text-background">
          <div className="container mx-auto px-4 text-center">
            <p className="text-sm font-medium tracking-widest text-muted-foreground uppercase mb-4">
              Ready to Begin
            </p>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Your Journey Starts Here
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-8">
              Send us your CV and application. We'll be in touch to discuss your future with FRADES.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                asChild 
                variant="outline" 
                size="lg"
                className="border-background text-background bg-transparent hover:bg-background hover:text-foreground"
              >
                <a href="mailto:taxi@frades.be?subject=Job Application">
                  Apply Now
                </a>
              </Button>
              <Button 
                asChild 
                size="lg"
                className="bg-background text-foreground hover:bg-background/90"
              >
                <Link to="/contact">
                  Contact Us
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Jobs;
