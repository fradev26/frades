import { COMPANY_ADDRESS_LINE } from "@/lib/companyAddress";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";
import { usePricingConfig } from "@/hooks/usePricing";
import { useActiveZonePricingTiers } from "@/hooks/useZonePricingTiers";

const Terms = () => {
  const { t } = useTranslation('seo');
  const { data: pricing } = usePricingConfig();
  const { data: zoneTiers = [] } = useActiveZonePricingTiers();

  // Dynamische kosten uit database met fallback
  const cancellationFee = pricing?.cancellation_fee ?? 20;
  const noShowFee = pricing?.no_show_fee ?? 30;
  
  // Tarieven
  const basePrice = pricing?.base_price ?? 5;
  const pricePerKm = pricing?.price_per_km ?? 0.75;
  const pricePerMinute = pricing?.price_per_minute ?? 1;
  const hourlyRate = pricing?.hourly_rate ?? 150;
  const nightSurcharge = pricing?.night_surcharge_percent ?? 20;
  const weekendSurcharge = pricing?.weekend_surcharge_percent ?? 20;
  const peakHourFactor = pricing?.peak_hour_factor ?? 1.15;
  const airportSurcharge = pricing?.airport_surcharge ?? 20;

  const formatCurrency = (value: number) => 
    new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);

  const formatPercent = (value: number) => `${Math.round(value)}%`;

  // Get zone tiers for display (exclude quote-only zones)
  const displayZones = zoneTiers.filter(z => !z.requires_quote && z.positioning_fee !== null);
  const maxPositioningFee = Math.max(...displayZones.map(z => Number(z.positioning_fee) || 0), 0);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('terms.title')}
        description={t('terms.description')}
        path="/terms"
      />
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
                Taxidiensten Frades BV
              </p>
            </div>
          </div>
        </section>

        {/* Content Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto">
              <div className="space-y-8">
                {/* 1. Identiteit van de vervoerder */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">1. Identiteit van de vervoerder</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p><strong>Naam:</strong> Frades BV</p>
                    <p><strong>Maatschappelijke zetel:</strong> {COMPANY_ADDRESS_LINE}, België</p>
                    <p><strong>Ondernemingsnummer:</strong> BE1022.876.282</p>
                    <p><strong>E-mail:</strong> taxi@frades.be</p>
                    <p><strong>Website:</strong> www.frades.be</p>
                  </div>
                </div>

                {/* 2. Toepasselijkheid */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">2. Toepasselijkheid</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Deze Algemene Voorwaarden zijn van toepassing op alle ritten, reserveringen en diensten 
                      aangeboden door Frades BV, hierna "de vervoerder" genoemd.
                    </p>
                    <p>
                      Door gebruik te maken van onze diensten aanvaardt de klant deze voorwaarden integraal.
                    </p>
                    <p>
                      Afwijkingen van deze voorwaarden zijn enkel geldig indien schriftelijk overeengekomen.
                    </p>
                  </div>
                </div>

                {/* 3. Diensten */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">3. Diensten</h2>
                  <p className="text-muted-foreground mb-3">
                    Frades BV biedt de volgende diensten aan:
                  </p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Taxivervoer op aanvraag</li>
                    <li>Luchthavenvervoer (transfers van en naar luchthavens)</li>
                    <li>Chauffeursdiensten per uur</li>
                    <li>Gereserveerde ritten (vooraf geboekt vervoer)</li>
                    <li>Evenementenvervoer</li>
                    <li>Zakelijk vervoer</li>
                  </ul>
                </div>

                {/* 4. Totstandkoming van de overeenkomst */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">4. Totstandkoming van de overeenkomst</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Een overeenkomst komt tot stand op het moment dat:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li>De klant een reservering plaatst via de website, app of telefonisch, en</li>
                      <li>De vervoerder de reservering bevestigt (mondeling, schriftelijk of via de app)</li>
                    </ul>
                    <p className="mt-2">
                      Bij ritten zonder voorafgaande reservering (straattaxi) ontstaat de overeenkomst op het 
                      moment dat de klant instapt.
                    </p>
                  </div>
                </div>

                {/* 5. Prijzen en tarieven */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">5. Prijzen en tarieven</h2>
                  <div className="text-muted-foreground space-y-4">
                    
                    {/* 5.1 Basistarieven */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">5.1 Basistarieven (ritten per route)</h3>
                      <p className="mb-2">De prijs voor ritten op routebasis wordt berekend volgens:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li><strong>Startprijs:</strong> {formatCurrency(basePrice)} per rit</li>
                        <li><strong>Kilometerprijs:</strong> {formatCurrency(pricePerKm)} per gereden kilometer</li>
                        <li><strong>Tijdprijs:</strong> {formatCurrency(pricePerMinute)} per minuut rijtijd</li>
                      </ul>
                    </div>

                    {/* 5.2 Uurtarief */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">5.2 Chauffeursdiensten per uur</h3>
                      <p>
                        Voor ritten op uurbasis geldt een vast tarief van {formatCurrency(hourlyRate)} per uur, 
                        inclusief alle kosten (brandstof, chauffeur, verzekering). Minimum boekingsduur is 2 uur.
                      </p>
                    </div>

                    {/* 5.3 Zone positioneringskosten */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">5.3 Zone positioneringskosten</h3>
                      <p className="mb-2">
                        Afhankelijk van de ophaallocatie kan een positioneringskost worden aangerekend. 
                        Deze kost dekt de aanrijkosten van de chauffeur naar de ophaallocatie:
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        {displayZones.map((zone) => (
                          <li key={zone.id}>
                            <strong>{zone.zone_name}</strong> ({zone.min_distance_km}-{zone.max_distance_km} km van hub): {formatCurrency(Number(zone.positioning_fee) || 0)}
                          </li>
                        ))}
                        <li>
                          <strong>Op maat / offerte</strong> (&gt;90 km van hub): prijs op aanvraag
                        </li>
                      </ul>
                    </div>

                    {/* 5.4 Tijdsgebonden toeslagen */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">5.4 Tijdsgebonden toeslagen</h3>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li><strong>Nachttoeslag:</strong> +{formatPercent(nightSurcharge)} (ritten tussen 22:00 en 06:00)</li>
                        <li><strong>Weekendtoeslag:</strong> +{formatPercent(weekendSurcharge)} (zaterdag en zondag)</li>
                        <li><strong>Piekurentoeslag:</strong> +{formatPercent((peakHourFactor - 1) * 100)} (doordeweeks 07:00-09:00 en 17:00-19:00)</li>
                      </ul>
                      <p className="mt-2 text-sm">
                        Toeslagen zijn cumulatief. Een rit op zaterdagnacht kan zowel de nacht- als weekendtoeslag omvatten.
                      </p>
                    </div>

                    {/* 5.5 Luchthaventarieven */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">5.5 Luchthaventarieven</h3>
                      <p className="mb-2">Voor ritten van of naar een luchthaven geldt een toeslag:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li><strong>Naar luchthaven:</strong> +{formatCurrency(airportSurcharge)}</li>
                        <li><strong>Vanaf luchthaven:</strong> +{formatCurrency(airportSurcharge * 0.5)}</li>
                      </ul>
                      <p className="mt-2 text-sm">
                        Het verschil in tarief is gebaseerd op de terugrijtijd voor de chauffeur (dead mileage).
                      </p>
                    </div>

                    {/* 5.6 Richtprijs */}
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">5.6 Richtprijs en definitieve prijs</h3>
                      <p>
                        De prijs die in het boekingsscherm wordt getoond, is een <strong>richtprijs</strong> op basis 
                        van berekende afstanden en geschatte duur. De definitieve prijs kan wijzigen naargelang 
                        de werkelijke omstandigheden, zoals:
                      </p>
                      <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                        <li>Werkelijke wachttijd bij ophalen</li>
                        <li>Omrijden of routewijzigingen door verkeersomstandigheden</li>
                        <li>Extra stops niet vooraf medegedeeld</li>
                        <li>Gewijzigde bestemming tijdens de rit</li>
                      </ul>
                      <p className="mt-2">
                        Voor gereserveerde ritten kan een vaste prijs worden afgesproken. 
                        Deze prijs is bindend, behoudens onvoorziene omstandigheden.
                      </p>
                    </div>

                    <p className="mt-2">
                      <strong>Alle prijzen zijn inclusief BTW</strong>, tenzij anders vermeld. 
                      De actuele tarieven zijn steeds beschikbaar via onze website of op aanvraag.
                    </p>
                  </div>
                </div>

                {/* 6. Betaling */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">6. Betaling</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Betaling geschiedt onmiddellijk na afloop van de rit, tenzij anders overeengekomen.
                    </p>
                    <p>
                      Wij aanvaarden de volgende betaalmiddelen:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li>Contant</li>
                      <li>Bancontact / Maestro</li>
                      <li>Creditcard (Visa, Mastercard)</li>
                      <li>Online betaling via de app of website</li>
                    </ul>
                    <p className="mt-2">
                      Voor zakelijke klanten kan facturatie worden overeengekomen. 
                      Facturen dienen binnen 14 dagen na factuurdatum te worden voldaan.
                    </p>
                  </div>
                </div>

                {/* 7. Reserveringen, annuleringen en no-show */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">7. Reserveringen, annuleringen en no-show</h2>
                  <div className="text-muted-foreground space-y-4">
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Reserveringen</h3>
                      <p>
                        Reserveringen kunnen worden gemaakt via de website, app, telefoon of e-mail. 
                        Een reservering is pas definitief na bevestiging door de vervoerder.
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">Annuleringen</h3>
                      <ul className="list-disc list-inside space-y-2">
                        <li>Annulering meer dan 2 uur voor de geplande ophaaltijd: kosteloos</li>
                        <li>Annulering minder dan 2 uur voor de geplande ophaaltijd: {formatCurrency(cancellationFee)} annuleringskosten</li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground mb-2">No-show</h3>
                      <p>
                        Bij no-show (niet opdagen zonder annulering) wordt een bedrag van {formatCurrency(noShowFee)} in rekening gebracht.
                      </p>
                      <p className="mt-2">
                        De chauffeur wacht maximaal 10 minuten na de afgesproken ophaaltijd. 
                        Na deze wachttijd wordt de rit als no-show beschouwd.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 8. Uitvoering van de rit */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">8. Uitvoering van de rit</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      De vervoerder verbindt zich ertoe de klant veilig en comfortabel te vervoeren 
                      naar de opgegeven bestemming.
                    </p>
                    <p>
                      De vervoerder bepaalt de route, tenzij de klant uitdrukkelijk een andere route wenst. 
                      Extra kosten als gevolg van een door de klant gekozen route zijn voor rekening van de klant.
                    </p>
                    <p>
                      Bij vertragingen door omstandigheden buiten de controle van de vervoerder 
                      (files, weersomstandigheden, wegomleggingen) kan de vervoerder niet aansprakelijk 
                      worden gesteld.
                    </p>
                  </div>
                </div>

                {/* 9. Verplichtingen van de klant */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">9. Verplichtingen van de klant</h2>
                  <p className="text-muted-foreground mb-3">De klant verbindt zich ertoe:</p>
                  <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                    <li>Op tijd aanwezig te zijn op de afgesproken ophaallocatie</li>
                    <li>Correcte contactgegevens en ritinformatie te verstrekken</li>
                    <li>Zich te gedragen conform de aanwijzingen van de chauffeur</li>
                    <li>Niet te roken in het voertuig</li>
                    <li>Geen schade toe te brengen aan het voertuig</li>
                    <li>Kinderen te vervoeren in een geschikt kinderzitje (indien van toepassing)</li>
                  </ul>
                  <p className="text-muted-foreground mt-3">
                    Bij wangedrag of het niet naleven van deze verplichtingen kan de chauffeur de rit 
                    onmiddellijk beëindigen. De klant blijft in dat geval het volledige ritbedrag verschuldigd.
                  </p>
                </div>

                {/* 10. Aansprakelijkheid */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">10. Aansprakelijkheid</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      De vervoerder is verzekerd voor het vervoer van passagiers conform de wettelijke vereisten.
                    </p>
                    <p>
                      De vervoerder is niet aansprakelijk voor:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li>Schade aan of verlies van persoonlijke eigendommen van de klant, 
                          tenzij er sprake is van grove nalatigheid</li>
                      <li>Indirecte schade of gevolgschade</li>
                      <li>Vertragingen veroorzaakt door overmacht</li>
                    </ul>
                    <p className="mt-2">
                      Eventuele schade aan het voertuig veroorzaakt door de klant wordt op de klant verhaald.
                    </p>
                  </div>
                </div>

                {/* 11. Klachten */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">11. Klachten</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Klachten kunnen worden ingediend via:
                    </p>
                    <ul className="list-disc list-inside space-y-2 ml-4">
                      <li>E-mail: taxi@frades.be</li>
                      <li>Schriftelijk: Frades BV, {COMPANY_ADDRESS_LINE}</li>
                    </ul>
                    <p className="mt-2">
                      Wij streven ernaar klachten binnen 14 werkdagen te behandelen.
                    </p>
                  </div>
                </div>

                {/* 12. Toepasselijk recht en bevoegde rechtbank */}
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-4">12. Toepasselijk recht en bevoegde rechtbank</h2>
                  <div className="text-muted-foreground space-y-2">
                    <p>
                      Op alle overeenkomsten tussen de vervoerder en de klant is het Belgisch recht van toepassing.
                    </p>
                    <p>
                      Bij geschillen zijn uitsluitend de rechtbanken van Gent bevoegd.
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

export default Terms;
