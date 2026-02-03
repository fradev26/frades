import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const Privacy = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Privacy Beleid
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
                  <h2 className="text-xl font-bold text-foreground mb-4">Inleiding</h2>
                  <p className="text-muted-foreground">
                    TaxiFlow hecht grote waarde aan de bescherming van uw persoonsgegevens. 
                    In dit privacybeleid leggen wij uit welke gegevens wij verzamelen, 
                    waarom wij dit doen en hoe wij uw privacy waarborgen.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Welke gegevens verzamelen wij?</h2>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Naam en contactgegevens (e-mail, telefoonnummer)</li>
                    <li>Adresgegevens voor ophaal- en afleverlocaties</li>
                    <li>Betalingsgegevens</li>
                    <li>Ritgeschiedenis en voorkeuren</li>
                    <li>Communicatie met onze klantenservice</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Waarom verzamelen wij deze gegevens?</h2>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Om uw boekingen te verwerken en ritten uit te voeren</li>
                    <li>Om contact met u op te nemen over uw boekingen</li>
                    <li>Om onze dienstverlening te verbeteren</li>
                    <li>Om te voldoen aan wettelijke verplichtingen</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Hoe beveiligen wij uw gegevens?</h2>
                  <p className="text-muted-foreground">
                    Wij nemen passende technische en organisatorische maatregelen om uw 
                    persoonsgegevens te beschermen tegen verlies, misbruik en onbevoegde 
                    toegang. Onze website maakt gebruik van SSL-encryptie.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Uw rechten</h2>
                  <p className="text-muted-foreground mb-4">
                    U heeft het recht om:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Inzage te vragen in uw persoonsgegevens</li>
                    <li>Uw gegevens te laten corrigeren of verwijderen</li>
                    <li>Bezwaar te maken tegen de verwerking van uw gegevens</li>
                    <li>Uw gegevens over te laten dragen naar een andere partij</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Bewaartermijn</h2>
                  <p className="text-muted-foreground">
                    Wij bewaren uw persoonsgegevens niet langer dan noodzakelijk voor de 
                    doeleinden waarvoor zij zijn verzameld, tenzij wij wettelijk verplicht 
                    zijn de gegevens langer te bewaren.
                  </p>
                </div>

                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">Contact</h2>
                  <p className="text-muted-foreground">
                    Heeft u vragen over ons privacybeleid of wilt u gebruik maken van uw 
                    rechten? Neem dan contact met ons op via privacy@taxiflow.nl.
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

export default Privacy;
