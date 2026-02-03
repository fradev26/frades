import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Car } from "lucide-react";
import { toast } from "sonner";
import CustomerRideCard, { CustomerRide } from "@/components/rides/CustomerRideCard";
import EditRideDialog from "@/components/rides/EditRideDialog";
import CancelRideDialog from "@/components/rides/CancelRideDialog";

// Mock data for demonstration
const MOCK_RIDES: CustomerRide[] = [
  // Planned rides (future dates)
  {
    id: "1",
    pickupLocation: "Amsterdam Centraal Station",
    dropoffLocation: "Schiphol Airport",
    pickupTime: "2026-02-15T14:30:00.000Z",
    price: 45.0,
    status: "pending",
  },
  {
    id: "2",
    pickupLocation: "Rotterdam Blaak",
    dropoffLocation: "Utrecht Centraal",
    pickupTime: "2026-02-20T09:00:00.000Z",
    price: 65.0,
    status: "accepted",
  },
  // Past rides (completed)
  {
    id: "3",
    pickupLocation: "Den Haag Centraal",
    dropoffLocation: "Amsterdam Zuid",
    pickupTime: "2026-01-05T16:00:00.000Z",
    price: 55.0,
    status: "completed",
  },
  {
    id: "4",
    pickupLocation: "Eindhoven Airport",
    dropoffLocation: "Maastricht Centraal",
    pickupTime: "2025-12-28T11:30:00.000Z",
    price: 95.0,
    status: "completed",
  },
];

const Activity = () => {
  const navigate = useNavigate();
  const [rides, setRides] = useState<CustomerRide[]>(MOCK_RIDES);
  const [editingRide, setEditingRide] = useState<CustomerRide | null>(null);
  const [cancellingRide, setCancellingRide] = useState<CustomerRide | null>(null);

  // Filter rides into planned and past
  const now = new Date();
  const plannedRides = rides.filter(
    (ride) =>
      ride.status !== "completed" &&
      ride.status !== "cancelled" &&
      new Date(ride.pickupTime) > now
  );
  
  const pastRides = rides.filter(
    (ride) =>
      ride.status === "completed" ||
      new Date(ride.pickupTime) <= now
  );

  const handleEditRide = (ride: CustomerRide) => {
    setEditingRide(ride);
  };

  const handleSaveEdit = (updatedRide: CustomerRide) => {
    setRides((prev) =>
      prev.map((r) => (r.id === updatedRide.id ? updatedRide : r))
    );
    toast.success("Ride updated successfully");
  };

  const handleCancelRide = (rideId: string) => {
    const ride = rides.find((r) => r.id === rideId);
    if (ride) {
      setCancellingRide(ride);
    }
  };

  const handleConfirmCancel = (rideId: string) => {
    setRides((prev) =>
      prev.map((r) =>
        r.id === rideId ? { ...r, status: "cancelled" as const } : r
      )
    );
    toast.success("Ride cancelled successfully");
  };

  const handleRebookRide = (ride: CustomerRide) => {
    // Navigate to booking with pre-filled data
    // In a real app, you would use query params or context
    toast.success("Redirecting to booking with pre-filled details...");
    navigate("/?pickup=" + encodeURIComponent(ride.pickupLocation) + "&dropoff=" + encodeURIComponent(ride.dropoffLocation));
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
        <Button variant="taxi" onClick={() => navigate("/")}>
          Book a Ride
        </Button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-12">
        <div className="container mx-auto px-4 max-w-2xl">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Ride Activity
            </h1>
            <p className="text-muted-foreground">
              Overview of your planned and past trips
            </p>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="planned" className="w-full">
            <TabsList className="w-full grid grid-cols-2 h-12 mb-6">
              <TabsTrigger value="planned" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Planned Rides
                {plannedRides.length > 0 && (
                  <span className="ml-1 text-xs bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">
                    {plannedRides.length}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="past" className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Past Rides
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
                  title="No upcoming rides"
                  description="Book your first ride to get started"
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
                  title="No past rides"
                  description="Your completed rides will appear here"
                />
              ) : (
                pastRides.map((ride) => (
                  <CustomerRideCard
                    key={ride.id}
                    ride={ride}
                    variant="past"
                    onRebook={handleRebookRide}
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
    </div>
  );
};

export default Activity;
