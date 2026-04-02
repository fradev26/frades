import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Phone, User, MessageSquare, Users } from "lucide-react";
import { format, addMinutes } from "date-fns";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import AddressAutocomplete from "@/components/booking/AddressAutocomplete";
import { supabase } from "@/integrations/supabase/client";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";

interface QuickBookRideSheetProps {
  driver: CurrentDriverData;
}

export const QuickBookRideSheet = ({ driver }: QuickBookRideSheetProps) => {
  const { t } = useTranslation("driver");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [pickupLat, setPickupLat] = useState<number | null>(null);
  const [pickupLng, setPickupLng] = useState<number | null>(null);
  const [dropoffAddress, setDropoffAddress] = useState("");
  const [dropoffLat, setDropoffLat] = useState<number | null>(null);
  const [dropoffLng, setDropoffLng] = useState<number | null>(null);
  const [pickupDate, setPickupDate] = useState<Date>(addMinutes(new Date(), 30));
  const [pickupTime, setPickupTime] = useState(format(addMinutes(new Date(), 30), "HH:mm"));
  const [passengers, setPassengers] = useState(1);
  const [notes, setNotes] = useState("");

  const resetForm = () => {
    setCustomerName("");
    setCustomerPhone("");
    setPickupAddress("");
    setPickupLat(null);
    setPickupLng(null);
    setDropoffAddress("");
    setDropoffLat(null);
    setDropoffLng(null);
    setPickupDate(addMinutes(new Date(), 30));
    setPickupTime(format(addMinutes(new Date(), 30), "HH:mm"));
    setPassengers(1);
    setNotes("");
  };

  const handleSubmit = async () => {
    if (!pickupAddress) {
      toast.error(t("quickBook.errorPickup"));
      return;
    }
    if (!dropoffAddress) {
      toast.error(t("quickBook.errorDropoff"));
      return;
    }

    setSubmitting(true);
    try {
      // Build pickup datetime
      const [hours, minutes] = pickupTime.split(":").map(Number);
      const pickupDateTime = new Date(pickupDate);
      pickupDateTime.setHours(hours, minutes, 0, 0);

      // Generate placeholder email for walk-in customers
      const customerEmail = `walk-in-${Date.now()}@frades.be`;

      const { data, error } = await supabase.functions.invoke("create-direct-ride", {
        body: {
          pickupAddress,
          destinationAddress: dropoffAddress,
          pickupTime: pickupDateTime.toISOString(),
          pickupLat,
          pickupLng,
          dropoffLat,
          dropoffLng,
          bookingMode: "destination",
          hourlyDuration: null,
          vehicleId: driver.vehicle_id,
          price: 0,
          estimatedDistanceKm: null,
          estimatedDurationMinutes: null,
          stops: null,
          customerEmail,
          customerPhone: customerPhone || "",
          customerName: customerName || "",
          walletAmountToUse: 0,
          paymentMethod: "cash",
          notes: notes
            ? `[${passengers}p] ${notes}`
            : `[${passengers}p]`,
        },
      });

      if (error) throw error;

      toast.success(t("quickBook.success"));
      queryClient.invalidateQueries({ queryKey: ["driver-rides"] });
      resetForm();
      setOpen(false);
    } catch (err) {
      console.error("Quick book error:", err);
      toast.error(t("quickBook.error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          size="lg"
          className="fixed bottom-24 right-4 z-40 rounded-full w-14 h-14 shadow-lg pb-safe md:bottom-6"
        >
          <Plus className="w-6 h-6" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="max-h-[92vh]">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <Phone className="w-5 h-5" />
            {t("quickBook.title")}
          </DrawerTitle>
        </DrawerHeader>

        <div className="px-4 pb-2 space-y-4 overflow-y-auto">
          {/* Customer info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs flex items-center gap-1">
                <User className="w-3 h-3" />
                {t("quickBook.customerName")}
              </Label>
              <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={t("quickBook.customerNamePlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs flex items-center gap-1">
                <Phone className="w-3 h-3" />
                {t("quickBook.phone")}
              </Label>
              <Input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+32..."
              />
            </div>
          </div>

          {/* Addresses */}
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("quickBook.pickup")}</Label>
              <AddressAutocomplete
                value={pickupAddress}
                onChange={setPickupAddress}
                onSelect={(addr, lat, lng) => {
                  setPickupAddress(addr);
                  setPickupLat(lat ?? null);
                  setPickupLng(lng ?? null);
                }}
                variant="pickup"
                placeholder={t("quickBook.pickupPlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("quickBook.dropoff")}</Label>
              <AddressAutocomplete
                value={dropoffAddress}
                onChange={setDropoffAddress}
                onSelect={(addr, lat, lng) => {
                  setDropoffAddress(addr);
                  setDropoffLat(lat ?? null);
                  setDropoffLng(lng ?? null);
                }}
                variant="destination"
                placeholder={t("quickBook.dropoffPlaceholder")}
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("quickBook.date")}</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    {format(pickupDate, "dd/MM/yyyy")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={pickupDate}
                    onSelect={(d) => d && setPickupDate(d)}
                    className={cn("p-3 pointer-events-auto")}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("quickBook.time")}</Label>
              <Input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>
          </div>

          {/* Passengers */}
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <Users className="w-3 h-3" />
              {t("quickBook.passengers")}
            </Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((n) => (
                <Button
                  key={n}
                  type="button"
                  variant={passengers === n ? "default" : "outline"}
                  size="sm"
                  className="flex-1"
                  onClick={() => setPassengers(n)}
                >
                  {n === 4 ? "4+" : n}
                </Button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              {t("quickBook.notes")}
            </Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t("quickBook.notesPlaceholder")}
              rows={2}
            />
          </div>
        </div>

        <DrawerFooter>
          <Button onClick={handleSubmit} disabled={submitting} className="w-full">
            {submitting ? t("quickBook.submitting") : t("quickBook.submit")}
          </Button>
          <DrawerClose asChild>
            <Button variant="outline">{t("quickBook.cancel")}</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
