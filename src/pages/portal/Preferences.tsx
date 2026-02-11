import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Music } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import FavoriteLocationsTab, {
  FavoriteLocation,
} from "@/components/preferences/FavoriteLocationsTab";
import MusicPreferencesTab from "@/components/preferences/MusicPreferencesTab";
import { PlaylistLink } from "@/components/preferences/PlaylistCard";
import { Platform } from "@/components/preferences/PlatformIcon";

const Preferences = () => {
  const { user } = useAuth();
  const { t } = useTranslation('portal');
  const [isLoading, setIsLoading] = useState(true);
  const [locations, setLocations] = useState<FavoriteLocation[]>([]);
  const [driverCommunication, setDriverCommunication] = useState<
    "talkative" | "quiet" | null
  >(null);
  const [musicGenres, setMusicGenres] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistLink[]>([]);

  // Load preferences on mount
  useEffect(() => {
    if (user) {
      loadPreferences();
    }
  }, [user]);

  const loadPreferences = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("customer_preferences")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        console.error("Error loading preferences:", error);
        return;
      }

      if (data) {
        // Parse favorite_locations from JSON
        const parsedLocations = Array.isArray(data.favorite_locations)
          ? (data.favorite_locations as unknown as FavoriteLocation[])
          : [];
        setLocations(parsedLocations);
        setDriverCommunication(
          data.driver_communication as "talkative" | "quiet" | null
        );
        setMusicGenres(data.music_genres || []);
        
        // Parse playlist_links from JSON
        const parsedPlaylists = Array.isArray(data.playlist_links)
          ? (data.playlist_links as unknown as PlaylistLink[])
          : [];
        setPlaylists(parsedPlaylists);
      }
    } catch (error) {
      console.error("Error loading preferences:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const savePreferences = async (updates: {
    favorite_locations?: FavoriteLocation[];
    driver_communication?: "talkative" | "quiet" | null;
    music_genres?: string[];
    silent_ride?: boolean;
    playlist_links?: PlaylistLink[];
  }) => {
    if (!user) return;

    try {
      // Check if preferences exist
      const { data: existing } = await supabase
        .from("customer_preferences")
        .select("id")
        .eq("user_id", user.id)
        .single();

      // Convert to JSON-compatible format
      const payload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (updates.favorite_locations !== undefined) {
        payload.favorite_locations = JSON.parse(JSON.stringify(updates.favorite_locations));
      }
      if (updates.driver_communication !== undefined) {
        payload.driver_communication = updates.driver_communication;
      }
      if (updates.music_genres !== undefined) {
        payload.music_genres = updates.music_genres;
      }
      if (updates.silent_ride !== undefined) {
        payload.silent_ride = updates.silent_ride;
      }
      if (updates.playlist_links !== undefined) {
        payload.playlist_links = JSON.parse(JSON.stringify(updates.playlist_links));
      }

      if (existing) {
        const { error } = await supabase
          .from("customer_preferences")
          .update(payload)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("customer_preferences")
          .insert({ user_id: user.id, ...payload });

        if (error) throw error;
      }

      toast.success(t('preferencesSaved'));
    } catch (error) {
      console.error("Error saving preferences:", error);
      toast.error(t('preferencesSaveFailed'));
    }
  };

  const handleAddLocation = (location: Omit<FavoriteLocation, "id">) => {
    const newLocation: FavoriteLocation = {
      ...location,
      id: crypto.randomUUID(),
    };
    const updatedLocations = [...locations, newLocation];
    setLocations(updatedLocations);
    savePreferences({ favorite_locations: updatedLocations });
  };

  const handleRemoveLocation = (id: string) => {
    const updatedLocations = locations.filter((loc) => loc.id !== id);
    setLocations(updatedLocations);
    savePreferences({ favorite_locations: updatedLocations });
  };

  const handleCommunicationChange = (value: "talkative" | "quiet") => {
    setDriverCommunication(value);
    savePreferences({
      driver_communication: value,
      silent_ride: value === "quiet",
    });
  };

  const handleGenresChange = (genres: string[]) => {
    setMusicGenres(genres);
    savePreferences({ music_genres: genres });
  };

  const handleAddPlaylist = (playlist: { platform: Platform; url: string; name: string }) => {
    const newPlaylist: PlaylistLink = {
      ...playlist,
      id: crypto.randomUUID(),
      added_at: new Date().toISOString(),
    };
    const updatedPlaylists = [...playlists, newPlaylist];
    setPlaylists(updatedPlaylists);
    savePreferences({ playlist_links: updatedPlaylists });
  };

  const handleRemovePlaylist = (id: string) => {
    const updatedPlaylists = playlists.filter((p) => p.id !== id);
    setPlaylists(updatedPlaylists);
    savePreferences({ playlist_links: updatedPlaylists });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 pt-24 pb-24">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">{t('preferences')}</h1>
            <p className="text-muted-foreground mt-1">
              {t('preferencesDesc')}
            </p>
          </div>

          <Tabs defaultValue="locations" className="w-full">
            <TabsList className="w-full mb-6 bg-muted p-1 rounded-lg">
              <TabsTrigger
                value="locations"
                className="flex-1 gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                <MapPin className="w-4 h-4" />
                {t('favoriteLocations')}
              </TabsTrigger>
              <TabsTrigger
                value="music"
                className="flex-1 gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                <Music className="w-4 h-4" />
                {t('musicPreferences')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="locations">
              <FavoriteLocationsTab
                locations={locations}
                onAddLocation={handleAddLocation}
                onRemoveLocation={handleRemoveLocation}
              />
            </TabsContent>

            <TabsContent value="music">
              <MusicPreferencesTab
                driverCommunication={driverCommunication}
                musicGenres={musicGenres}
                playlists={playlists}
                onCommunicationChange={handleCommunicationChange}
                onGenresChange={handleGenresChange}
                onAddPlaylist={handleAddPlaylist}
                onRemovePlaylist={handleRemovePlaylist}
              />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Preferences;
