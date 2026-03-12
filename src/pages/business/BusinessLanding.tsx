import { useState, useRef, useEffect } from "react";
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
  MapPin,
  Phone,
  MessageSquare,
  Bot,
  Sparkles,
  BrainCircuit,
} from "lucide-react";
import SEOHead from "@/components/seo/SEOHead";
import dashboardPreview from "@/assets/business-dashboard-preview.png";

const BusinessLanding = () => {
  const { t } = useTranslation("business");
  const { user, isBusinessAccount } = useAuth();

  if (user && isBusinessAccount) {
    return <Navigate to="/business" replace />;
  }

  return (
    <>
      <SEOHead
        title="Frades Chauffeurs Service Business — Zakelijk Vervoer met AI"
        description="Boek via FradeX AI, vaste tarieven, maandelijkse facturatie en 24/7 support voor uw bedrijf."
      />
      <Header />
      <main className="min-h-screen pt-16">
        {/* Hero Section */}
        <section className="hero-pattern py-20 md:py-32">
          <div className="max-w-6xl mx-auto px-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary mb-6">
              <Sparkles className="w-4 h-4" />
              FradeX AI
            </div>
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

        {/* Split Preview: AI Chat + Dashboard */}
        <section className="py-16 md:py-24 bg-secondary/30">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex flex-col gap-12">
              {/* AI Chat Mockup */}
              <div className="max-w-4xl mx-auto w-full">
                <div className="flex items-center gap-2 mb-2">
                  <Bot className="w-5 h-5 text-primary" />
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    {t("landing.chatTitle")}
                  </h2>
                </div>
                <p className="text-muted-foreground mb-6">
                  {t("landing.chatSubtitle")}
                </p>
                <ChatMockup t={t} />
              </div>

              {/* Dashboard Preview */}
              <div className="max-w-4xl mx-auto w-full">
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                    {t("landing.previewTitle")}
                  </h2>
                </div>
                <p className="text-muted-foreground mb-6">
                  {t("landing.previewSubtitle")}
                </p>
                <div className="rounded-xl border border-border overflow-hidden shadow-2xl">
                  <img
                    src={dashboardPreview}
                    alt={t("landing.previewTitle")}
                    className="w-full h-auto"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FradeX AI Features */}
        <section className="py-16 md:py-24">
          <div className="max-w-6xl mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
                {t("landing.aiTitle")}
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto">
                {t("landing.aiSubtitle")}
              </p>
            </div>
            <div className="grid sm:grid-cols-3 gap-6">
              <AIFeatureCard
                icon={<MessageSquare className="w-6 h-6" />}
                title={t("landing.ai1Title")}
                desc={t("landing.ai1Desc")}
              />
              <AIFeatureCard
                icon={<BrainCircuit className="w-6 h-6" />}
                title={t("landing.ai2Title")}
                desc={t("landing.ai2Desc")}
              />
              <AIFeatureCard
                icon={<Sparkles className="w-6 h-6" />}
                title={t("landing.ai3Title")}
                desc={t("landing.ai3Desc")}
              />
            </div>
          </div>
        </section>

        {/* Benefits Grid */}
        <section className="py-16 md:py-24 bg-secondary/30">
          <div className="max-w-6xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-12">
              {t("landing.benefitsTitle")}
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <BenefitCard icon={<Receipt />} title={t("landing.benefit1Title")} desc={t("landing.benefit1Desc")} />
              <BenefitCard icon={<Zap />} title={t("landing.benefit2Title")} desc={t("landing.benefit2Desc")} />
              <BenefitCard icon={<Headphones />} title={t("landing.benefit3Title")} desc={t("landing.benefit3Desc")} />
              <BenefitCard icon={<Bot />} title={t("landing.benefit4Title")} desc={t("landing.benefit4Desc")} />
              <BenefitCard icon={<BarChart3 />} title={t("landing.benefit5Title")} desc={t("landing.benefit5Desc")} />
              <BenefitCard icon={<FileText />} title={t("landing.benefit6Title")} desc={t("landing.benefit6Desc")} />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 md:py-24">
          <div className="max-w-5xl mx-auto px-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground text-center mb-12">
              {t("landing.howTitle")}
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              <Step number="1" icon={<MessageSquare />} title={t("landing.step1Title")} desc={t("landing.step1Desc")} />
              <Step number="2" icon={<Car />} title={t("landing.step2Title")} desc={t("landing.step2Desc")} />
              <Step number="3" icon={<Receipt />} title={t("landing.step3Title")} desc={t("landing.step3Desc")} />
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 md:py-28 bg-secondary/30">
          <div className="max-w-4xl mx-auto px-4 text-center">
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
              <a href="tel:+32495816007">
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

// Chat mockup component with staggered scroll-reveal animation
const ChatMockup = ({ t }: { t: (key: string) => string }) => {
  const [visibleCount, setVisibleCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          // Reveal messages one by one with 400ms stagger
          [0, 1, 2, 3].forEach((i) => {
            setTimeout(() => setVisibleCount(i + 1), i * 500);
          });
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const messages = [
    { side: "end" as const, style: "bg-primary text-primary-foreground rounded-br-md", text: t("landing.chatMsg1") },
    { side: "start" as const, style: "bg-muted text-foreground rounded-bl-md", text: t("landing.chatMsg2") },
    { side: "end" as const, style: "bg-primary text-primary-foreground rounded-br-md", text: t("landing.chatMsg3") },
    { side: "start" as const, style: "bg-muted text-foreground rounded-bl-md", text: t("landing.chatMsg4") },
  ];

  return (
    <div ref={containerRef} className="rounded-xl border border-border bg-card shadow-2xl overflow-hidden">
      {/* Chat header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-muted/50">
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
          <Bot className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">FradeX</p>
          <p className="text-xs text-muted-foreground">{t("landing.chatOnline")}</p>
        </div>
      </div>
      {/* Chat messages */}
      <div className="p-4 space-y-3 min-h-[400px]">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex justify-${msg.side} transition-all duration-500 ease-out ${
              i < visibleCount
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
            }`}
          >
            <div className={`rounded-2xl ${msg.style} px-4 py-2.5 max-w-[70%] text-sm`}>
              {msg.text}
            </div>
          </div>
        ))}
      </div>
      {/* Input bar */}
      <div className="px-4 py-3 border-t border-border">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2">
          <span className="text-sm text-muted-foreground flex-1">{t("landing.chatPlaceholder")}</span>
          <ArrowRight className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
    </div>
  );
};

// Sub-components

const AIFeatureCard = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <Card className="glass-card-hover border-primary/10">
    <CardContent className="p-6 text-center">
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4">
        {icon}
      </div>
      <h3 className="font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{desc}</p>
    </CardContent>
  </Card>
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
