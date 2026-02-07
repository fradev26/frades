
# Plan: Spotify-Only Playlists met Link Delen naar Chauffeur

## Overzicht

Twee verbeteringen:
1. **Alleen Spotify toestaan** - Andere streamingdiensten worden verwijderd omdat FRADES daar geen abonnement op heeft
2. **Playlist links delen met chauffeur** - Wanneer een klant playlists heeft, ziet de chauffeur deze als klikbare links

---

## Deel 1: Alleen Spotify Ondersteunen

### Bestand: `src/components/preferences/PlatformIcon.tsx`

**Wijzigingen:**
- Platform type beperken tot alleen `"spotify"`
- Apple Music, YouTube Music en SoundCloud verwijderen uit `PLATFORMS` object
- `detectPlatform` functie aanpassen om alleen Spotify te herkennen
- Onnodige icon components (AppleMusicIcon, YoutubeMusicIcon, SoundCloudIcon) verwijderen

### Bestand: `src/components/preferences/AddPlaylistDialog.tsx`

**Wijzigingen:**
- Foutmelding aanpassen: van "Spotify, Apple Music, YouTube Music, of SoundCloud" naar alleen "Spotify"
- UI vereenvoudigen: slechts één platform icon tonen (Spotify)

---

## Deel 2: Playlist Links Delen met Chauffeur

De UI om playlists te tonen aan chauffeurs **bestaat al** in `RideCard.tsx`. Het probleem is dat de data niet wordt opgehaald en doorgegeven.

### Bestand: `src/hooks/useDriverRides.ts`

**Wijzigingen:**
- `customer_preferences` interface uitbreiden met `playlist_links`
- Query aanpassen om ook `playlist_links` op te halen uit customer_preferences

| Regel | Huidig | Nieuw |
|-------|--------|-------|
| 34-38 | Haalt alleen `driver_communication`, `music_genres`, `silent_ride` op | Voegt `playlist_links` toe aan select |

### Bestand: `src/pages/Chauffeur.tsx`

**Wijzigingen:**
- `transformRide` functie uitbreiden om `playlistLinks` door te geven naar RideCard

| Regel | Huidig | Nieuw |
|-------|--------|-------|
| 62-66 | `customerPreferences` zonder playlists | Voegt `playlistLinks` toe aan object |

---

## Technische Details

### Data Flow

```text
customer_preferences tabel
         ↓
useDriverRides hook (haalt playlist_links op)
         ↓
Chauffeur.tsx (transformeert naar RideCard formaat)
         ↓
RideCard.tsx (toont klikbare Spotify links)
```

### Spotify Link Validatie

De `detectPlatform` functie controleert op `spotify.com` in de URL. Geldige formaten:
- `https://open.spotify.com/playlist/...`
- `https://spotify.com/...`

---

## Samenvatting Wijzigingen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/preferences/PlatformIcon.tsx` | Beperken tot alleen Spotify |
| `src/components/preferences/AddPlaylistDialog.tsx` | Foutmelding en UI aanpassen |
| `src/hooks/useDriverRides.ts` | `playlist_links` ophalen |
| `src/pages/Chauffeur.tsx` | `playlistLinks` doorgeven aan RideCard |

## Resultaat

- Klanten kunnen **alleen Spotify playlists** toevoegen
- Chauffeurs zien de playlist als **klikbare link** op de ritkaart
- Bestaande playlists van andere platforms blijven werken (backwards compatible)
