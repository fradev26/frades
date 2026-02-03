import { cn } from "@/lib/utils";
import { Music, Headphones, Radio, Mic2, Volume2, VolumeX } from "lucide-react";

interface GenreCategory {
  name: string;
  genres: string[];
}

const GENRE_CATEGORIES: GenreCategory[] = [
  {
    name: "Popular",
    genres: ["Pop", "Rock", "Hip Hop", "R&B", "Electronic"],
  },
  {
    name: "Classical & Jazz",
    genres: ["Classical", "Jazz", "Blues", "Soul"],
  },
  {
    name: "World & Culture",
    genres: ["Latin", "Reggae", "Afrobeats", "K-Pop"],
  },
  {
    name: "Mood & Energy",
    genres: ["Chill", "Dance", "Indie", "Metal", "Funk"],
  },
  {
    name: "Other",
    genres: ["Podcast", "Audiobook", "No Music"],
  },
];

interface GenreGridProps {
  selectedGenres: string[];
  onGenresChange: (genres: string[]) => void;
}

const getGenreIcon = (genre: string) => {
  switch (genre.toLowerCase()) {
    case "no music":
      return <VolumeX className="w-4 h-4" />;
    case "podcast":
      return <Mic2 className="w-4 h-4" />;
    case "audiobook":
      return <Headphones className="w-4 h-4" />;
    case "radio":
      return <Radio className="w-4 h-4" />;
    default:
      return <Music className="w-4 h-4" />;
  }
};

const GenreGrid = ({ selectedGenres, onGenresChange }: GenreGridProps) => {
  const toggleGenre = (genre: string) => {
    // Special handling for "No Music" - it's exclusive
    if (genre === "No Music") {
      if (selectedGenres.includes("No Music")) {
        onGenresChange([]);
      } else {
        onGenresChange(["No Music"]);
      }
      return;
    }

    // If selecting a music genre, remove "No Music" if it's selected
    let newGenres = selectedGenres.filter((g) => g !== "No Music");

    if (newGenres.includes(genre)) {
      newGenres = newGenres.filter((g) => g !== genre);
    } else {
      newGenres = [...newGenres, genre];
    }

    onGenresChange(newGenres);
  };

  return (
    <div className="space-y-6">
      {GENRE_CATEGORIES.map((category) => (
        <div key={category.name}>
          <h4 className="text-sm font-medium text-muted-foreground mb-3">
            {category.name}
          </h4>
          <div className="flex flex-wrap gap-2">
            {category.genres.map((genre) => {
              const isSelected = selectedGenres.includes(genre);
              const isNoMusic = genre === "No Music";
              
              return (
                <button
                  key={genre}
                  onClick={() => toggleGenre(genre)}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
                    "border-2 focus:outline-none focus:ring-2 focus:ring-primary/20",
                    isSelected
                      ? isNoMusic
                        ? "border-destructive bg-destructive/10 text-destructive"
                        : "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background hover:border-muted-foreground/50 text-foreground"
                  )}
                >
                  {getGenreIcon(genre)}
                  {genre}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

export default GenreGrid;
export { GENRE_CATEGORIES };
