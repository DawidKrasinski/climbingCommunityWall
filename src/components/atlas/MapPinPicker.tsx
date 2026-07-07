import { GoogleMapView } from './GoogleMapView';

interface MapPinPickerProps {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
  defaultCenter?: { lat: number; lng: number };
}

/** Tap map to place a rock pin (required for atlas). */
export function MapPinPicker({ lat, lng, onChange, defaultCenter = { lat: 50.06, lng: 19.94 } }: MapPinPickerProps) {
  const center = lat != null && lng != null ? { lat, lng } : defaultCenter;
  const markers =
    lat != null && lng != null
      ? [{ id: 'pin', lat, lng, label: 'Skała' }]
      : [];

  return (
    <div className="rounded-xl overflow-hidden border border-border h-52">
      <GoogleMapView
        center={center}
        zoom={lat != null ? 14 : 6}
        markers={markers}
        pickMode
        onMapClick={onChange}
        className="h-full"
      />
    </div>
  );
}
