import { MapContainer, TileLayer, CircleMarker, Polyline, Popup } from 'react-leaflet';
import type { Reading } from './types';

export default function Map2D({ history, latest }: { history: Reading[]; latest: Reading | null }) {
  const center: [number, number] = latest ? [latest.drone.lat, latest.drone.lon] : [45.0, 10.0];
  const trail = history.map((r) => [r.drone.lat, r.drone.lon] as [number, number]);
  return (
    <MapContainer center={center} zoom={15} className="h-full w-full rounded-lg" scrollWheelZoom>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
      <Polyline positions={trail} pathOptions={{ color: '#22d3ee', weight: 2 }} />
      {latest && (
        <CircleMarker center={center} radius={8} pathOptions={{ color: '#22d3ee', fillOpacity: 0.9 }}>
          <Popup>Drone ({latest.source === 'cloud' ? 'cloud' : 'SIMULATED'})</Popup>
        </CircleMarker>
      )}
      {latest?.analysis.hotspot && latest.analysis.hotspot_center && (
        <CircleMarker center={latest.analysis.hotspot_center} radius={18} pathOptions={{ color: '#ef4444', fillOpacity: 0.35 }}>
          <Popup>Hotspot (heuristic detection)</Popup>
        </CircleMarker>
      )}
    </MapContainer>
  );
}
