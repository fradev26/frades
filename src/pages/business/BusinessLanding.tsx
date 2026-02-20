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

            {/* Mock Dashboard */}
            <div className="relative rounded-xl border border-border bg-card overflow-hidden shadow-lg pointer-events-none select-none">
              {/* Mock KPI Row */}
              <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                <MockKPI icon={<Car className="w-5 h-5 text-muted-foreground" />} label={t("landing.mockRides")} value="12" />
                <MockKPI icon={<TrendingUp className="w-5 h-5 text-muted-foreground" />} label={t("landing.mockRevenue")} value="€1.840" />
                <MockKPI icon={<Receipt className="w-5 h-5 text-muted-foreground" />} label={t("landing.mockInvoice")} value={t("landing.mockInvoiceValue")} />
                <MockKPI icon={<CalendarCheck className="w-5 h-5 text-muted-foreground" />} label={t("landing.mockUpcoming")} value="3" />
              </div>

              {/* Mock Recent Rides */}
              <div className="px-6 pb-6">
                <h3 className="text-sm font-semibold text-foreground mb-3">{t("dashboard.recentRides")}</h3>
                <div className="space-y-2">
                  <MockRide from="Antwerpen Centraal" to="Brussels Airport" time="09:00" price="€145" />
                  <MockRide from="Meir 23, Antwerpen" to="Gent-Sint-Pieters" time="14:30" price="€89" />
                  <MockRide from="Brussels Airport" to="Koningin Astridplein" time="18:15" price="€145" />
                </div>
              </div>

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

const MockKPI = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="bg-secondary/50 rounded-lg p-4">
    <div className="flex items-center gap-2 mb-1">
      {icon}
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
    <span className="text-xl font-bold text-foreground">{value}</span>
  </div>
);

const MockRide = ({ from, to, time, price }: { from: string; to: string; time: string; price: string }) => (
  <div className="flex items-center justify-between bg-secondary/30 rounded-lg px-4 py-3">
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-foreground truncate">{from} → {to}</p>
      <p className="text-xs text-muted-foreground">{time}</p>
    </div>
    <span className="text-sm font-semibold text-foreground ml-4">{price}</span>
  </div>
);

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
