import { useUpdateBlocker } from "@/lib/updateBlockers";
import { Mail, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBooking } from "@/components/booking/BookingContext";
import { normalizePhoneNumber } from "@/lib/utils";

const KioskPaymentStep = () => {
  useUpdateBlocker("kiosk-payment", true);
  const {
    customerEmail,
    setCustomerEmail,
    customerPhone,
    setCustomerPhone,
    calculatedPrice,
    originalPrice,
    isFirstRide,
  } = useBooking();

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Betaling</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Vul uw gegevens in en betaal met kaart
        </p>
      </div>

      {/* Price Summary */}
      {calculatedPrice && (
        <div className="space-y-2">
          <div className="bg-secondary rounded-lg p-6 text-center">
            <p className="text-sm text-muted-foreground">Totaalbedrag</p>
            {isFirstRide && originalPrice ? (
              <>
                <p className="text-lg line-through text-muted-foreground">
                  €{originalPrice.toFixed(2).replace(".", ",")}
                </p>
                <p className="text-5xl font-bold text-foreground">
                  €{calculatedPrice.toFixed(2).replace(".", ",")}
                </p>
                <p className="text-sm text-success font-medium mt-1">
                  10% korting op je eerste rit!
                </p>
              </>
            ) : (
              <p className="text-5xl font-bold text-foreground mt-1">
                €{calculatedPrice.toFixed(2).replace(".", ",")}
              </p>
            )}
          </div>
          <p className="text-xs text-muted-foreground bg-secondary/50 p-2 rounded border border-border">
            ℹ️ Dit is een richtprijs. De eindprijs kan afwijken op basis van werkelijke route en wachttijd.
          </p>
        </div>
      )}

      {/* Contact Information */}
      <div className="space-y-4">
        <h3 className="font-medium text-foreground">Contactgegevens</h3>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Mail className="w-4 h-4" />
            E-mailadres *
          </Label>
          <Input
            type="email"
            placeholder="uw@email.com"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className="h-14 text-lg"
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Phone className="w-4 h-4" />
            Telefoonnummer
          </Label>
          <Input
            type="tel"
            placeholder="+32 4XX XX XX XX"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            onBlur={(e) => setCustomerPhone(normalizePhoneNumber(e.target.value))}
            className="h-14 text-lg"
          />
        </div>
      </div>

      {/* Secure payment notice */}
      <div className="text-center text-sm text-muted-foreground mt-6">
        <p>🔒 Veilige betaling</p>
      </div>
    </div>
  );
};

export default KioskPaymentStep;
