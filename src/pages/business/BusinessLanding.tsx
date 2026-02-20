import { Link, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Receipt,
  Clock,
  Headphones,
  Zap,
  FileText,
  BarChart3,
  ArrowRight,
  Car,
  CalendarCheck,
  MapPin,
  TrendingUp,
  Phone,
} from "lucide-react";
import SEOHead from "@/components/seo/SEOHead";
import dashboardPreview from "@/assets/business-dashboard-preview.png";

const BusinessLanding = () => {
  const { t } = useTranslation("business");
  const { user, isBusinessAccount } = useAuth();

  // Redirect logged-in business users to dashboard
  if (user && isBusinessAccount) {
    return <Navigate to="/business" replace />;
  }

  return (
    <>
      <SEOHead
        title="FRADES Business – Zakelijk Vervoer"
        description="Vaste tarieven, maandelijkse facturatie en 24/7 support voor uw bedrijf."
      />
      <Header />
      <main className="min-h-screen pt-16">
        {/* Hero Section */}
        <section className="hero-pattern py-20 md:py-32">
          <div className="max-w-5xl mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground tracking-tight">
              {t("landing.heroTitle")}
            </h1>
            <p className="mt-6 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              {t("landing.heroSubtitle")}
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button variant="taxi" size="xl">
                  {t("landing.ctaSignup")}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="outline" size="xl">
                  {t("landing.ctaContact")}
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Dashboard Preview */}
        <section className="py-16 md:py-24 bg-secondary/30">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-4">
              {t("landing.previewTitle")}
            </h2>
            <p className="text-muted-foreground text-center mb-12 max-w-xl mx-auto">
              {t("landing.previewSubtitle")}
            </p>

            {/* Dashboard Screenshot */}
            <div className="relative rounded-xl border border-border overflow-hidden shadow-2xl">
              <img 
                src={dashboardPreview} 
                alt={t("landing.previewTitle")} 
                className="w-full h-auto"
                loading="lazy"
              />
              {/* Fade overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background/80" />
            </div>
          </div>
        </section>

        {/* Benefits Grid */}
        <section className="py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-12">
              {t("landing.benefitsTitle")}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <BenefitCard icon={<Receipt />} title={t("landing.benefit1Title")} desc={t("landing.benefit1Desc")} />
              <BenefitCard icon={<Zap />} title={t("landing.benefit2Title")} desc={t("landing.benefit2Desc")} />
              <BenefitCard icon={<Headphones />} title={t("landing.benefit3Title")} desc={t("landing.benefit3Desc")} />
              <BenefitCard icon={<Clock />} title={t("landing.benefit4Title")} desc={t("landing.benefit4Desc")} />
              <BenefitCard icon={<BarChart3 />} title={t("landing.benefit5Title")} desc={t("landing.benefit5Desc")} />
              <BenefitCard icon={<FileText />} title={t("landing.benefit6Title")} desc={t("landing.benefit6Desc")} />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 md:py-24 bg-secondary/30">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-12">
              {t("landing.howTitle")}
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <Step number="1" icon={<MapPin />} title={t("landing.step1Title")} desc={t("landing.step1Desc")} />
              <Step number="2" icon={<Car />} title={t("landing.step2Title")} desc={t("landing.step2Desc")} />
              <Step number="3" icon={<Receipt />} title={t("landing.step3Title")} desc={t("landing.step3Desc")} />
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 md:py-28">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              {t("landing.ctaTitle")}
            </h2>
            <p className="text-muted-foreground mb-8">
              {t("landing.ctaSubtitle")}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/auth">
                <Button variant="taxi" size="xl">
                  {t("landing.ctaSignup")}
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
              <a href="tel:+32470123456">
                <Button variant="outline" size="xl">
                  <Phone className="w-5 h-5" />
                  {t("landing.ctaCall")}
                </Button>
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

// Sub-components

const BenefitCard = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <Card className="glass-card-hover">
    <CardContent className="p-6">
      <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-foreground mb-4">
        {icon}
      </div>
      <h3 className="font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </CardContent>
  </Card>
);

const Step = ({ number, icon, title, desc }: { number: string; icon: React.ReactNode; title: string; desc: string }) => (
  <div className="text-center">
    <div className="w-14 h-14 rounded-full bg-foreground text-background flex items-center justify-center mx-auto mb-4 text-lg font-bold">
      {number}
    </div>
    <h3 className="font-semibold text-foreground mb-2">{title}</h3>
    <p className="text-sm text-muted-foreground">{desc}</p>
  </div>
);

export default BusinessLanding;
