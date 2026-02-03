import { MessageCircle, VolumeX, Music } from "lucide-react";
import { cn } from "@/lib/utils";

const MUSIC_GENRES = [
  "No Music",
  "Pop",
  "Rock",
  "Jazz",
  "Classical",
  "Hip Hop",
  "Electronic",
  "Country",
  "R&B",
] as const;

type MusicGenre = (typeof MUSIC_GENRES)[number];

interface MusicPreferencesTabProps {
  driverCommunication: "talkative" | "quiet" | null;
  musicGenres: string[];
  onCommunicationChange: (value: "talkative" | "quiet") => void;
  onGenresChange: (genres: string[]) => void;
}

const MusicPreferencesTab = ({
  driverCommunication,
  musicGenres,
  onCommunicationChange,
  onGenresChange,
}: MusicPreferencesTabProps) => {
  const toggleGenre = (genre: string) => {
    if (genre === "No Music") {
      // If selecting "No Music", clear all other genres
      if (musicGenres.includes("No Music")) {
        onGenresChange([]);
      } else {
        onGenresChange(["No Music"]);
      }
    } else {
      // If selecting a genre, remove "No Music" if present
      const withoutNoMusic = musicGenres.filter((g) => g !== "No Music");
      if (withoutNoMusic.includes(genre)) {
        onGenresChange(withoutNoMusic.filter((g) => g !== genre));
      } else {
        onGenresChange([...withoutNoMusic, genre]);
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Driver Communication */}
      <div>
        <h3 className="text-lg font-medium text-foreground mb-2">
          Driver Communication
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          How would you prefer your driver to interact during the ride?
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => onCommunicationChange("talkative")}
            className={cn(
              "p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2",
              driverCommunication === "talkative"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground"
            )}
          >
            <MessageCircle className="w-6 h-6" />
            <span className="font-medium">Talkative</span>
          </button>
          <button
            onClick={() => onCommunicationChange("quiet")}
            className={cn(
              "p-4 rounded-lg border-2 transition-all flex flex-col items-center gap-2",
              driverCommunication === "quiet"
                ? "border-primary bg-primary/5"
                : "border-border hover:border-muted-foreground"
            )}
          >
            <VolumeX className="w-6 h-6" />
            <span className="font-medium">Quiet</span>
          </button>
        </div>
      </div>

      {/* Music Preferences */}
      <div>
        <h3 className="text-lg font-medium text-foreground mb-2">
          Music Preferences
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Select your preferred music genres
        </p>
        <div className="grid grid-cols-3 gap-3">
          {MUSIC_GENRES.map((genre) => (
            <button
              key={genre}
              onClick={() => toggleGenre(genre)}
              className={cn(
                "p-3 rounded-lg border-2 transition-all flex items-center justify-center gap-2 text-sm font-medium",
                musicGenres.includes(genre)
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-border hover:border-muted-foreground"
              )}
            >
              {genre === "No Music" ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Music className="w-4 h-4" />
              )}
              {genre}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MusicPreferencesTab;
