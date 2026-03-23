import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, CheckCircle } from "lucide-react";
import StarRating from "./StarRating";
import { CustomerRide } from "@/components/rides/CustomerRideCard";

interface RatingDialogProps {
  ride: CustomerRide | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (rideId: string, rating: number, feedback?: string) => Promise<void>;
  isSubmitting?: boolean;
}

const RatingDialog = ({
  ride,
  open,
  onOpenChange,
  onSubmit,
  isSubmitting = false,
}: RatingDialogProps) => {
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedRating, setSubmittedRating] = useState(0);

  const handleSubmit = async () => {
    if (!ride || rating === 0) return;

    try {
      await onSubmit(ride.id, rating, feedback.trim() || undefined);
      setIsSuccess(true);
      setSubmittedRating(rating);
      // Auto close after success (longer for Google Review prompt)
      setTimeout(() => {
        handleClose();
      }, rating >= 4 ? 8000 : 2000);
    } catch (error) {
      // Error handled by parent
    }
  };

  const handleClose = () => {
    setRating(0);
    setFeedback("");
    setIsSuccess(false);
    setSubmittedRating(0);
    onOpenChange(false);
  };

  if (!ride) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        {isSuccess ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="text-xl font-semibold text-foreground mb-2">
              Bedankt voor uw beoordeling!
            </h3>
            <p className="text-muted-foreground mb-4">
              Uw feedback helpt ons onze service te verbeteren.
            </p>
            {submittedRating >= 4 && (
              <div className="border-t border-border pt-4 w-full animate-in fade-in slide-in-from-bottom-2 duration-500">
                <p className="text-sm text-muted-foreground mb-3">
                  Blij dat u tevreden bent! Deel uw ervaring ook op Google?
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.open("https://g.page/r/CSxfshTVSXXFECA/review", "_blank")}
                >
                  ⭐ Schrijf een Google Review
                </Button>
              </div>
            )}
          </div>
        ) : (
          <>
            <DialogHeader className="text-center">
              <DialogTitle className="text-xl">Hoe was uw rit?</DialogTitle>
              <DialogDescription className="text-sm">
                {ride.pickupLocation} → {ride.dropoffLocation}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-center gap-6 py-6">
              {/* Star Rating */}
              <StarRating
                value={rating}
                onChange={setRating}
                size="lg"
                showLabel
              />

              {/* Optional Feedback */}
              {rating > 0 && (
                <div className="w-full space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <label className="text-sm text-muted-foreground">
                    Wilt u nog iets delen? (optioneel)
                  </label>
                  <Textarea
                    placeholder="Vertel ons over uw ervaring..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={3}
                    maxLength={500}
                    className="resize-none"
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {feedback.length}/500
                  </p>
                </div>
              )}

              {/* Submit Button */}
              <Button
                onClick={handleSubmit}
                disabled={rating === 0 || isSubmitting}
                className="w-full"
                size="lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Versturen...
                  </>
                ) : (
                  "Verstuur Beoordeling"
                )}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RatingDialog;
