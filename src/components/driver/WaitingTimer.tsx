import { useState, useEffect, useCallback } from "react";
import { Play, Pause, Clock, AlertTriangle, Check, Ban } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { usePricingConfig } from "@/hooks/usePricing";
import { useWaitingNotification } from "@/hooks/useWaitingNotification";
import { toast } from "sonner";

interface WaitingTimerProps {
  rideId: string;
  initialWaitingMinutes?: number;
  waitingStartedAt?: string | null;
  onWaitingUpdate?: (minutes: number, cost: number) => void;
  disabled?: boolean;
  overrideFreeMinutes?: number;
}

export function WaitingTimer({
  rideId,
  initialWaitingMinutes = 0,
  waitingStartedAt,
  onWaitingUpdate,
  disabled = false,
  overrideFreeMinutes,
}: WaitingTimerProps) {
  const { t } = useTranslation("driver");
  const { data: pricing } = usePricingConfig();
  
  const freeMinutes = overrideFreeMinutes ?? pricing?.free_waiting_minutes ?? 10;
  const pricePerMinute = Number(pricing?.waiting_price_per_minute ?? 0.75);
  
  const [isRunning, setIsRunning] = useState(!!waitingStartedAt);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialWaitingMinutes * 60);
  const [startTime, setStartTime] = useState<Date | null>(
    waitingStartedAt ? new Date(waitingStartedAt) : null
  );

  // Calculate current values
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const billableMinutes = Math.max(0, elapsedMinutes - freeMinutes);
  const waitingCost = billableMinutes * pricePerMinute;
  const progressPercent = Math.min((elapsedMinutes / freeMinutes) * 100, 100);
  const isOverFree = elapsedMinutes > freeMinutes;

  // Integrate push notifications
  useWaitingNotification({
    elapsedMinutes,
    isRunning,
    rideId,
  });

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    
    if (isRunning && startTime) {
      interval = setInterval(() => {
        const now = new Date();
        const diffSeconds = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        setElapsedSeconds(initialWaitingMinutes * 60 + diffSeconds);
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, startTime, initialWaitingMinutes]);

  // Save waiting time to database
  const saveWaitingTime = useCallback(async (minutes: number, cost: number, started: Date | null) => {
    try {
      const { error } = await supabase
        .from("rides")
        .update({
          actual_waiting_minutes: minutes,
          waiting_cost: cost,
          waiting_started_at: started?.toISOString() || null,
        })
        .eq("id", rideId);
      
      if (error) throw error;
      onWaitingUpdate?.(minutes, cost);
    } catch (err) {
      console.error("Error saving waiting time:", err);
      toast.error("Fout bij opslaan wachttijd");
    }
  }, [rideId, onWaitingUpdate]);

  const handleStart = async () => {
    const now = new Date();
    setStartTime(now);
    setIsRunning(true);
    
    await saveWaitingTime(0, 0, now);
    toast.success("Wachttijd gestart");
  };

  const handleStop = async () => {
    setIsRunning(false);
    const finalMinutes = elapsedMinutes;
    const finalCost = waitingCost;
    
    await saveWaitingTime(finalMinutes, finalCost, null);
    toast.success(`Wachttijd gestopt: ${finalMinutes} minuten`);
  };

  const handleReset = async () => {
    setIsRunning(false);
    setStartTime(null);
    setElapsedSeconds(0);
    
    await saveWaitingTime(0, 0, null);
    toast.info("Wachttijd gereset");
  };

  // Format time display
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <Card className={cn(
      "border-2 transition-colors",
      isRunning ? "border-warning bg-warning/5" : "border-border",
      isOverFree && isRunning && "border-destructive bg-destructive/5"
    )}>
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className={cn(
              "h-5 w-5",
              isRunning ? "text-warning animate-pulse" : "text-muted-foreground"
            )} />
            <span className="font-medium text-sm">Wachttijd</span>
          </div>
          
          {isOverFree && (
            <Badge variant="destructive" className="gap-1">
              <AlertTriangle className="h-3 w-3" />
              Betaald
            </Badge>
          )}
        </div>

        {/* Timer Display */}
        <div className="text-center py-2">
          <p className={cn(
            "text-4xl font-mono font-bold tabular-nums",
            isOverFree ? "text-destructive" : "text-foreground"
          )}>
            {formatTime(elapsedSeconds)}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {elapsedMinutes} / {freeMinutes} gratis minuten
          </p>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <Progress 
            value={progressPercent} 
            className={cn(
              "h-2",
              isOverFree && "[&>div]:bg-destructive"
            )}
          />
          {isOverFree && (
            <p className="text-xs text-destructive text-center">
              +{billableMinutes} min × €{pricePerMinute.toFixed(2)} = €{waitingCost.toFixed(2)}
            </p>
          )}
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          {!isRunning ? (
            <Button
              onClick={handleStart}
              disabled={disabled}
              variant="default"
              className="flex-1 gap-2"
            >
              <Play className="h-4 w-4" />
              Start
            </Button>
          ) : (
            <Button
              onClick={handleStop}
              disabled={disabled}
              variant="destructive"
              className="flex-1 gap-2"
            >
              <Pause className="h-4 w-4" />
              Stop
            </Button>
          )}
          
          {elapsedSeconds > 0 && !isRunning && (
            <Button
              onClick={handleReset}
              disabled={disabled}
              variant="outline"
              size="icon"
            >
              <Ban className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Info */}
        <p className="text-xs text-muted-foreground text-center">
          Eerste {freeMinutes} minuten gratis, daarna €{pricePerMinute.toFixed(2)}/min
        </p>
      </CardContent>
    </Card>
  );
}
