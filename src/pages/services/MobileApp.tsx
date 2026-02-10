import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";
import { Smartphone, Clock, Users, Star } from "lucide-react";

const MobileApp = () => {
  const { t } = useTranslation('seo');
  const features = [
    { 
      icon: Smartphone, 
      title: "Online Booking",
      description: "Book your ride easily through our website. Mobile app coming soon."
    },
    { 
      icon: Clock, 
      title: "Flexible Scheduling",
      description: "Choose your pickup time and plan your ride in advance."
    },
    { 
      icon: Users, 
      title: "Professional Chauffeurs",
      description: "Discreet, experienced drivers focused on comfort and reliability."
    },
    { 
      icon: Star, 
      title: "Comfortable Experience",
      description: "Comfortable vehicles with on-board Wi-Fi and complimentary water."
    },
  ];

  const upcomingFeatures = [
    "Real-time ride updates",
    "Save favorite drivers",
    "Saved preferences and favorites",
    "Driver ratings and feedback",
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('mobileApp.title')}
        description={t('mobileApp.description')}
        path="/services/mobile-app"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-32 pb-12">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
                Mobile App
              </h1>
              <p className="text-lg text-muted-foreground">
                Book your chauffeur online, simply and reliably.
              </p>
            </div>
          </div>
        </section>

        {/* What to expect Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-foreground mb-3">
                What to expect
              </h2>
              <p className="text-muted-foreground">
                A simple and reliable way to book a professional chauffeur via web and mobile.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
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

        {/* What's coming next Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto">
              <h2 className="text-3xl font-bold text-foreground text-center mb-8">
                What's coming next
              </h2>
              
              <ul className="space-y-4">
                {upcomingFeatures.map((feature, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-foreground" />
                    <span className="text-foreground">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default MobileApp;
