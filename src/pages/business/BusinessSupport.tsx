import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Phone, Mail, MessageCircle, Clock } from "lucide-react";

export default function BusinessSupport() {
  const { t } = useTranslation('business');

  const faqs = [
    { question: t('support.faq1q'), answer: t('support.faq1a') },
    { question: t('support.faq2q'), answer: t('support.faq2a') },
    { question: t('support.faq3q'), answer: t('support.faq3a') },
    { question: t('support.faq4q'), answer: t('support.faq4a') },
  ];

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('support.title')}</h1>
          <p className="text-muted-foreground mt-1">{t('support.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{t('support.contactUs')}</h2>
            <Card className="hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-center gap-4">
                <Phone className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold text-lg">{t('support.callUs')}</p>
                  <a href="tel:+32495816007" className="text-primary hover:underline">+32 495 81 60 07</a>
                  <p className="text-sm text-muted-foreground mt-1">{t('support.available247')}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-center gap-4">
                <MessageCircle className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold text-lg">{t('support.whatsapp')}</p>
                  <a href="https://wa.me/32470000000" target="_blank" rel="noopener" className="text-primary hover:underline">
                    {t('support.startConversation')}
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">{t('support.fastestWay')}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:border-primary/30 transition-colors">
              <CardContent className="p-6 flex items-center gap-4">
                <Mail className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold text-lg">{t('support.emailLabel')}</p>
                  <a href="mailto:business@frades.be" className="text-primary hover:underline">business@frades.be</a>
                  <p className="text-sm text-muted-foreground mt-1">{t('support.replyWithin2h')}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 flex items-center gap-4">
                <Clock className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-semibold text-lg">{t('support.availability')}</p>
                  <p className="text-sm text-muted-foreground">{t('support.phoneWhatsapp247')}</p>
                  <p className="text-sm text-muted-foreground">{t('support.emailReplyTime')}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-semibold">{t('support.faq')}</h2>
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
