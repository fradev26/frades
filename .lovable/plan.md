

# Plan: Premium Muziekvoorkeuren met Playlist Sharing

## Samenvatting
Dit plan upgradet de muziekvoorkeuren naar een topfunctie met ondersteuning voor het delen van playlists van populaire muziekplatforms (Spotify, Apple Music, YouTube Music, SoundCloud) en een uitgebreide selectie van genres, allemaal in een moderne, aantrekkelijke UI.

---

## Onderdeel 1: Database Uitbreiding

### Nieuwe kolom voor playlists
Voeg een kolom toe aan `customer_preferences` voor opgeslagen playlists:

```text
playlist_links JSONB DEFAULT '[]'

Structuur per playlist:
{
  "id": "uuid",
  "platform": "spotify" | "apple_music" | "youtube_music" | "soundcloud",
  "url": "https://open.spotify.com/playlist/...",
  "name": "Mijn Chill Playlist",
  "added_at": "2024-02-03T12:00:00Z"
}
```

---

## Onderdeel 2: Uitgebreide Genre Selectie

### Nieuwe genres toevoegen
Van 9 naar 20+ genres, georganiseerd in categorieën:

```text
POPULAIR:
- Pop, Rock, Hip Hop, R&B, Electronic

KLASSIEK & JAZZ:
- Classical, Jazz, Blues, Soul

WERELD & CULTUUR:
- Latin, Reggae, Afrobeats, K-Pop

ENERGIE & SFEER:
- Chill/Lounge, Dance, Indie, Metal

OVERIG:
- Podcast, Audiobook, No Music
```

---

## Onderdeel 3: UI Redesign - Premium Layout

### Nieuwe structuur MusicPreferencesTab

```text
+-----------------------------------------------+
|  🎵 Muziek & Entertainment                    |
|  Personaliseer uw rit-ervaring                |
+-----------------------------------------------+

DRIVER COMMUNICATION
+-------------------+  +-------------------+
|  💬 Talkative     |  |  🔇 Quiet         |
|  Enjoy a chat     |  |  Focus or relax   |
+-------------------+  +-------------------+

+-----------------------------------------------+
|  🎧 YOUR PLAYLISTS                            |
|  Share your favorite music with your driver   |
+-----------------------------------------------+

+-----------------------------------------------+
| [Spotify] [Apple Music] [YouTube] [SoundCloud]|
+-----------------------------------------------+

| 📋 My Chill Vibes               [Spotify] [x] |
| 📋 Road Trip Classics      [Apple Music] [x] |
|                                               |
| [+ Add Playlist Link]                         |
+-----------------------------------------------+

+-----------------------------------------------+
|  🎼 PREFERRED GENRES                          |
|  Select your favorite music styles            |
+-----------------------------------------------+

| Popular                                       |
| [Pop] [Rock] [Hip Hop] [R&B] [Electronic]     |
|                                               |
| Classical & Jazz                              |
| [Classical] [Jazz] [Blues] [Soul]             |
|                                               |
| World & Culture                               |
| [Latin] [Reggae] [Afrobeats] [K-Pop]          |
|                                               |
| Mood & Energy                                 |
| [Chill] [Dance] [Indie] [Metal]               |
|                                               |
| Other                                         |
| [Podcast] [Audiobook] [No Music]              |
+-----------------------------------------------+
```

---

## Onderdeel 4: Playlist Sharing Feature

### Platform Detectie
Automatische herkenning van platform op basis van URL:

```text
spotify.com / open.spotify.com → Spotify (groen)
music.apple.com → Apple Music (roze/rood)
music.youtube.com / youtube.com → YouTube Music (rood)
soundcloud.com → SoundCloud (oranje)
```

### Playlist Card Component
Elke opgeslagen playlist toont:
- Platform icoon met kleur
- Playlist naam (handmatig ingevoerd of uit URL gehaald)
- Klikbare link voor chauffeur
- Verwijder knop

### Validatie
- URL moet geldig zijn voor een van de ondersteunde platforms
- Duplicate URLs worden geweigerd
- Maximaal 10 playlists per gebruiker

