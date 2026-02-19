import { BusinessLayout } from "@/components/business/BusinessLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Phone, Mail, MessageCircle, Clock } from "lucide-react";

const faqs = [
  {
    question: "Hoe werkt de maandfacturatie?",
    answer: "Alle ritten worden automatisch geregistreerd en gebundeld. Op de laatste werkdag van de maand ontvangt u een factuur met een overzicht van alle ritten, inclusief BTW-details."
  },
  {
    question: "Wat is Corporate Premium?",
    answer: "Bij 8 of meer ritten per maand ontvangt u automatisch Corporate Premium status. Dit geeft u -5% op luchthaventarieven, vrijstelling van nacht-/weekendtoeslagen en geen surge pricing."
  },
  {
    question: "Kan ik een rit annuleren?",
    answer: "Ja. Annulering meer dan 12 uur vooraf is kosteloos. Tussen 4-12 uur vooraf wordt 50% annulatiekost aangerekend. Minder dan 4 uur vooraf is 100% van het tarief verschuldigd."
  },
  {
    question: "Hoe voeg ik meerdere medewerkers toe?",
    answer: "Neem contact op met ons zakelijk team. Wij kunnen meerdere accounts koppelen aan uw bedrijfsprofiel zodat alle ritten op één factuur verschijnen."
  },
];

export default function BusinessSupport() {
  return (
    <BusinessLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">24/7 Support</h1>
          <p className="text-muted-foreground mt-1">
            Persoonlijke ondersteuning voor zakelijke klanten
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Contact options */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Neem contact op</h2>
            <Card className="hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-center gap-4">
                <Phone className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold text-lg">Bel ons</p>
                  <a href="tel:+32470000000" className="text-primary hover:underline">+32 470 00 00 00</a>
                  <p className="text-sm text-muted-foreground mt-1">24/7 bereikbaar</p>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-center gap-4">
                <MessageCircle className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold text-lg">WhatsApp</p>
                  <a href="https://wa.me/32470000000" target="_blank" rel="noopener" className="text-primary hover:underline">
                    Start een gesprek
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">Snelste manier om ons te bereiken</p>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-center gap-4">
                <Mail className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold text-lg">E-mail</p>
                  <a href="mailto:business@frades.be" className="text-primary hover:underline">business@frades.be</a>
                  <p className="text-sm text-muted-foreground mt-1">Antwoord binnen 2 uur</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex items-center gap-4">
                <Clock className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-semibold text-lg">Bereikbaarheid</p>
                  <p className="text-sm text-muted-foreground">Telefoon & WhatsApp: 24/7</p>
                  <p className="text-sm text-muted-foreground">E-mail: antwoord binnen 2 uur (ma-vr), 4 uur (weekend)</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* FAQ */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Veelgestelde vragen</h2>
            <Card>
              <CardContent className="p-6">
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, i) => (
                    <AccordionItem key={i} value={`faq-${i}`}>
                      <AccordionTrigger className="text-left text-sm font-medium">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </BusinessLayout>
  );
}
