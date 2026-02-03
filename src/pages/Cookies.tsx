import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const Cookies = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Cookie Beleid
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
            <div className="max-w-3xl mx-auto">
              <div className="space-y-8">
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Wat zijn cookies?</h2>
                  <p className="text-muted-foreground">
                    Cookies zijn kleine tekstbestanden die op uw apparaat worden opgeslagen 
                    wanneer u onze website bezoekt. Ze helpen ons om uw ervaring te verbeteren 
                    en onze diensten te optimaliseren.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Welke cookies gebruiken wij?</h2>
                  <div className="space-y-4">
                    <div className="p-4 bg-card border border-border rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Noodzakelijke cookies</h3>
                      <p className="text-sm text-muted-foreground">
                        Deze cookies zijn essentieel voor het functioneren van de website, 
                        zoals het onthouden van uw boekingsgegevens.
                      </p>
                    </div>
                    <div className="p-4 bg-card border border-border rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Analytische cookies</h3>
                      <p className="text-sm text-muted-foreground">
                        Wij gebruiken deze cookies om te begrijpen hoe bezoekers onze 
                        website gebruiken, zodat we deze kunnen verbeteren.
                      </p>
                    </div>
                    <div className="p-4 bg-card border border-border rounded-lg">
                      <h3 className="font-semibold text-foreground mb-2">Functionele cookies</h3>
                      <p className="text-sm text-muted-foreground">
                        Deze cookies onthouden uw voorkeuren, zoals taalinstellingen 
                        en favoriete locaties.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Cookies beheren</h2>
                  <p className="text-muted-foreground">
                    U kunt uw browserinstellingen aanpassen om cookies te blokkeren of te 
                    verwijderen. Houd er rekening mee dat dit invloed kan hebben op de 
                    functionaliteit van onze website.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Contact</h2>
                  <p className="text-muted-foreground">
                    Heeft u vragen over ons cookiebeleid? Neem dan contact met ons op 
                    via info@taxiflow.nl.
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
