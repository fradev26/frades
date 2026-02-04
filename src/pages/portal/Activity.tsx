import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Car, Loader2 } from "lucide-react";
import CustomerRideCard, { CustomerRide } from "@/components/rides/CustomerRideCard";
import EditRideDialog from "@/components/rides/EditRideDialog";
import CancelRideDialog from "@/components/rides/CancelRideDialog";
import RatingDialog from "@/components/ratings/RatingDialog";
import { useCustomerRides, useUpdateCustomerRide, useCancelCustomerRide } from "@/hooks/useCustomerRides";
import { useRidesRatingsMap, useSubmitRating } from "@/hooks/useRideRating";

const Activity = () => {
  const navigate = useNavigate();
  const [editingRide, setEditingRide] = useState<CustomerRide | null>(null);
  const [cancellingRide, setCancellingRide] = useState<CustomerRide | null>(null);
  const [ratingRide, setRatingRide] = useState<CustomerRide | null>(null);

  const { data: rides = [], isLoading, error } = useCustomerRides();
  const updateRide = useUpdateCustomerRide();
  const cancelRide = useCancelCustomerRide();
  const submitRating = useSubmitRating();

  // Filter rides into planned and past
  const now = new Date();
  const plannedRides = useMemo(() => rides.filter(
    (ride) =>
      ride.status !== "completed" &&
      ride.status !== "cancelled" &&
      new Date(ride.pickupTime) > now
  ), [rides]);
  
  const pastRides = useMemo(() => rides.filter(
    (ride) =>
      ride.status === "completed" ||
      ride.status === "cancelled" ||
      new Date(ride.pickupTime) <= now
  ), [rides]);

  // Get ratings for past rides
  const pastRideIds = useMemo(() => pastRides.map((r) => r.id), [pastRides]);
  const { data: ratingsMap = {} } = useRidesRatingsMap(pastRideIds);

  const handleEditRide = (ride: CustomerRide) => {
    setEditingRide(ride);
  };

  const handleSaveEdit = (updatedRide: CustomerRide) => {
    updateRide.mutate(updatedRide);
    setEditingRide(null);
  };

  const handleCancelRide = (rideId: string) => {
    const ride = rides.find((r) => r.id === rideId);
    if (ride) {
      setCancellingRide(ride);
    }
  };

  const handleConfirmCancel = (rideId: string) => {
    cancelRide.mutate(rideId);
    setCancellingRide(null);
  };

  const handleRebookRide = (ride: CustomerRide) => {
    navigate("/?pickup=" + encodeURIComponent(ride.pickupLocation) + "&dropoff=" + encodeURIComponent(ride.dropoffLocation));
  };

  const handleRateRide = (ride: CustomerRide) => {
    setRatingRide(ride);
  };

  const handleSubmitRating = async (rideId: string, rating: number, feedback?: string) => {
    const ride = rides.find((r) => r.id === rideId);
    await submitRating.mutateAsync({
      rideId,
      rating,
      feedback,
      driverId: ride?.driverId,
    });
  };

  const EmptyState = ({
    icon: Icon,
    title,
    description,
    showButton = false,
  }: {
    icon: React.ElementType;
    title: string;
    description: string;
    showButton?: boolean;
  }) => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground mb-6">{description}</p>
      {showButton && (
        <Button onClick={() => navigate("/")}>
          Boek een rit
        </Button>
      )}
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 pt-24 pb-12 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="flex-1 pt-24 pb-12">
          <div className="container mx-auto px-4 max-w-2xl">
            <EmptyState
              icon={Car}
              title="Kon ritten niet laden"
              description="Er is een fout opgetreden bij het laden van je ritten. Probeer het later opnieuw."
            />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-12">
        <div className="container mx-auto px-4 max-w-2xl">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Mijn Ritten
            </h1>
            <p className="text-muted-foreground">
              Overzicht van je geplande en afgeronde ritten
            </p>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="planned" className="w-full">
            <TabsList className="w-full grid grid-cols-2 h-12 mb-6">
              <TabsTrigger value="planned" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Gepland
                {plannedRides.length > 0 && (
                  <span className="ml-1 text-xs bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                    {plannedRides.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="past" className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Afgerond
                {pastRides.length > 0 && (
                  <span className="ml-1 text-xs bg-muted-foreground/20 text-muted-foreground px-1.5 py-0.5 rounded-full">
                    {pastRides.length}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {/* Planned Rides Tab */}
            <TabsContent value="planned" className="space-y-4">
              {plannedRides.length === 0 ? (
                <EmptyState
                  icon={Car}
                  title="Geen geplande ritten"
                  description="Boek je eerste rit om te beginnen"
                  showButton
                />
              ) : (
                plannedRides.map((ride) => (
                  <CustomerRideCard
                    key={ride.id}
                    ride={ride}
                    variant="planned"
                    onEdit={handleEditRide}
                    onCancel={handleCancelRide}
                  />
                ))
              )}
            </TabsContent>

            {/* Past Rides Tab */}
            <TabsContent value="past" className="space-y-4">
              {pastRides.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="Geen afgeronde ritten"
                  description="Je voltooide ritten verschijnen hier"
                />
              ) : (
                pastRides.map((ride) => (
                  <CustomerRideCard
                    key={ride.id}
                    ride={ride}
                    variant="past"
                    onRebook={handleRebookRide}
                    onRate={handleRateRide}
                    rating={ratingsMap[ride.id]}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />

      {/* Edit Dialog */}
      <EditRideDialog
        ride={editingRide}
        open={!!editingRide}
        onOpenChange={(open) => !open && setEditingRide(null)}
        onSave={handleSaveEdit}
      />

      {/* Cancel Dialog */}
      <CancelRideDialog
        ride={cancellingRide}
        open={!!cancellingRide}
        onOpenChange={(open) => !open && setCancellingRide(null)}
        onConfirm={handleConfirmCancel}
      />

      {/* Rating Dialog */}
      <RatingDialog
        ride={ratingRide}
        open={!!ratingRide}
        onOpenChange={(open) => !open && setRatingRide(null)}
        onSubmit={handleSubmitRating}
        isSubmitting={submitRating.isPending}
      />
    </div>
  );
};

export default Activity;
