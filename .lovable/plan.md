

## Plan: Premium dark background voor kiosk attractiescherm

### Aanpak
1. **Afbeelding genereren** via Lovable AI (google/gemini-3-pro-image-preview) met de beschreven prompt — luxe nachtelijk stadsbeeld, donker kleurenpalet, schone middenzone voor UI-overlay
2. **Afbeelding opslaan** als `src/assets/kiosk-bg.png`
3. **`src/pages/SelfService.tsx`** aanpassen: het Stap 0 attractiescherm krijgt de afbeelding als achtergrond met een donkere overlay gradient zodat de witte tekst en knoppen goed leesbaar blijven. De huidige `bg-foreground` wordt vervangen door de achtergrondafbeelding met `bg-cover bg-center` en een semi-transparante overlay

### Wijzigingen

#### `src/pages/SelfService.tsx`
- Import `kioskBg` van `@/assets/kiosk-bg.png`
- Stap 0 container: `style={{ backgroundImage }}` met `bg-cover bg-center`
- Overlay div met `bg-black/60` of gradient voor leesbaarheid
- Bestaande tekst en knoppen behouden (al wit/licht gestyled)

### Bestanden
- `src/assets/kiosk-bg.png` — nieuw (gegenereerd)
- `src/pages/SelfService.tsx` — achtergrond toepassen op attractiescherm

