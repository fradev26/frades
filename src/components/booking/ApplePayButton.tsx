import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState, useEffect } from "react";
import { Elements, PaymentRequestButtonElement, useStripe } from "@stripe/react-stripe-js";
import { stripePromise } from "@/lib/stripe";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ApplePayButtonProps {
  amount: number;
  getCheckoutData: () => Record<string, unknown> | null;
  onSuccess: () => void;
}

const ApplePayButtonInner = ({ amount, getCheckoutData, onSuccess }: ApplePayButtonProps) => {
  const stripe = useStripe();
  const [paymentRequest, setPaymentRequest] = useState<any>(null);
  useUpdateBlocker("apple-pay", true);

  useEffect(() => {
    if (!stripe || !amount || amount <= 0) return;

    const pr = stripe.paymentRequest({
      country: "BE",
      currency: "eur",
      total: {
        label: "FRADES Chauffeursdienst",
        amount: Math.round(amount * 100),
      },
      requestPayerName: true,
      requestPayerEmail: true,
    });

    pr.canMakePayment().then((result) => {
      if (result) {
        setPaymentRequest(pr);
      }
    });

    pr.on("paymentmethod", async (ev: any) => {
      try {
        const checkoutData = getCheckoutData();
        if (!checkoutData) {
          ev.complete("fail");
          return;
        }

        // Create ride + PaymentIntent on server with the Apple Pay payment method
        const { data, error } = await supabase.functions.invoke(
          "create-ride-payment-intent",
          {
            body: {
              ...checkoutData,
              paymentMethodId: ev.paymentMethod.id,
            },
          }
        );

        if (error || !data?.client_secret) {
          ev.complete("fail");
          toast.error("Kon betaling niet starten");
          return;
        }

        // Confirm the payment with the Apple Pay payment method
        const { error: confirmError, paymentIntent } =
          await stripe!.confirmCardPayment(
            data.client_secret,
            { payment_method: ev.paymentMethod.id },
            { handleActions: false }
          );

        if (confirmError) {
          ev.complete("fail");
          toast.error(confirmError.message || "Betaling mislukt");
          return;
        }

        ev.complete("success");

        // Handle additional authentication if needed
        if (paymentIntent?.status === "requires_action") {
          const { error: actionError } = await stripe!.confirmCardPayment(
            data.client_secret
          );
          if (actionError) {
            toast.error(actionError.message || "Betaling verificatie mislukt");
            return;
          }
        }

        toast.success("Betaling succesvol!");
        onSuccess();
      } catch (err) {
        console.error("Apple Pay error:", err);
        ev.complete("fail");
        toast.error("Er is een fout opgetreden bij de betaling");
      }
    });

    return () => {
      // Cleanup: remove listeners by creating a new request next time
    };
  }, [stripe, amount]);

  // Update amount when it changes
  useEffect(() => {
    if (paymentRequest && amount > 0) {
      paymentRequest.update({
        total: {
          label: "FRADES Chauffeursdienst",
          amount: Math.round(amount * 100),
        },
      });
    }
  }, [paymentRequest, amount]);

  if (!paymentRequest) return null;

  return (
    <div className="space-y-4">
      <PaymentRequestButtonElement
        options={{
          paymentRequest,
          style: {
            paymentRequestButton: {
              type: "default",
              theme: "dark",
              height: "48px",
            },
          },
        }}
      />
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            of betaal met
          </span>
        </div>
      </div>
    </div>
  );
};

const ApplePayButton = (props: ApplePayButtonProps) => (
  <Elements stripe={stripePromise}>
    <ApplePayButtonInner {...props} />
  </Elements>
);

export default ApplePayButton;
