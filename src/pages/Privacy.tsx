import { COMPANY_ADDRESS } from "@/lib/companyAddress";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";

const Privacy = () => {
  const { t } = useTranslation('seo');
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('privacy.title')}
        description={t('privacy.description')}
        path="/privacy"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                Privacyverklaring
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
                {/* 1. Wie is verantwoordelijk */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">1. Wie is verantwoordelijk voor de verwerking?</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Frades BV is verantwoordelijk voor de verwerking van uw persoonsgegevens 
                      zoals beschreven in deze privacyverklaring.
                    </p>
                    <div className="mt-4 p-4 bg-card border border-border rounded-lg">
                      <p><strong>Frades BV</strong></p>
                      <p>{COMPANY_ADDRESS.street}</p>
                      <p>{COMPANY_ADDRESS.postalCode} {COMPANY_ADDRESS.city}, België</p>
                      <p>Ondernemingsnummer: BE1022.876.282</p>
                      <p>E-mail: taxi@frades.be</p>
                    </div>
                  </div>
                </div>

                {/* 2. Welke persoonsgegevens */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">2. Welke persoonsgegevens verwerken wij?</h2>
                  <div className="text-muted-foreground space-y-4">
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Klantgegevens</h3>
                      <ul className="list-disc list-inside space-y-2">
                        <li>Naam en voornaam</li>
                        <li>Contactgegevens (e-mailadres, telefoonnummer)</li>
                        <li>Adresgegevens (ophaal- en afleverlocaties)</li>
                        <li>Betalingsgegevens</li>
                        <li>Ritgeschiedenis en voorkeuren</li>
                        <li>Communicatie met onze klantenservice</li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Technische gegevens</h3>
                      <ul className="list-disc list-inside space-y-2">
                        <li>IP-adres</li>
                        <li>Browsertype en -versie</li>
                        <li>Apparaatgegevens</li>
                        <li>Locatiegegevens (met uw toestemming)</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 3. Doeleinden */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">3. Voor welke doeleinden verwerken wij uw gegevens?</h2>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Het verwerken en uitvoeren van uw boekingen en ritten</li>
                    <li>Het contacteren van u over uw reserveringen</li>
                    <li>Het afhandelen van betalingen en facturatie</li>
                    <li>Het verbeteren van onze dienstverlening</li>
                    <li>Het voldoen aan wettelijke verplichtingen</li>
                    <li>Het versturen van relevante informatie over onze diensten (met uw toestemming)</li>
                    <li>Het behandelen van klachten en geschillen</li>
                  </ul>
                </div>

                {/* 4. Rechtsgrond */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">4. Rechtsgrond van de verwerking</h2>
                  <p className="text-muted-foreground mb-3">
                    Wij verwerken uw persoonsgegevens op basis van:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li><strong>Uitvoering van de overeenkomst:</strong> om de door u geboekte rit uit te voeren</li>
                    <li><strong>Wettelijke verplichting:</strong> om te voldoen aan fiscale en boekhoudkundige verplichtingen</li>
                    <li><strong>Gerechtvaardigd belang:</strong> om onze diensten te verbeteren en fraude te voorkomen</li>
                    <li><strong>Toestemming:</strong> voor marketingcommunicatie en niet-essentiële cookies</li>
                  </ul>
                </div>

                {/* 5. Delen met derden */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">5. Delen van persoonsgegevens met derden</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Wij delen uw persoonsgegevens alleen met derden wanneer dit noodzakelijk is:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li><strong>Betalingsdienstverleners:</strong> voor het verwerken van betalingen</li>
                      <li><strong>IT-dienstverleners:</strong> voor het beheer van onze systemen</li>
                      <li><strong>Overheidsinstanties:</strong> wanneer wij hiertoe wettelijk verplicht zijn</li>
                    </ul>
                    <p className="mt-2">
                      Wij verkopen uw gegevens nooit aan derden voor marketingdoeleinden.
                    </p>
                  </div>
                </div>

                {/* 6. Bewaartermijnen */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">6. Bewaartermijnen</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Wij bewaren uw persoonsgegevens niet langer dan noodzakelijk:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li><strong>Rit- en facturatiegegevens:</strong> 7 jaar (wettelijke fiscale bewaarplicht)</li>
                      <li><strong>Accountgegevens:</strong> tot 2 jaar na laatste activiteit</li>
                      <li><strong>Marketingcommunicatie:</strong> tot intrekking van uw toestemming</li>
                      <li><strong>Klachtendossiers:</strong> 3 jaar na afhandeling</li>
                    </ul>
                  </div>
                </div>

                {/* 7. Beveiliging */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">7. Beveiliging van gegevens</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Wij nemen passende technische en organisatorische maatregelen om uw 
                      persoonsgegevens te beschermen tegen:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li>Ongeoorloofde toegang</li>
                      <li>Verlies of vernietiging</li>
                      <li>Onbevoegde wijziging</li>
                    </ul>
                    <p className="mt-2">
                      Onze website maakt gebruik van SSL-encryptie om de overdracht van gegevens te beveiligen.
                    </p>
                  </div>
                </div>

                {/* 8. Uw rechten */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">8. Uw rechten</h2>
                  <p className="text-muted-foreground mb-3">
                    Onder de Algemene Verordening Gegevensbescherming (AVG/GDPR) heeft u de volgende rechten:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li><strong>Recht op inzage:</strong> u kunt opvragen welke gegevens wij van u verwerken</li>
                    <li><strong>Recht op correctie:</strong> u kunt onjuiste gegevens laten corrigeren</li>
                    <li><strong>Recht op verwijdering:</strong> u kunt vragen om uw gegevens te verwijderen</li>
                    <li><strong>Recht op bezwaar:</strong> u kunt bezwaar maken tegen bepaalde verwerkingen</li>
                    <li><strong>Recht op beperking:</strong> u kunt de verwerking laten beperken</li>
                    <li><strong>Recht op overdraagbaarheid:</strong> u kunt uw gegevens in een gangbaar formaat ontvangen</li>
                    <li><strong>Recht op intrekking toestemming:</strong> u kunt eerder gegeven toestemming intrekken</li>
                  </ul>
                  <p className="text-muted-foreground mt-4">
                    Om uw rechten uit te oefenen, kunt u contact opnemen via taxi@frades.be.
                  </p>
                </div>

                {/* 9. Klachten */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">9. Klachten</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Indien u een klacht heeft over de verwerking van uw persoonsgegevens, 
                      kunt u contact met ons opnemen via taxi@frades.be.
                    </p>
                    <p>
                      U heeft ook het recht om een klacht in te dienen bij de toezichthoudende autoriteit:
                    </p>
                    <div className="mt-4 p-4 bg-card border border-border rounded-lg">
                      <p><strong>Gegevensbeschermingsautoriteit (GBA)</strong></p>
                      <p>Drukpersstraat 35</p>
                      <p>1000 Brussel</p>
                      <p>Website: <a href="https://www.gegevensbeschermingsautoriteit.be" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">www.gegevensbeschermingsautoriteit.be</a></p>
                    </div>
                  </div>
                </div>

                {/* 10. Wijzigingen */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">10. Wijzigingen</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Wij behouden ons het recht voor om deze privacyverklaring te wijzigen. 
                      Wijzigingen worden op onze website gepubliceerd.
                    </p>
                    <p>
                      Bij belangrijke wijzigingen zullen wij u hiervan op de hoogte stellen 
                      via e-mail of via een melding op onze website.
                    </p>
                  </div>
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
