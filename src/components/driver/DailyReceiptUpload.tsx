import { useState, useRef, useCallback } from "react";
import { Upload, Image, Euro, Loader2, Check } from "lucide-react";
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

  const [amount, setAmount] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Set initial values when existing receipt loads
  useState(() => {
    if (existingReceipt) {
      setAmount(existingReceipt.amount.toString());
      if (existingReceipt.screenshot_url) {
        setPreviewUrl(existingReceipt.screenshot_url);
      }
    }
  });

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
    if (isNaN(amountValue) || amountValue <= 0) {
      return;
    }

    await upsertMutation.mutateAsync({
      driverId,
      date: today,
      amount: amountValue,
      screenshotFile: selectedFile || undefined,
      existingId: existingReceipt?.id,
    });

    if (!existingReceipt) {
      setAmount("");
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
          Dagontvangsten
          {existingReceipt && (
            <span className="ml-auto text-xs text-primary flex items-center gap-1">
              <Check className="h-3 w-3" />
              Ingediend
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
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

        <div className="space-y-2">
          <Label>Screenshot</Label>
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
