import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Link2, AlertCircle } from "lucide-react";
import PlatformIcon, { Platform, PLATFORMS, detectPlatform } from "./PlatformIcon";
import { cn } from "@/lib/utils";

interface AddPlaylistDialogProps {
  onAdd: (playlist: { platform: Platform; url: string; name: string }) => void;
  existingUrls: string[];
  maxPlaylists?: number;
  currentCount: number;
}

const AddPlaylistDialog = ({
  onAdd,
  existingUrls,
  maxPlaylists = 10,
  currentCount,
}: AddPlaylistDialogProps) => {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [detectedPlatform, setDetectedPlatform] = useState<Platform | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (url) {
      const platform = detectPlatform(url);
      setDetectedPlatform(platform);
      
      if (!platform && url.length > 10) {
        setError("Please enter a valid Spotify, Apple Music, YouTube Music, or SoundCloud link");
      } else if (existingUrls.includes(url)) {
        setError("This playlist has already been added");
      } else {
        setError(null);
      }
    } else {
      setDetectedPlatform(null);
      setError(null);
    }
  }, [url, existingUrls]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!detectedPlatform || !url || !name.trim()) {
      return;
    }

    if (existingUrls.includes(url)) {
      setError("This playlist has already been added");
      return;
    }

    if (currentCount >= maxPlaylists) {
      setError(`Maximum of ${maxPlaylists} playlists allowed`);
      return;
    }

    onAdd({
      platform: detectedPlatform,
      url: url.trim(),
      name: name.trim(),
    });

    setUrl("");
    setName("");
    setDetectedPlatform(null);
    setOpen(false);
  };

  const isAtLimit = currentCount >= maxPlaylists;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="gap-2"
          disabled={isAtLimit}
        >
          <Plus className="w-4 h-4" />
          Add Playlist
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Playlist Link</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Supported Platforms */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
            <span className="text-sm text-muted-foreground">Supported:</span>
            <div className="flex items-center gap-2">
              {(Object.keys(PLATFORMS) as Platform[]).map((platform) => (
                <div
                  key={platform}
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                    detectedPlatform === platform
                      ? cn(PLATFORMS[platform].bgClass, "text-white scale-110")
                      : "bg-muted text-muted-foreground"
                  )}
                  title={PLATFORMS[platform].name}
                >
                  <PlatformIcon platform={platform} size="sm" />
                </div>
              ))}
            </div>
          </div>

          {/* URL Input */}
          <div className="space-y-2">
            <Label htmlFor="playlist-url">Playlist URL</Label>
            <div className="relative">
              <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="playlist-url"
                type="url"
                placeholder="https://open.spotify.com/playlist/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className={cn(
                  "pl-10",
                  detectedPlatform && "border-primary"
                )}
              />
              {detectedPlatform && (
                <div
                  className={cn(
                    "absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded flex items-center justify-center text-white",
                    PLATFORMS[detectedPlatform].bgClass
                  )}
                >
                  <PlatformIcon platform={detectedPlatform} size="sm" />
                </div>
              )}
            </div>
          </div>

          {/* Name Input */}
          <div className="space-y-2">
            <Label htmlFor="playlist-name">Playlist Name</Label>
            <Input
              id="playlist-name"
              placeholder="My Chill Vibes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
            />
            <p className="text-xs text-muted-foreground">
              Give your playlist a recognizable name
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!detectedPlatform || !name.trim() || !!error}
            >
              Add Playlist
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddPlaylistDialog;
