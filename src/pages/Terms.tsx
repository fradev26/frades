import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const Terms = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Algemene Voorwaarden
              </h1>
              <p className="text-lg text-muted-foreground">
                Laatst bijgewerkt: 1 januari 2026
              </p>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto prose prose-gray">
              <div className="space-y-8">
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">1. Algemeen</h2>
                  <p className="text-muted-foreground">
                    Deze algemene voorwaarden zijn van toepassing op alle diensten van TaxiFlow. 
                    Door gebruik te maken van onze diensten gaat u akkoord met deze voorwaarden.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">2. Boekingen</h2>
                  <p className="text-muted-foreground">
                    Boekingen kunnen worden gemaakt via onze website of telefonisch. 
                    Een boeking is definitief na ontvangst van een bevestiging van TaxiFlow. 
                    Annuleringen dienen minimaal 2 uur voor de geplande ophaaltijd te worden doorgegeven.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">3. Tarieven en Betaling</h2>
                  <p className="text-muted-foreground">
                    Alle prijzen zijn inclusief BTW tenzij anders vermeld. Betaling geschiedt 
                    contant, per pin of via de app. Bij late annulering of no-show kunnen 
                    annuleringskosten in rekening worden gebracht.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">4. Aansprakelijkheid</h2>
                  <p className="text-muted-foreground">
                    TaxiFlow is verzekerd voor passagiersvervoer. Wij zijn niet aansprakelijk 
                    voor schade aan of verlies van persoonlijke eigendommen, tenzij er sprake 
                    is van grove nalatigheid van onze kant.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">5. Gedragsregels</h2>
                  <p className="text-muted-foreground">
                    Passagiers dienen zich te houden aan de aanwijzingen van de chauffeur. 
                    Roken is niet toegestaan in de voertuigen. Bij wangedrag kan de rit 
                    worden beëindigd zonder restitutie.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">6. Klachten</h2>
                  <p className="text-muted-foreground">
                    Klachten kunnen worden ingediend via ons contactformulier of per e-mail. 
                    Wij streven ernaar om klachten binnen 5 werkdagen te behandelen.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">7. Wijzigingen</h2>
                  <p className="text-muted-foreground">
                    TaxiFlow behoudt zich het recht voor om deze voorwaarden te wijzigen. 
                    Wijzigingen worden op onze website gepubliceerd.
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

export default Terms;
