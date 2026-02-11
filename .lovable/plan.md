

## Apple Sign In - Secret Configuration Plan

### Wat gaat er gebeuren

We moeten twee secrets correct instellen zodat Apple Sign In werkt:

1. **APPLE_SIGN_IN_PRIVATE_KEY** - De volledige private key uit je `.p8` bestand, base64-encoded als enkele string (zodat multi-line formatting geen probleem is)
2. **APPLE_SIGN_IN_KEY_ID** - Updaten van de huidige waarde naar `B9W7VDU259`

### Stappen

1. **APPLE_SIGN_IN_PRIVATE_KEY instellen**
   - De volledige PEM-inhoud wordt base64-encoded opgeslagen als een single-line string
   - De edge function (`apple-generate-secret`) detecteert automatisch het `LS0t` prefix en decodeert het terug naar PEM formaat
   - Dit voorkomt het truncatie-probleem dat we eerder zagen

2. **APPLE_SIGN_IN_KEY_ID updaten naar B9W7VDU259**
   - Dit Key ID wordt meegestuurd als `kid` header in het JWT token dat naar Apple gaat
   - Moet overeenkomen met het geregistreerde key ID in je Apple Developer account

3. **Testen**
   - De `apple-generate-secret` edge function aanroepen om te verifi\u00ebren dat de JWT correct gegenereerd wordt
   - Controleren of de key correct wordt gedecodeerd en of het `client_secret` JWT geldig is

### Technische details

De edge function verwerkt de key als volgt:
- Detecteert `LS0t` prefix (base64 van `---`)
- Decodeert base64 naar PEM
- Stript PEM headers
- Importeert als PKCS#8 EC key met P-256 curve
- Signeert JWT met ES256 algoritme

