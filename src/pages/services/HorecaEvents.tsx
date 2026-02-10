import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { getServiceSchema, getFAQSchema, HORECA_FAQS } from "@/lib/structuredData";
import { useTranslation } from "react-i18next";
import { Users, Calendar, Star, Check, Mail, Sparkles } from "lucide-react";

const HorecaEvents = () => {
  const { t, i18n } = useTranslation('seo');
  const features = [
    { 
      icon: Users, 
      title: "Guest-focused service",
      description: "Professional chauffeurs providing discreet, punctual and comfortable transport."
    },
    { 
      icon: Calendar, 
      title: "Event Integration",
      description: "Careful planning and coordinated arrivals for your events."
    },
    { 
      icon: Star, 
      title: "Premium Service",
      description: "Comfortable vehicles with on-board Wi-Fi and complimentary water."
    },
  ];

  const partnershipServices = [
    "Hotel pick-up & drop-off",
    "Restaurant guest transfers",
    "Corporate transport",
    "Wedding & event transport",
    "Festival & concert shuttles",
    "VIP guest transport",
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('horecaEvents.title')}
        description={t('horecaEvents.description')}
        path="/services/horeca-events"
        structuredData={[
          getServiceSchema("Horeca & Events Transport", "Professionele chauffeursservice voor hospitality, evenementen en zakelijke partners."),
          getFAQSchema(HORECA_FAQS[i18n.language] || HORECA_FAQS.nl),
        ]}
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-12">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Horeca & Events
              </h1>
              <p className="text-lg text-muted-foreground mb-2">
                Professional chauffeur services for hospitality, events and business partners.
              </p>
              <p className="text-muted-foreground">
                Ideal for hotels, restaurants, event organisers and corporate partners.
              </p>
            </div>
          </div>
        </section>

        {/* Why Work With Us Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-foreground mb-3">
                Why work with us
              </h2>
              <p className="text-muted-foreground">
                Reliable chauffeur services tailored to your guests and events.
              </p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
              {features.map((feature, index) => (
                <div key={index} className="text-center p-8 bg-card border border-border rounded-xl">
                  <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-secondary flex items-center justify-center">
                    <feature.icon className="w-7 h-7 text-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-3">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Partnership Services Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-12 items-start max-w-5xl mx-auto">
              {/* Left - Service List */}
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-4">
                  Partnership services
                </h2>
                <p className="text-muted-foreground mb-2">
                  For hospitality venues, events and business partners.
                </p>
                <p className="text-muted-foreground mb-6">
                  Flexible transport solutions for guests, staff and attendees.
                </p>
                
                <ul className="space-y-3">
                  {partnershipServices.map((service, index) => (
                    <li key={index} className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-foreground" />
                      <span className="text-foreground">{service}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Right - Contact Card */}
              <div className="p-8 bg-card border border-border rounded-xl text-center">
                <div className="w-14 h-14 mx-auto mb-5 rounded-lg bg-foreground flex items-center justify-center">
                  <Sparkles className="w-7 h-7 text-background" />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-3">
                  Discuss your transport needs
                </h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Contact us to discuss tailored transport solutions for your business or event.
                </p>
                <a 
                  href="mailto:events@frades.nl" 
                  className="inline-flex items-center gap-2 px-6 py-3 bg-secondary border border-border rounded-lg text-sm text-foreground hover:bg-secondary/80 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  events@frades.nl
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default HorecaEvents;
