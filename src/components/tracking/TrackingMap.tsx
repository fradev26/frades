import { useEffect, useRef } from "react";
import { useMapKitToken } from "@/hooks/useMapKitToken";
import type { TrackingData } from "@/hooks/useRideTracking";

interface TrackingMapProps {
  tracking: TrackingData;
  height?: string;
  className?: string;
}

const sanitizeText = (text: string): string =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

export function TrackingMap({ tracking, height = "100%", className }: TrackingMapProps) {
  const { data: token } = useMapKitToken();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const driverAnnotationRef = useRef<any>(null);
  const initRef = useRef(false);

  // Init MapKit
  useEffect(() => {
    if (!token || initRef.current) return;

    const init = () => {
      const mk = (window as any).mapkit;
      if (!mk.isInitialized) {
        mk.init({
          authorizationCallback: (done: (t: string) => void) => done(token),
          language: "nl",
        });
        mk.isInitialized = true;
      }
      createMap();
    };

    if (!(window as any).mapkit) {
      const script = document.createElement("script");
      script.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js";
      script.crossOrigin = "anonymous";
      script.onload = init;
      document.head.appendChild(script);
    } else {
      init();
    }

    initRef.current = true;
  }, [token]);

  function createDriverAnnotation(mk: any, coord: any) {
    const el = document.createElement("div");
    el.style.cssText = "width:36px;height:36px;filter:drop-shadow(0 2px 6px rgba(0,122,255,0.4));";
    el.innerHTML = `<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
      <circle cx="18" cy="18" r="16" fill="#007AFF" stroke="white" stroke-width="2.5"/>
      <path d="M18 9 L24.5 23 L18 19.5 L11.5 23 Z" fill="white"/>
    </svg>`;
    return new mk.Annotation(coord, () => el, {
      title: sanitizeText(tracking.driverName || "Chauffeur"),
      anchorOffset: new DOMPoint(0, 0),
    });
  }

  function createMap() {
    if (!containerRef.current || mapRef.current) return;
    const mk = (window as any).mapkit;

    const center = tracking.pickupLat && tracking.pickupLng
      ? new mk.Coordinate(tracking.pickupLat, tracking.pickupLng)
      : new mk.Coordinate(51.0543, 3.7174);

    const map = new mk.Map(containerRef.current, {
      center,
      cameraDistance: 10000,
      mapType: mk.Map.MapTypes.Standard,
      showsCompass: mk.FeatureVisibility.Hidden,
      showsMapTypeControl: false,
      isZoomEnabled: true,
      isScrollEnabled: true,
    });
    mapRef.current = map;

    if (tracking.pickupLat && tracking.pickupLng) {
      const pickup = new mk.MarkerAnnotation(
        new mk.Coordinate(tracking.pickupLat, tracking.pickupLng),
        { title: "Ophalen", color: "#34C759", glyphText: "A", glyphColor: "#fff" }
      );
      map.addAnnotation(pickup);
    }

    if (tracking.dropoffLat && tracking.dropoffLng) {
      const dropoff = new mk.MarkerAnnotation(
        new mk.Coordinate(tracking.dropoffLat, tracking.dropoffLng),
        { title: "Afzetten", color: "#FF9500", glyphText: "B", glyphColor: "#fff" }
      );
      map.addAnnotation(dropoff);
    }

    if (tracking.driverLat && tracking.driverLng) {
      const coord = new mk.Coordinate(tracking.driverLat, tracking.driverLng);
      const driver = createDriverAnnotation(mk, coord);
      driverAnnotationRef.current = driver;
      map.addAnnotation(driver);
    }

    fitAllAnnotations(map);
  }

  // Update driver position in real-time
  useEffect(() => {
    if (!mapRef.current || !tracking.driverLat || !tracking.driverLng) return;
    const mk = (window as any).mapkit;
    if (!mk) return;

    const map = mapRef.current;
    const newCoord = new mk.Coordinate(tracking.driverLat, tracking.driverLng);

    if (driverAnnotationRef.current) {
      map.removeAnnotation(driverAnnotationRef.current);
    }

    const driver = createDriverAnnotation(mk, newCoord);
    driverAnnotationRef.current = driver;
    map.addAnnotation(driver);
  }, [tracking.driverLat, tracking.driverLng, tracking.driverName]);

  function fitAllAnnotations(map: any) {
    const mk = (window as any).mapkit;
    const coords: any[] = [];
    if (tracking.pickupLat && tracking.pickupLng) coords.push(new mk.Coordinate(tracking.pickupLat, tracking.pickupLng));
    if (tracking.dropoffLat && tracking.dropoffLng) coords.push(new mk.Coordinate(tracking.dropoffLat, tracking.dropoffLng));
    if (tracking.driverLat && tracking.driverLng) coords.push(new mk.Coordinate(tracking.driverLat, tracking.driverLng));

    if (coords.length >= 2) {
      const region = new mk.BoundingRegion(
        Math.max(...coords.map((c: any) => c.latitude)),
        Math.max(...coords.map((c: any) => c.longitude)),
        Math.min(...coords.map((c: any) => c.latitude)),
        Math.min(...coords.map((c: any) => c.longitude))
      ).toCoordinateRegion();
      map.setRegionAnimated(region, true);
    }
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.destroy();
        mapRef.current = null;
        driverAnnotationRef.current = null;
        initRef.current = false;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ height, width: "100%", minHeight: "200px" }}
    />
  );
}
