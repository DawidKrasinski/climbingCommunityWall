import { useEffect, useRef, useState } from 'react';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  onClick?: () => void;
}

interface GoogleMapViewProps {
  center: { lat: number; lng: number };
  zoom?: number;
  markers?: MapMarker[];
  className?: string;
  onMapClick?: (lat: number, lng: number) => void;
  pickMode?: boolean;
}

/** Google Maps when VITE_GOOGLE_MAPS_API_KEY is set; stylized fallback otherwise. */
export function GoogleMapView({
  center,
  zoom = 8,
  markers = [],
  className = '',
  onMapClick,
  pickMode = false,
}: GoogleMapViewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GMap | null>(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!apiKey || !ref.current) return;
    const id = 'google-maps-script';
    const init = () => {
      const g = (window as unknown as { google?: GMap }).google;
      if (!ref.current || !g?.maps) return;
      const map = new g.maps.Map(ref.current, {
        center,
        zoom,
        disableDefaultUI: true,
        zoomControl: true,
        clickableIcons: false,
      });
      mapRef.current = map;
      markers.forEach((m) => {
        const marker = new g.maps.Marker({ map, position: { lat: m.lat, lng: m.lng }, title: m.label });
        if (m.onClick) marker.addListener('click', m.onClick);
      });
      if (onMapClick) {
        map.addListener('click', (e: { latLng: { lat: () => number; lng: () => number } }) => {
          onMapClick(e.latLng.lat(), e.latLng.lng());
        });
      }
      setReady(true);
    };
    if (document.getElementById(id)) {
      init();
      return;
    }
    const s = document.createElement('script');
    s.id = id;
    s.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}`;
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }, [apiKey, center.lat, center.lng, zoom, markers, onMapClick]);

  if (!apiKey) {
    return (
      <div className={`relative bg-[#0c1520] ${className}`}>
        <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground p-4 text-center">
          Dodaj VITE_GOOGLE_MAPS_API_KEY do .env.local
        </div>
        {markers.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={m.onClick}
            className="absolute px-2 py-1 rounded-lg text-[11px] font-bold bg-card border border-border"
            style={{
              top: `${50 - (m.lat - center.lat) * 80}%`,
              left: `${50 + (m.lng - center.lng) * 80}%`,
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {pickMode && (
        <div className="absolute top-2 left-2 right-2 z-10 rounded-lg bg-card/95 border border-border px-3 py-2 text-xs text-muted-foreground">
          Kliknij mapę, aby ustawić pin skały
        </div>
      )}
      <div ref={ref} className={`w-full h-full min-h-[220px] ${ready ? '' : 'bg-muted'}`} />
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GMap = any;
