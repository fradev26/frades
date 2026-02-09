import { useState, useRef, useCallback, useMemo } from "react";
import { Upload, Euro, Loader2, Check, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDriverDailyReceipt, useUpsertDailyReceipt } from "@/hooks/useDriverDailyReceipt";

interface DailyReceiptUploadProps {
  driverId: string;
}

export function DailyReceiptUpload({ driverId }: DailyReceiptUploadProps) {
  const today = new Date();
  const { data: existingReceipt, isLoading } = useDriverDailyReceipt(driverId, today);
  const upsertMutation = useUpsertDailyReceipt();

  const [hoursWorked, setHoursWorked] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Set initial values when existing receipt loads
  useState(() => {
    if (existingReceipt) {
      setAmount(existingReceipt.amount.toString());
      setHoursWorked(existingReceipt.hours_worked?.toString() ?? "");
      if (existingReceipt.screenshot_url) {
        setPreviewUrl(existingReceipt.screenshot_url);
      }
    }
  });

  const parsedHours = parseFloat((hoursWorked || existingReceipt?.hours_worked?.toString() || "").replace(",", "."));
  const parsedAmount = parseFloat((amount || existingReceipt?.amount?.toString() || "").replace(",", "."));

  const hourlyRate = useMemo(() => {
    if (!isNaN(parsedHours) && parsedHours > 0 && !isNaN(parsedAmount) && parsedAmount > 0) {
      return parsedAmount / parsedHours;
    }
    return null;
  }, [parsedHours, parsedAmount]);

  const handleFileSelect = useCallback((file: File) => {
    if (file.type.startsWith("image/")) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleSubmit = async () => {
    const amountValue = parseFloat(amount.replace(",", "."));
    if (isNaN(amountValue) || amountValue <= 0) return;

    const hoursValue = parseFloat(hoursWorked.replace(",", "."));

    await upsertMutation.mutateAsync({
      driverId,
      date: today,
      amount: amountValue,
      hoursWorked: !isNaN(hoursValue) && hoursValue > 0 ? hoursValue : undefined,
      screenshotFile: selectedFile || undefined,
      existingId: existingReceipt?.id,
    });

    if (!existingReceipt) {
      setAmount("");
      setHoursWorked("");
      setSelectedFile(null);
      setPreviewUrl(null);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Euro className="h-4 w-4" />
          Dagontvangsten UBER
          {existingReceipt && (
            <span className="ml-auto text-xs text-primary flex items-center gap-1">
              <Check className="h-3 w-3" />
              Ingediend
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Hours worked */}
        <div className="space-y-2">
          <Label htmlFor="hoursWorked">Gewerkte uren</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="hoursWorked"
              type="text"
              inputMode="decimal"
              placeholder="0,0"
              value={hoursWorked || (existingReceipt?.hours_worked?.toString() ?? "")}
              onChange={(e) => setHoursWorked(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Amount */}
        <div className="space-y-2">
          <Label htmlFor="amount">Omzet van vandaag</Label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              €
            </span>
            <Input
              id="amount"
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={amount || (existingReceipt?.amount?.toString() ?? "")}
              onChange={(e) => setAmount(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        {/* Hourly rate (calculated) */}
        {hourlyRate !== null && (
          <div className="rounded-lg bg-muted/50 px-4 py-3 text-sm font-medium text-foreground flex items-center justify-between">
            <span>Omzet per uur</span>
            <span className="text-primary">€ {hourlyRate.toFixed(2)}/uur</span>
          </div>
        )}

        {/* Screenshot upload */}
        <div className="space-y-2">
          <Label>Screenshot (optioneel)</Label>
          <div
            className={`
              border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors
              ${isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
              ${previewUrl ? "p-2" : ""}
            `}
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            {previewUrl ? (
              <div className="relative">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="max-h-40 mx-auto rounded"
                />
                <p className="text-xs text-muted-foreground mt-2">
                  Klik om te wijzigen
                </p>
              </div>
            ) : (
              <div className="py-4">
                <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  Sleep een screenshot hier
                </p>
                <p className="text-xs text-muted-foreground">
                  of klik om te uploaden
                </p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
            />
          </div>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={upsertMutation.isPending || !amount}
          className="w-full"
        >
          {upsertMutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Opslaan...
            </>
          ) : existingReceipt ? (
            "Bijwerken"
          ) : (
            "Opslaan"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
