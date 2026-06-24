import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import SEOHead from "@/components/seo/SEOHead";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Mail, Phone, MapPin, Clock } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { normalizePhoneNumber } from "@/lib/utils";

const Contact = () => {
  const { t } = useTranslation('seo');
  const { t: tCommon } = useTranslation('common');
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      toast.error(tCommon('validation.fillRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('https://tvhemnuiphhjlzfvsbsz.supabase.co/functions/v1/send-contact-form', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send message');
      }

      toast.success(tCommon('contact.successMessage'));
      setFormData({ name: "", email: "", phone: "", message: "" });
    } catch (error) {
      console.error('Error sending contact form:', error);
      toast.error(tCommon('contact.errorMessage'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    { icon: Mail, label: tCommon('contact.email'), value: "taxi@frades.be", href: "mailto:taxi@frades.be" },
    { icon: Phone, label: tCommon('contact.phone'), value: "+32 495 81 60 07", href: "tel:+32495816007" },
    { icon: MapPin, label: tCommon('contact.address'), value: "België", href: null },
    { icon: Clock, label: tCommon('contact.availability'), value: "24/7", href: null },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title={t('contact.title')}
        description={t('contact.description')}
        path="/contact"
      />
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="pt-24 pb-16 bg-secondary/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4">
                {t('contact.title')}
              </h1>
              <p className="text-lg text-muted-foreground">
                {tCommon('contact.formSubtitle')}
              </p>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="grid lg:grid-cols-2 gap-12 max-w-5xl mx-auto">
              {/* Contact Form */}
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-6">{tCommon('contact.formTitle')}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-foreground mb-1">
                      {tCommon('contact.nameLabel')}
                    </label>
                    <Input
                      id="name"
                      type="text"
                      placeholder={tCommon('contact.nameLabel')}
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1">
                      {tCommon('contact.emailLabel')}
                    </label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="naam@voorbeeld.be"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-foreground mb-1">
                      {tCommon('contact.phoneLabel')}
                    </label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+32 470 12 34 56"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      onBlur={(e) => setFormData({ ...formData, phone: normalizePhoneNumber(e.target.value) })}
                      disabled={isSubmitting}
                    />
                  </div>
                  <div>
                    <label htmlFor="message" className="block text-sm font-medium text-foreground mb-1">
                      {tCommon('contact.messageLabel')}
                    </label>
                    <Textarea
                      id="message"
                      placeholder={tCommon('contact.messagePlaceholder')}
                      rows={5}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                    {isSubmitting ? tCommon('sending') : tCommon('contact.submitButton')}
                  </Button>
                </form>
              </div>

               {/* Contact Info */}
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-6">{tCommon('contact.contactInfo')}</h2>
                <div className="space-y-4">
                  {contactInfo.map((item, index) => (
                    <div key={index} className="flex items-start gap-4 p-4 bg-card border border-border rounded-lg">
                      <item.icon className="w-5 h-5 text-primary mt-0.5" />
                      <div>
                        <p className="text-sm text-muted-foreground">{item.label}</p>
                        {item.href ? (
                          <a href={item.href} className="font-medium text-foreground hover:text-primary transition-colors">
                            {item.value}
                          </a>
                        ) : (
                          <p className="font-medium text-foreground">{item.value}</p>
                        )}
                      </div>
                    </div>
                  ))}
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

export default Contact;
