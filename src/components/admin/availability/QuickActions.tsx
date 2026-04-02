import { AlertTriangle, Scale, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface QuickActionsProps {
  onDetectConflicts: () => void;
  conflictCount: number;
}

export const QuickActions = ({ onDetectConflicts, conflictCount }: QuickActionsProps) => {
  return (
    <TooltipProvider>
      <div className="flex gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={onDetectConflicts}
              className="gap-1.5"
            >
              <AlertTriangle className="h-4 w-4" />
              Conflicten
              {conflictCount > 0 && (
                <span className="ml-1 inline-flex items-center justify-center w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-xs font-bold">
                  {conflictCount}
                </span>
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Scan en markeer planningsproblemen</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
};
