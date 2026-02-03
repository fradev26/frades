import { Headphones, Music2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PlaylistCard, { PlaylistLink } from "./PlaylistCard";
import AddPlaylistDialog from "./AddPlaylistDialog";
import { Platform } from "./PlatformIcon";

interface PlaylistSectionProps {
  playlists: PlaylistLink[];
  onAddPlaylist: (playlist: { platform: Platform; url: string; name: string }) => void;
  onRemovePlaylist: (id: string) => void;
}

const PlaylistSection = ({
  playlists,
  onAddPlaylist,
  onRemovePlaylist,
}: PlaylistSectionProps) => {
  const existingUrls = playlists.map((p) => p.url);

  return (
    <Card className="border-2 border-dashed border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Headphones className="w-4 h-4 text-primary" />
          </div>
          Your Playlists
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Share your favorite music with your driver
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {playlists.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
              <Music2 className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground mb-4">
              No playlists added yet
            </p>
            <AddPlaylistDialog
              onAdd={onAddPlaylist}
              existingUrls={existingUrls}
              currentCount={playlists.length}
            />
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {playlists.map((playlist) => (
                <PlaylistCard
                  key={playlist.id}
                  playlist={playlist}
                  onRemove={onRemovePlaylist}
                />
              ))}
            </div>
            <div className="pt-2">
              <AddPlaylistDialog
                onAdd={onAddPlaylist}
                existingUrls={existingUrls}
                currentCount={playlists.length}
              />
            </div>
          </>
        )}
        {playlists.length > 0 && (
          <p className="text-xs text-muted-foreground text-center">
            {playlists.length}/10 playlists added
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default PlaylistSection;
