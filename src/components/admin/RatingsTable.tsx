import { useState } from "react";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { Star, Trash2, MapPin } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminRatings,
  useRatingStats,
  useDeleteRating,
  useRatingDrivers,
  type RatingFilters,
  type RatingWithDetails,
} from "@/hooks/useAdminRatings";

function StarRatingDisplay({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating
              ? "fill-yellow-400 text-yellow-400"
              : "text-muted-foreground/30"
          }`}
        />
      ))}
    </div>
  );
}

function RatingBadge({ rating }: { rating: number }) {
  let variant: "default" | "secondary" | "destructive" = "default";
  let className = "";

  if (rating === 5) {
    className = "bg-green-500/10 text-green-600 border-green-500/20";
  } else if (rating === 4) {
    className = "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
  } else {
    className = "bg-red-500/10 text-red-600 border-red-500/20";
  }

  return (
    <Badge variant="outline" className={className}>
      {rating} ★
    </Badge>
  );
}

function StatsGrid() {
  const { data: stats, isLoading } = useRatingStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-8 w-16 mb-2" />
              <Skeleton className="h-4 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-foreground">
              {stats?.average || 0}
            </span>
            <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
          </div>
          <p className="text-sm text-muted-foreground">Gemiddelde</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-foreground">
            {stats?.total || 0}
          </div>
          <p className="text-sm text-muted-foreground">Totaal</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-green-600">
            {stats?.fiveStars || 0}
          </div>
          <p className="text-sm text-muted-foreground">5 sterren</p>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-red-600">
            {stats?.belowFour || 0}
          </div>
          <p className="text-sm text-muted-foreground">&lt; 4 sterren</p>
        </CardContent>
      </Card>
    </div>
  );
}

function RatingCard({
  rating,
  onDelete,
}: {
  rating: RatingWithDetails;
  onDelete: (rating: RatingWithDetails) => void;
}) {
  const customerName = rating.customer?.full_name || rating.customer?.email || "Onbekende klant";
  const driverName = rating.driver?.profile?.full_name || "Niet toegewezen";
  const pickupLocation = rating.ride?.pickup_location || "Onbekend";
  const dropoffLocation = rating.ride?.dropoff_location || "Onbekend";

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2">
              <StarRatingDisplay rating={rating.rating} />
              <RatingBadge rating={rating.rating} />
              <span className="text-sm text-muted-foreground">
                {format(new Date(rating.created_at), "d MMM yyyy", { locale: nl })}
              </span>
            </div>

            <p className="font-medium text-foreground mb-1 truncate">
              {customerName}
            </p>

            {rating.feedback ? (
              <p className="text-sm text-muted-foreground italic mb-3 line-clamp-2">
                "{rating.feedback}"
              </p>
            ) : (
              <p className="text-sm text-muted-foreground/60 mb-3">
                Geen feedback gegeven
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>Chauffeur: {driverName}</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {pickupLocation.split(",")[0]} → {dropoffLocation.split(",")[0]}
              </span>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive shrink-0"
            onClick={() => onDelete(rating)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function RatingsTable() {
  const [filters, setFilters] = useState<RatingFilters>({
    rating: null,
    driverId: null,
    period: "all",
  });
  const [deleteTarget, setDeleteTarget] = useState<RatingWithDetails | null>(null);

  const { data: ratings, isLoading } = useAdminRatings(filters);
  const { data: drivers } = useRatingDrivers();
  const deleteMutation = useDeleteRating();

  const handleDelete = () => {
    if (deleteTarget) {
      deleteMutation.mutate(deleteTarget.id);
      setDeleteTarget(null);
    }
  };

  return (
    <div>
      <StatsGrid />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <Select
          value={filters.rating?.toString() || "all"}
          onValueChange={(value) =>
            setFilters((f) => ({
              ...f,
              rating: value === "all" ? null : parseInt(value),
            }))
          }
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Alle ratings" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle ratings</SelectItem>
            <SelectItem value="5">5 sterren</SelectItem>
            <SelectItem value="4">4 sterren</SelectItem>
            <SelectItem value="3">3 sterren</SelectItem>
            <SelectItem value="2">2 sterren</SelectItem>
            <SelectItem value="1">1 ster</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={filters.driverId || "all"}
          onValueChange={(value) =>
            setFilters((f) => ({
              ...f,
              driverId: value === "all" ? null : value,
            }))
          }
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Alle chauffeurs" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle chauffeurs</SelectItem>
            {drivers?.map((driver) => (
              <SelectItem key={driver.id} value={driver.id}>
                {driver.profile?.full_name || "Onbekend"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.period || "all"}
          onValueChange={(value) =>
            setFilters((f) => ({
              ...f,
              period: value as RatingFilters["period"],
            }))
          }
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Periode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle tijd</SelectItem>
            <SelectItem value="week">Deze week</SelectItem>
            <SelectItem value="month">Deze maand</SelectItem>
            <SelectItem value="year">Dit jaar</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Ratings List */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-6 w-32 mb-2" />
                <Skeleton className="h-4 w-48 mb-2" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : ratings && ratings.length > 0 ? (
        <div className="space-y-4">
          {ratings.map((rating) => (
            <RatingCard
              key={rating.id}
              rating={rating}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Geen beoordelingen gevonden
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Beoordeling verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="block mb-2">
                Weet je zeker dat je deze beoordeling wilt verwijderen?
              </span>
              {deleteTarget && (
                <span className="block p-3 bg-muted rounded-md">
                  <span className="flex items-center gap-2 mb-1">
                    <StarRatingDisplay rating={deleteTarget.rating} />
                    <span className="text-foreground">
                      van {deleteTarget.customer?.full_name || deleteTarget.customer?.email}
                    </span>
                  </span>
                  {deleteTarget.feedback && (
                    <span className="italic text-sm">"{deleteTarget.feedback}"</span>
                  )}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Verwijderen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
