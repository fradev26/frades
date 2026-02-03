import { ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import PlatformIcon, { Platform, PLATFORMS } from "./PlatformIcon";
import { cn } from "@/lib/utils";

export interface PlaylistLink {
  id: string;
  platform: Platform;
  url: string;
  name: string;
  added_at?: string;
}

interface PlaylistCardProps {
  playlist: PlaylistLink;
  onRemove?: (id: string) => void;
  showActions?: boolean;
}

const PlaylistCard = ({ playlist, onRemove, showActions = true }: PlaylistCardProps) => {
  const platformConfig = PLATFORMS[playlist.platform];

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50 border border-border hover:border-muted-foreground/30 transition-colors group">
      {/* Platform Icon */}
      <div
        className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0",
          platformConfig.bgClass
        )}
      >
        <PlatformIcon platform={playlist.platform} size="md" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-foreground truncate">{playlist.name}</p>
        <p className="text-xs text-muted-foreground">{platformConfig.name}</p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          asChild
        >
          <a href={playlist.url} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
        {showActions && onRemove && (
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(playlist.id)}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default PlaylistCard;
