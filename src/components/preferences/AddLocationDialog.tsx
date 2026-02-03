import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";
import type { FavoriteLocation } from "./FavoriteLocationsTab";

interface AddLocationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (location: Omit<FavoriteLocation, "id">) => void;
}

const SUGGESTED_LABELS = ["Home", "Work", "Gym", "School", "Partner"];

const AddLocationDialog = ({
  open,
  onOpenChange,
  onSave,
}: AddLocationDialogProps) => {
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat?: number; lng?: number }>({});

  const handleAddressSelect = (
    selectedAddress: string,
    lat?: number,
    lng?: number
  ) => {
    setAddress(selectedAddress);
    setCoordinates({ lat, lng });
  };

  const handleSave = () => {
    if (label && address) {
      onSave({
        label,
        address,
        lat: coordinates.lat,
        lng: coordinates.lng,
      });
      // Reset form
      setLabel("");
      setAddress("");
      setCoordinates({});
    }
  };

  const handleLabelSuggestion = (suggestedLabel: string) => {
    setLabel(suggestedLabel);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Location</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="label">Label</Label>
            <Input
              id="label"
              placeholder="e.g., Home, Work"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {SUGGESTED_LABELS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => handleLabelSuggestion(suggestion)}
                  className="px-3 py-1 text-xs rounded-full bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <AddressAutocomplete
              value={address}
              onChange={setAddress}
              onSelect={handleAddressSelect}
              placeholder="Search for an address"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="taxi"
            onClick={handleSave}
            disabled={!label || !address}
          >
            Save Location
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddLocationDialog;
