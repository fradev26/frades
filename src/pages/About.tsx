import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";
import { getFAQSchema, ABOUT_FAQS } from "@/lib/structuredData";
import { MapPin, Clock, ShieldCheck, Star, Award, Users, TrendingUp, Linkedin } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useSystemSetting } from "@/hooks/useSystemSettings";

const About = () => {
  const { t, i18n } = useTranslation('seo');
  
  // Get all translations for this page - including feature items and story
  const pageData = t('aboutPage', { returnObjects: true }) as any;
  const features = pageData?.features || [];
  const storyItems = pageData?.storyItems || [];

  // Fetch team drivers from system_settings
  const { data: teamSetting } = useSystemSetting("team_drivers");
  const { data: visibilitySetting } = useSystemSetting("team_section_visible");
  const teamDrivers = (teamSetting?.value && Array.isArray(teamSetting.value) 
    ? teamSetting.value 
    : []) as { name: string; image: string; linkedin: string }[];
  const showTeamSection = visibilitySetting?.value !== false && teamDrivers.length > 0;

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
                {pageData?.heroTitle}
              </h1>
              <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
                {pageData?.heroSubtitle}
              </p>
            </div>
          </div>
        </section>

        {/* Feature Cards Section */}
        <section className="pb-20">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              {features.map((feature: any, index: number) => {
                const iconMap: any = { MapPin, Clock, ShieldCheck, Star };
                const Icon = iconMap[Object.keys(iconMap)[index]] || MapPin;
                return (
                  <div 
                    key={index} 
                    className="flex flex-col items-center text-center p-8 bg-card border border-border rounded-xl"
                  >
                    <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mb-5">
                      <Icon className="w-6 h-6 text-success" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-3">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="py-20 bg-secondary/50">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">
              {pageData?.storyTitle}
            </h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              {storyItems.map((item: any, index: number) => {
                // Map icon strings to actual icon components
                const iconMap: any = { Award, Users, TrendingUp };
                const Icon = iconMap[Object.keys(iconMap)[index]] || Award;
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

        {/* Team Section */}
        {showTeamSection && (
          <section className="py-20">
            <div className="container mx-auto px-4">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">
                {pageData?.team?.title}
              </h2>
              <div className={`grid grid-cols-1 ${teamDrivers.length === 1 ? 'max-w-sm' : teamDrivers.length === 2 ? 'md:grid-cols-2 max-w-3xl' : 'md:grid-cols-2 lg:grid-cols-3 max-w-5xl'} gap-8 mx-auto`}>
                {teamDrivers.map((driver, index) => (
                  <div
                    key={index}
                    className="flex flex-col items-center text-center p-8 border border-border rounded-xl"
                  >
                    <Avatar className="w-32 h-32 mb-6">
                      <AvatarImage src={driver.image} alt={driver.name} />
                      <AvatarFallback className="text-3xl font-semibold">
                        {driver.name?.split(' ').map((n: string) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <h3 className="text-lg font-semibold text-foreground mb-2">{driver.name}</h3>
                    {driver.linkedin && (
                      <a
                        href={driver.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Linkedin className="w-4 h-4" />
                        LinkedIn
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Core Values Section */}
        <section className="py-20">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground text-center mb-16">
              {pageData?.valuesTitle}
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-5xl mx-auto">
              {features.map((feature: any, index: number) => {
                // Map icon names to actual icon components
                const iconMap: any = { MapPin, Clock, ShieldCheck, Star };
                const Icon = iconMap[Object.keys(iconMap)[index]] || MapPin;
                return (
                  <div key={index} className="flex flex-col items-center text-center">
                    <div className="w-12 h-12 rounded-full bg-success/10 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5 text-success" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
