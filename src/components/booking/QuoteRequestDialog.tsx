import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Mail, Phone, MapPin, Calendar, Clock, Loader2, CheckCircle } from "lucide-react";
import { useBooking } from "./BookingContext";
import { supabase } from "@/integrations/supabase/client";
import { normalizePhoneNumber } from "@/lib/utils";
import { toast } from "sonner";
import { format, Locale } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";

const dateLocales: Record<string, Locale> = { nl, en: enUS, fr, de };

interface QuoteRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuoteRequestDialog({ open, onOpenChange }: QuoteRequestDialogProps) {
  useUpdateBlocker("quote-request", open);
  const { t, i18n } = useTranslation('booking');
  const currentLocale = dateLocales[i18n.language] || nl;
  const booking = useBooking();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: booking.customerEmail || "",
    phone: booking.customerPhone || "",
    notes: "",
  });

  const handleSubmit = async () => {
    if (!formData.email || !formData.name) {
      toast.error(t('common:validation.fillRequired', { defaultValue: 'Vul naam en e-mailadres in' }));
      return;
    }

    setIsSubmitting(true);

    try {
      // Get formatted date/time
      const pickupDateTime = booking.getPickupDateTime();
      const dateStr = pickupDateTime ? format(pickupDateTime, "EEEE d MMMM yyyy", { locale: currentLocale }) : t('common:notSpecified', { defaultValue: 'Niet opgegeven' });
      const timeStr = pickupDateTime ? format(pickupDateTime, "HH:mm") : t('common:notSpecified', { defaultValue: 'Niet opgegeven' });

      // Send email via edge function
      const { error } = await supabase.functions.invoke("send-quote-request", {
        body: {
          customerName: formData.name,
          customerEmail: formData.email,
          customerPhone: normalizePhoneNumber(formData.phone),
          pickupAddress: booking.pickupAddress,
          destinationAddress: booking.destinationAddress,
          date: dateStr,
          time: timeStr,
          passengers: booking.passengers,
          notes: formData.notes,
          zoneInfo: booking.zoneInfo,
          routeDistance: booking.routeDistance,
          routeDuration: booking.routeDuration,
        },
      });

      if (error) throw error;

      setIsSubmitted(true);
      toast.success(t('quoteSent'));
      
      // Close after 2 seconds
      setTimeout(() => {
        onOpenChange(false);
        setIsSubmitted(false);
        booking.resetBooking();
      }, 2000);

    } catch (error) {
      console.error("Error sending quote request:", error);
      toast.error(t('common:error.tryAgain', { defaultValue: 'Er ging iets mis. Probeer het opnieuw.' }));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="h-8 w-8 text-success" />
            </div>
            <DialogTitle className="mb-2">{t('quoteSent')}</DialogTitle>
            <DialogDescription>
              {t('quoteConfirmation')}
            </DialogDescription>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {t('requestQuote')}
          </DialogTitle>
          <DialogDescription>
            {t('quoteRequiredDesc')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Route Summary */}
          <div className="p-3 bg-secondary rounded-lg space-y-2 text-sm">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-muted-foreground">Van</p>
                <p className="font-medium">{booking.pickupAddress}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-muted-foreground">Naar</p>
                <p className="font-medium">{booking.destinationAddress}</p>
              </div>
            </div>
            {booking.date && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{format(booking.date, "d MMMM yyyy", { locale: currentLocale })}</span>
                {booking.time && (
                  <>
                    <Clock className="h-4 w-4 text-muted-foreground ml-2" />
                    <span>{booking.time}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Contact Form */}
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="quote_name">{t('common:name', { defaultValue: 'Naam' })} *</Label>
              <Input
                id="quote_name"
                placeholder={t('common:yourName', { defaultValue: 'Uw naam' })}
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote_email" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                {t('email')} *
              </Label>
              <Input
                id="quote_email"
                type="email"
                placeholder={t('emailPlaceholder')}
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote_phone" className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                {t('phone')}
              </Label>
              <Input
                id="quote_phone"
                type="tel"
                placeholder={t('phonePlaceholder')}
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                onBlur={(e) => setFormData({ ...formData, phone: normalizePhoneNumber(e.target.value) })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quote_notes">{t('additionalNotes')}</Label>
              <Textarea
                id="quote_notes"
                placeholder={t('common:additionalInfo', { defaultValue: 'Eventuele extra informatie...' })}
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('common:cancel', { defaultValue: 'Annuleren' })}
          </Button>
          <Button 
            variant="taxi" 
            onClick={handleSubmit}
            disabled={isSubmitting || !formData.name || !formData.email}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {t('common:sending', { defaultValue: 'Verzenden...' })}
              </>
            ) : (
              <>
                <FileText className="h-4 w-4 mr-2" />
                {t('common:send', { defaultValue: 'Verzenden' })}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}