import { Mail, Phone, Check } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useBooking } from "../BookingContext";
import { cn } from "@/lib/utils";

const paymentMethods = [
  {
    id: "visa" as const,
    name: "Visa",
    description: "Credit and debit cards",
    icon: "💳",
  },
  {
    id: "mastercard" as const,
    name: "Mastercard",
    description: "Credit and debit cards",
    icon: "💳",
  },
  {
    id: "amex" as const,
    name: "American Express",
    description: "American Express cards",
    icon: "💳",
  },
];

const PaymentStep = () => {
  const {
    customerEmail,
    setCustomerEmail,
    customerPhone,
    setCustomerPhone,
    paymentMethod,
    setPaymentMethod,
    calculatedPrice,
  } = useBooking();

  return (
    <div className="space-y-6">
      <div className="text-center mb-4">
        <h2 className="text-xl font-semibold text-foreground">Payment Details</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Enter your contact info and payment method
        </p>
      </div>

      {/* Price Summary */}
      {calculatedPrice && (
        <div className="bg-secondary rounded-lg p-4 text-center">
          <p className="text-sm text-muted-foreground">Total Amount</p>
          <p className="text-3xl font-bold text-foreground mt-1">€{calculatedPrice}</p>
        </div>
      )}

      {/* Contact Information */}
      <div className="space-y-4">
        <h3 className="font-medium text-foreground">Contact Information</h3>
        
        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Mail className="w-4 h-4" />
            Email
          </Label>
          <Input
            type="email"
            placeholder="your@email.com"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2 text-sm font-medium">
            <Phone className="w-4 h-4" />
            Phone Number
          </Label>
          <Input
            type="tel"
            placeholder="+32 xxx xx xx xx"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
          />
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="space-y-4">
        <h3 className="font-medium text-foreground">Payment Method</h3>
        
        <div className="grid gap-3">
          {paymentMethods.map((method) => {
            const isSelected = paymentMethod === method.id;
            
            return (
              <div
                key={method.id}
                className={cn(
                  "p-4 border rounded-lg cursor-pointer transition-all duration-200",
                  isSelected
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : "border-border hover:border-muted-foreground/50"
                )}
                onClick={() => setPaymentMethod(method.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{method.icon}</span>
                    <div>
                      <p className="font-medium text-foreground">{method.name}</p>
                      <p className="text-sm text-muted-foreground">{method.description}</p>
                    </div>
                  </div>
                  
                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                      <Check className="w-4 h-4 text-primary-foreground" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stripe Elements will be added here */}
      <div className="text-center text-sm text-muted-foreground mt-6">
        <p>Secure payment powered by Stripe</p>
      </div>
    </div>
  );
};

export default PaymentStep;
