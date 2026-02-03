import { MessageCircle, VolumeX, Music, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import GenreGrid from "./GenreGrid";
import PlaylistSection from "./PlaylistSection";
import { PlaylistLink } from "./PlaylistCard";
import { Platform } from "./PlatformIcon";

interface MusicPreferencesTabProps {
  driverCommunication: "talkative" | "quiet" | null;
  musicGenres: string[];
  playlists: PlaylistLink[];
  onCommunicationChange: (value: "talkative" | "quiet") => void;
  onGenresChange: (genres: string[]) => void;
  onAddPlaylist: (playlist: { platform: Platform; url: string; name: string }) => void;
  onRemovePlaylist: (id: string) => void;
}

const MusicPreferencesTab = ({
  driverCommunication,
  musicGenres,
  playlists,
  onCommunicationChange,
  onGenresChange,
  onAddPlaylist,
  onRemovePlaylist,
}: MusicPreferencesTabProps) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20">
        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
          <Sparkles className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Music & Entertainment</h2>
          <p className="text-sm text-muted-foreground">Personalize your ride experience</p>
        </div>
      </div>

      {/* Driver Communication */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Driver Communication</CardTitle>
          <p className="text-sm text-muted-foreground">
            How would you prefer your driver to interact during the ride?
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onCommunicationChange("talkative")}
              className={cn(
                "p-4 rounded-xl border-2 text-left transition-all duration-200",
                "hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20",
                driverCommunication === "talkative"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-background"
              )}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    driverCommunication === "talkative"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <MessageCircle className="w-5 h-5" />
                </div>
                <span className="font-medium text-foreground">Talkative</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Enjoy a friendly conversation with your driver
              </p>
            </button>

            <button
              onClick={() => onCommunicationChange("quiet")}
              className={cn(
                "p-4 rounded-xl border-2 text-left transition-all duration-200",
                "hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20",
                driverCommunication === "quiet"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-background"
              )}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    driverCommunication === "quiet"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  <VolumeX className="w-5 h-5" />
                </div>
                <span className="font-medium text-foreground">Quiet</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Focus, relax, or work during your ride
              </p>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Playlists Section */}
      <PlaylistSection
        playlists={playlists}
        onAddPlaylist={onAddPlaylist}
        onRemovePlaylist={onRemovePlaylist}
      />

      {/* Genre Selection */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Music className="w-5 h-5 text-primary" />
            Preferred Genres
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Select your favorite music styles for your rides
          </p>
        </CardHeader>
        <CardContent>
          <GenreGrid
            selectedGenres={musicGenres}
            onGenresChange={onGenresChange}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default MusicPreferencesTab;
