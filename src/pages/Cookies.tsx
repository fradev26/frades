import { COMPANY_ADDRESS } from "@/lib/companyAddress";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";

const Cookies = () => {
  const { t } = useTranslation('seo');
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('cookies.title')}
        description={t('cookies.description')}
        path="/cookies"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Cookieverklaring
              </h1>
              <p className="text-lg text-muted-foreground">
                Frades BV
              </p>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <div className="space-y-8">
                {/* 1. Wat zijn cookies */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">1. Wat zijn cookies?</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Cookies zijn kleine tekstbestanden die op uw apparaat (computer, tablet, smartphone) 
                      worden opgeslagen wanneer u onze website bezoekt.
                    </p>
                    <p>
                      Ze helpen ons om uw ervaring te verbeteren, de website correct te laten functioneren 
                      en om inzicht te krijgen in hoe bezoekers onze website gebruiken.
                    </p>
                  </div>
                </div>

                {/* 2. Wie plaatst cookies */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">2. Wie plaatst cookies?</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Deze website wordt beheerd door:
                    </p>
                    <div className="mt-4 p-4 bg-card border border-border rounded-lg">
                      <p><strong>Frades BV</strong></p>
                      <p>{COMPANY_ADDRESS.street}</p>
                      <p>{COMPANY_ADDRESS.postalCode} {COMPANY_ADDRESS.city}, België</p>
                      <p>E-mail: taxi@frades.be</p>
                    </div>
                    <p className="mt-4">
                      Wij plaatsen zowel eigen cookies (first-party cookies) als cookies van derden 
                      (third-party cookies) voor analytische doeleinden.
                    </p>
                  </div>
                </div>

                {/* 3. Welke cookies */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">3. Welke cookies gebruiken wij?</h2>
                  <div className="space-y-6">
                    {/* 3.1 Functionele cookies */}
                    <div className="p-4 bg-card border border-border rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">3.1 Functionele cookies (verplicht)</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        Deze cookies zijn noodzakelijk voor het correct functioneren van de website.
                      </p>
                      <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                        <li>Onthouden van uw sessie en inloggegevens</li>
                        <li>Opslaan van uw boekingsgegevens tijdens het reserveringsproces</li>
                        <li>Onthouden van uw taalvoorkeur</li>
                        <li>Beveiligingscookies ter bescherming tegen fraude</li>
                      </ul>
                      <p className="text-sm text-muted-foreground mt-3">
                        <strong>Rechtsgrond:</strong> Gerechtvaardigd belang (noodzakelijk voor werking website)
                      </p>
                    </div>

                    {/* 3.2 Analytische cookies */}
                    <div className="p-4 bg-card border border-border rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">3.2 Analytische cookies (met toestemming)</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        Deze cookies helpen ons te begrijpen hoe bezoekers onze website gebruiken.
                      </p>
                      <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                        <li>Google Analytics (geanonimiseerd IP-adres)</li>
                        <li>Bezoekersstatistieken en paginaweergaven</li>
                        <li>Herkomst van bezoekers</li>
                        <li>Gebruikte apparaten en browsers</li>
                      </ul>
                      <p className="text-sm text-muted-foreground mt-3">
                        <strong>Rechtsgrond:</strong> Toestemming
                      </p>
                    </div>

                    {/* 3.3 Marketing cookies */}
                    <div className="p-4 bg-card border border-border rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">3.3 Marketing- en trackingcookies (indien van toepassing)</h3>
                      <p className="text-sm text-muted-foreground mb-3">
                        Deze cookies kunnen worden gebruikt om gepersonaliseerde advertenties te tonen 
                        en de effectiviteit van marketingcampagnes te meten.
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Momenteel maken wij geen gebruik van marketing- en trackingcookies.
                      </p>
                      <p className="text-sm text-muted-foreground mt-3">
                        <strong>Rechtsgrond:</strong> Toestemming (indien van toepassing)
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4. Cookie-instellingen beheren */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">4. Cookie-instellingen beheren</h2>
                  <div className="text-muted-foreground space-y-4">
                    <p>
                      U kunt uw cookie-voorkeuren op verschillende manieren beheren:
                    </p>
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Via onze website</h3>
                      <p>
                        Bij uw eerste bezoek aan onze website wordt u gevraagd om uw cookie-voorkeuren 
                        in te stellen via onze cookiebanner.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Via uw browser</h3>
                      <p>
                        U kunt uw browserinstellingen aanpassen om cookies te blokkeren of te verwijderen. 
                        Hieronder vindt u links naar instructies voor de meest gebruikte browsers:
                      </p>
                      <ul className="list-disc list-inside space-y-2 mt-2">
                        <li><a href="https://support.google.com/chrome/answer/95647" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Google Chrome</a></li>
                        <li><a href="https://support.mozilla.org/nl/kb/cookies-verwijderen" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Mozilla Firefox</a></li>
                        <li><a href="https://support.apple.com/nl-be/guide/safari/sfri11471/mac" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Safari</a></li>
                        <li><a href="https://support.microsoft.com/nl-nl/microsoft-edge/cookies-verwijderen-in-microsoft-edge" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Microsoft Edge</a></li>
                      </ul>
                    </div>
                    <p className="mt-4">
                      <strong>Let op:</strong> Het blokkeren van functionele cookies kan de werking van 
                      onze website beïnvloeden. Sommige functies, zoals het boeken van een rit, 
                      werken mogelijk niet correct zonder deze cookies.
                    </p>
                  </div>
                </div>

                {/* 5. Bewaartermijnen */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">5. Bewaartermijnen</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      De bewaartermijn van cookies varieert:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li><strong>Sessiecookies:</strong> worden verwijderd wanneer u uw browser sluit</li>
                      <li><strong>Functionele cookies:</strong> maximaal 1 jaar</li>
                      <li><strong>Analytische cookies:</strong> maximaal 2 jaar</li>
                      <li><strong>Voorkeurscookies:</strong> maximaal 1 jaar</li>
                    </ul>
                  </div>
                </div>

                {/* 6. Wijzigingen */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">6. Wijzigingen</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Wij behouden ons het recht voor om deze cookieverklaring te wijzigen. 
                      Wijzigingen worden op deze pagina gepubliceerd.
                    </p>
                    <p>
                      Wij raden u aan deze pagina regelmatig te raadplegen om op de hoogte te blijven 
                      van eventuele wijzigingen.
                    </p>
                  </div>
                </div>

                {/* Contact */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Contact</h2>
                  <p className="text-muted-foreground">
                    Heeft u vragen over ons cookiebeleid? Neem dan contact met ons op via{" "}
                    <a href="mailto:taxi@frades.be" className="text-primary hover:underline">taxi@frades.be</a>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Cookies;
