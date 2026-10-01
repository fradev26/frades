import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState, useCallback, useImperativeHandle, forwardRef } from "react";
import { useStripe, useElements } from "@stripe/react-stripe-js";
import PaymentStep from "./steps/PaymentStep";
import { toast } from "sonner";

export interface StripeConfirmHandle {
  confirmPayment: () => Promise<boolean>;
  isConfirming: boolean;
}

export const StripePaymentContent = forwardRef<StripeConfirmHandle, { clientSecret: string }>(
  ({ clientSecret }, ref) => {
    const stripe = useStripe();
    const elements = useElements();
    const [isConfirming, setIsConfirming] = useState(false);
    useUpdateBlocker("stripe-payment", true);

    const confirmPayment = useCallback(async () => {
      if (!stripe || !elements) return false;
      setIsConfirming(true);

      const pathname = window.location.pathname;
      const isKiosk = pathname.startsWith("/selfservice") || pathname.startsWith("/restaurant");
      const returnUrl = isKiosk
        ? `${window.location.origin}${pathname}?payment=success`
        : `${window.location.origin}/portal/activity?payment=success`;

      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl,
        },
      });

      setIsConfirming(false);

      if (error) {
        if (error.type !== "validation_error") {
          toast.error(error.message || "Betaling mislukt");
        }
        return false;
      }
      return true;
    }, [stripe, elements]);

    useImperativeHandle(ref, () => ({
      confirmPayment,
      isConfirming,
    }), [confirmPayment, isConfirming]);

    return <PaymentStep clientSecret={clientSecret} />;
  }
);

StripePaymentContent.displayName = "StripePaymentContent";
