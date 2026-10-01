import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { haversineKm } from "@/lib/gpsDistance";

const MIN_MOVE_M = 25;
const MIN_INTERVAL_MS = 30_000;
const FLUSH_INTERVAL_MS = 15_000;
const FLUSH_BATCH = 10;

interface BufferedPoint {
  ride_id: string;
  lat: number;
  lng: number;
  accuracy_m: number | null;
  recorded_at: string;
}

const storageKey = (rideId: string) => `frades.ride-track.${rideId}`;

/**
 * Records GPS points for an in-progress ride into ride_track_points.
 * Points are buffered (also in localStorage) and sent in batches with retry.
 */
export const useRideTrack = (rideId: string | null) => {
  const [isTracking, setIsTracking] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [pending, setPending] = useState(0);
  const bufferRef = useRef<BufferedPoint[]>([]);
  const lastRef = useRef<{ lat: number; lng: number; t: number } | null>(null);
  const flushingRef = useRef(false);

  useEffect(() => {
    if (!rideId) { setIsTracking(false); return; }
    if (typeof navigator === "undefined" || !navigator.geolocation) { setUnsupported(true); return; }

    // Restore unsent points for this ride
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(rideId)) || "[]");
      if (Array.isArray(saved)) bufferRef.current = saved;
    } catch { bufferRef.current = []; }
    lastRef.current = null;
    setPending(bufferRef.current.length);

    const persist = () => {
      try { localStorage.setItem(storageKey(rideId), JSON.stringify(bufferRef.current)); } catch { /* quota */ }
      setPending(bufferRef.current.length);
    };

    const flush = async () => {
      if (flushingRef.current || bufferRef.current.length === 0) return;
      flushingRef.current = true;
      const batch = bufferRef.current.slice(0, 100);
      const { error } = await supabase.from("ride_track_points").insert(batch);
      if (!error) {
        bufferRef.current = bufferRef.current.slice(batch.length);
        persist();
      } else {
        console.warn("[useRideTrack] flush failed, will retry", error.message);
        // RLS refusal (ride no longer in progress) → drop the batch so we don't loop forever
        if (error.code === "42501") { bufferRef.current = []; persist(); }
      }
      flushingRef.current = false;
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setIsTracking(true);
        setPermissionDenied(false);
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        const t = pos.timestamp || Date.now();
        const last = lastRef.current;
        const movedM = last ? haversineKm(last.lat, last.lng, lat, lng) * 1000 : Infinity;
        if (last && movedM < MIN_MOVE_M && t - last.t < MIN_INTERVAL_MS) return;
        lastRef.current = { lat, lng, t };
        bufferRef.current.push({ ride_id: rideId, lat, lng, accuracy_m: accuracy ?? null, recorded_at: new Date(t).toISOString() });
        persist();
        if (bufferRef.current.length >= FLUSH_BATCH) void flush();
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) setPermissionDenied(true);
        setIsTracking(false);
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 30_000 },
    );

    const timer = setInterval(() => void flush(), FLUSH_INTERVAL_MS);
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      clearInterval(timer);
      window.removeEventListener("online", onOnline);
      void flush().then(() => {
        if (bufferRef.current.length === 0) localStorage.removeItem(storageKey(rideId));
      });
      setIsTracking(false);
    };
  }, [rideId]);

  /** Send everything still buffered (call before completing a ride). */
  const flushNow = async () => {
    if (!rideId || bufferRef.current.length === 0) return;
    const { error } = await supabase.from("ride_track_points").insert(bufferRef.current);
    if (!error) {
      bufferRef.current = [];
      localStorage.removeItem(storageKey(rideId));
      setPending(0);
    }
  };

  return { isTracking, permissionDenied, unsupported, pending, flushNow };
};

/** Flush any locally stored points for a ride (used by completion flows). */
export async function flushStoredTrack(rideId: string): Promise<void> {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(rideId)) || "[]");
    if (!Array.isArray(saved) || saved.length === 0) return;
    const { error } = await supabase.from("ride_track_points").insert(saved);
    if (!error) localStorage.removeItem(storageKey(rideId));
  } catch { /* ignore */ }
}
