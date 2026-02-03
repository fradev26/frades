import { useState } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import AddLocationDialog from "./AddLocationDialog";

export interface FavoriteLocation {
  id: string;
  label: string;
  address: string;
  lat?: number;
  lng?: number;
}

interface FavoriteLocationsTabProps {
  locations: FavoriteLocation[];
  onAddLocation: (location: Omit<FavoriteLocation, "id">) => void;
  onRemoveLocation: (id: string) => void;
}

const FavoriteLocationsTab = ({
  locations,
  onAddLocation,
  onRemoveLocation,
}: FavoriteLocationsTabProps) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleAddLocation = (location: Omit<FavoriteLocation, "id">) => {
    onAddLocation(location);
    setIsDialogOpen(false);
  };

  if (locations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
          <MapPin className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium text-foreground mb-2">
          No favorite locations yet
        </h3>
        <p className="text-muted-foreground mb-6 max-w-sm">
          Add your frequently visited locations for quick access when booking rides
        </p>
        <Button variant="taxi" onClick={() => setIsDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Your First Location
        </Button>
        <AddLocationDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onSave={handleAddLocation}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="taxi" size="sm" onClick={() => setIsDialogOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Location
        </Button>
      </div>

      <div className="grid gap-3">
        {locations.map((location) => (
          <Card key={location.id}>
            <CardContent className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">{location.label}</p>
                  <p className="text-sm text-muted-foreground">{location.address}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemoveLocation(location.id)}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <AddLocationDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSave={handleAddLocation}
      />
    </div>
  );
};

export default FavoriteLocationsTab;