---

## Onderdeel 5: Chauffeur View Update

### Uitgebreide RideCard
Toon playlist links aan chauffeurs:

```text
+------------------------------------------+
| Voorkeuren:                              |
| [🔇 Stille rit]                          |
| [🎵 Pop, Jazz, Chill +2]                 |
| [🎧 Spotify: My Chill Vibes] [Open ▸]    |
+------------------------------------------+
```

### CustomerPreferences Interface Update
```text
interface CustomerPreferences {
  driverCommunication: "talkative" | "quiet" | null;
  musicGenres: string[];
  silentRide: boolean;
  playlistLinks?: {
    id: string;
    platform: "spotify" | "apple_music" | "youtube_music" | "soundcloud";
    url: string;
    name: string;
  }[];
}
```

---

## Technische Details

### Database Migratie SQL
```text
ALTER TABLE customer_preferences
ADD COLUMN playlist_links JSONB DEFAULT '[]';
```

### Platform Configuratie
```text
const PLATFORMS = {
  spotify: {
    name: "Spotify",
    color: "#1DB954",
    icon: SpotifyIcon,
    pattern: /spotify\.com/
  },
  apple_music: {
    name: "Apple Music", 
    color: "#FC3C44",
    icon: AppleMusicIcon,
    pattern: /music\.apple\.com/
  },
  youtube_music: {
    name: "YouTube Music",
    color: "#FF0000",
    icon: YoutubeIcon,
    pattern: /(music\.)?youtube\.com/
  },
  soundcloud: {
    name: "SoundCloud",
    color: "#FF5500",
    icon: SoundcloudIcon,
    pattern: /soundcloud\.com/
  }
};
```

### Genre Categorieën
```text
const GENRE_CATEGORIES = [
  {
    name: "Popular",
    genres: ["Pop", "Rock", "Hip Hop", "R&B", "Electronic"]
  },
  {
    name: "Classical & Jazz",
    genres: ["Classical", "Jazz", "Blues", "Soul"]
  },
  {
    name: "World & Culture",
    genres: ["Latin", "Reggae", "Afrobeats", "K-Pop"]
  },
  {
    name: "Mood & Energy",
    genres: ["Chill", "Dance", "Indie", "Metal", "Funk"]
  },
  {
    name: "Other",
    genres: ["Podcast", "Audiobook", "No Music"]
  }
];
```

---

## Nieuwe Componenten

| Component | Beschrijving |
|-----------|--------------|
| `PlaylistSection.tsx` | Container voor playlist management |
| `PlaylistCard.tsx` | Individuele playlist weergave met platform styling |
| `AddPlaylistDialog.tsx` | Modal voor playlist URL invoer |
| `GenreGrid.tsx` | Gecategoriseerde genre selectie |
| `PlatformIcon.tsx` | Platform-specifieke iconen |

## Gewijzigde Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/preferences/MusicPreferencesTab.tsx` | Volledige redesign met nieuwe secties |
| `src/components/rides/RideCard.tsx` | Playlist links toevoegen voor chauffeurs |
| `src/pages/portal/Preferences.tsx` | State management voor playlists |

---

## Styling & Design

### Visuele Elementen
- **Platform kleuren**: Elk platform krijgt zijn herkenbare kleur
- **Gradient accenten**: Subtiele gradients voor premium feel
- **Hover effecten**: Smooth transitions bij interactie
- **Iconen**: Custom SVG iconen voor elk muziekplatform
- **Cards**: Elevated cards met subtiele shadows

### Responsive Design
- Desktop: 4-5 genres per rij
- Tablet: 3-4 genres per rij
- Mobile: 2-3 genres per rij

---

## UX Verbeteringen

1. **Instant feedback**: Toast bij opslaan
2. **Platform preview**: Toon platform logo tijdens URL invoer
3. **Smart paste**: Automatisch platform detecteren bij plakken
4. **Drag & drop**: Volgorde van playlists aanpassen (optioneel)
5. **Empty states**: Vriendelijke hints om te beginnen

