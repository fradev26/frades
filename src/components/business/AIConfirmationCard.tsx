import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, X, Car, Plane, Clock, MapPin } from "lucide-react";

interface AIConfirmationCardProps {
  data: {
    type?: string;
    van?: string;
    naar?: string;
    datum?: string;
    prijs?: string;
    passagiers?: number;
    vlucht?: string;
  };
  onConfirm: () => void;
  onCancel: () => void;
}

const typeIcons: Record<string, React.ReactNode> = {
  standard: <Car className="h-4 w-4" />,
  airport: <Plane className="h-4 w-4" />,
  hourly: <Clock className="h-4 w-4" />,
  complex: <MapPin className="h-4 w-4" />,
};

const typeLabels: Record<string, string> = {
  standard: "Stadsrit",
  airport: "Luchthavenrit",
  hourly: "Per Uur",
  complex: "Complexe rit",
};

export function AIConfirmationCard({ data, onConfirm, onCancel }: AIConfirmationCardProps) {
  return (
    <Card className="border-primary/30 bg-primary/5 my-2">
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          {typeIcons[data.type || "standard"]}
          {typeLabels[data.type || "standard"] || "Rit"} bevestigen
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-2 text-sm space-y-1">
        {data.van && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Van</span>
            <span className="font-medium text-right max-w-[60%] truncate">{data.van}</span>
          </div>
        )}
        {data.naar && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Naar</span>
            <span className="font-medium text-right max-w-[60%] truncate">{data.naar}</span>
          </div>
        )}
        {data.datum && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Datum</span>
            <span className="font-medium">{data.datum}</span>
          </div>
        )}
        {data.prijs && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Prijs</span>
            <span className="font-semibold">{data.prijs} <span className="text-xs font-normal text-muted-foreground">incl. BTW</span></span>
          </div>
        )}
        {data.passagiers && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Passagiers</span>
            <span className="font-medium">{data.passagiers}</span>
          </div>
        )}
        {data.vlucht && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Vlucht</span>
            <span className="font-medium">{data.vlucht}</span>
          </div>
        )}
      </CardContent>
      <CardFooter className="px-4 pb-3 pt-1 gap-2">
        <Button size="sm" onClick={onConfirm} className="flex-1 gap-1">
          <Check className="h-3.5 w-3.5" /> Bevestigen
        </Button>
        <Button size="sm" variant="outline" onClick={onCancel} className="flex-1 gap-1">
          <X className="h-3.5 w-3.5" /> Annuleren
        </Button>
      </CardFooter>
    </Card>
  );
}
