export interface Fix {
  lat: number;
  lng: number;
  accuracy: number | null;
}

/** One high-accuracy GPS fix. Never throws: resolves null on error/timeout. */
export function getCurrentFix(timeoutMs = 10_000): Promise<Fix | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return resolve(null);
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; resolve(null); } }, timeoutMs + 500);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (done) return;
        done = true; clearTimeout(timer);
        resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy ?? null });
      },
      () => { if (!done) { done = true; clearTimeout(timer); resolve(null); } },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}
