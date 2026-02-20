import { useState, useEffect } from "react";
import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useTranslation } from "react-i18next";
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

export default function BusinessPreferences() {
  const { user } = useAuth();
  const { t } = useTranslation('business');
  const [isLoading, setIsLoading] = useState(true);
  const [locations, setLocations] = useState<FavoriteLocation[]>([]);
  const [driverCommunication, setDriverCommunication] = useState<
    "talkative" | "quiet" | null
  >(null);
  const [musicGenres, setMusicGenres] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistLink[]>([]);

  useEffect(() => {
    if (user) loadPreferences();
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
        const parsedLocations = Array.isArray(data.favorite_locations)
          ? (data.favorite_locations as unknown as FavoriteLocation[])
          : [];
        setLocations(parsedLocations);
        setDriverCommunication(
          data.driver_communication as "talkative" | "quiet" | null
        );
        setMusicGenres(data.music_genres || []);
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
      const { data: existing } = await supabase
        .from("customer_preferences")
        .select("id")
        .eq("user_id", user.id)
        .single();

      const payload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (updates.favorite_locations !== undefined)
        payload.favorite_locations = JSON.parse(JSON.stringify(updates.favorite_locations));
      if (updates.driver_communication !== undefined)
        payload.driver_communication = updates.driver_communication;
      if (updates.music_genres !== undefined)
        payload.music_genres = updates.music_genres;
      if (updates.silent_ride !== undefined)
        payload.silent_ride = updates.silent_ride;
      if (updates.playlist_links !== undefined)
        payload.playlist_links = JSON.parse(JSON.stringify(updates.playlist_links));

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
      toast.success(t('preferences.saveSuccess'));
    } catch (error) {
      console.error("Error saving preferences:", error);
      toast.error(t('preferences.saveError'));
    }
  };

  const handleAddLocation = (location: Omit<FavoriteLocation, "id">) => {
    const newLocation: FavoriteLocation = { ...location, id: crypto.randomUUID() };
    const updated = [...locations, newLocation];
    setLocations(updated);
    savePreferences({ favorite_locations: updated });
  };

  const handleRemoveLocation = (id: string) => {
    const updated = locations.filter((loc) => loc.id !== id);
    setLocations(updated);
    savePreferences({ favorite_locations: updated });
  };

  const handleCommunicationChange = (value: "talkative" | "quiet") => {
    setDriverCommunication(value);
    savePreferences({ driver_communication: value, silent_ride: value === "quiet" });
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
    const updated = [...playlists, newPlaylist];
    setPlaylists(updated);
    savePreferences({ playlist_links: updated });
  };

  const handleRemovePlaylist = (id: string) => {
    const updated = playlists.filter((p) => p.id !== id);
    setPlaylists(updated);
    savePreferences({ playlist_links: updated });
  };

  return (
    <BusinessLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t('preferences.title')}</h1>
          <p className="text-muted-foreground mt-1">{t('preferences.subtitle')}</p>
        </div>

        <div className="w-full">
          <Tabs defaultValue="locations" className="w-full">
            <TabsList className="w-full mb-6 bg-muted p-1 rounded-lg">
              <TabsTrigger
                value="locations"
                className="flex-1 gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                <MapPin className="w-4 h-4" />
                {t('preferences.locationsTab')}
              </TabsTrigger>
              <TabsTrigger
                value="music"
                className="flex-1 gap-2 rounded-md data-[state=active]:bg-background data-[state=active]:shadow-sm"
              >
                <Music className="w-4 h-4" />
                {t('preferences.musicTab')}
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
      </div>
    </BusinessLayout>
  );
}
