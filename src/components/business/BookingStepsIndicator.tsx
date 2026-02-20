import { Check, Loader2, Circle } from "lucide-react";

export interface BookingStep {
  number: number;
  label: string;
  status: "done" | "active" | "pending";
}

interface BookingStepsIndicatorProps {
  steps: BookingStep[];
}

export function BookingStepsIndicator({ steps }: BookingStepsIndicatorProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 my-2 space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">
        Boekingsstappen
      </p>
      {steps.map((step) => (
        <div key={step.number} className="flex items-center gap-3">
          {step.status === "done" ? (
            <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center shrink-0">
              <Check className="h-3 w-3 text-primary-foreground" />
            </div>
          ) : step.status === "active" ? (
            <Loader2 className="h-5 w-5 text-primary animate-spin shrink-0" />
          ) : (
            <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
          )}
          <span
            className={`text-sm ${
              step.status === "done"
                ? "text-foreground"
                : step.status === "active"
                ? "text-foreground font-medium"
                : "text-muted-foreground"
            }`}
          >
            {step.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * Parse [STEP:number:status:label] markers from text.
 * Returns { cleanText, steps } where cleanText has markers removed.
 */
export function parseStepMarkers(text: string): {
  cleanText: string;
  steps: BookingStep[];
} {
  const regex = /\[STEP:(\d+):(done|active|pending):([^\]]+)\]/g;
  const steps: BookingStep[] = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    steps.push({
      number: parseInt(match[1], 10),
      label: match[3],
      status: match[2] as "done" | "active" | "pending",
    });
  }

  const cleanText = text.replace(regex, "").trim();
  return { cleanText, steps };
}
