import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { formatPrice } from '../utils/format.js';

const markerIcon = L.divIcon({
  className: 'spot-marker',
  html: '<span class="spot-marker-dot"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -14],
});

function FrameMap({ spaces, focus }) {
  const map = useMap();

  useEffect(() => {
    if (focus?.lat !== undefined && focus?.lng !== undefined) {
      map.flyTo([focus.lat, focus.lng], focus.zoom || 12, { duration: 0.6 });
      return;
    }

    const points = spaces
      .map((space) => space.location?.coordinates)
      .filter((coords) => Array.isArray(coords) && coords.length === 2)
      .map(([lng, lat]) => [lat, lng]);

    if (points.length === 1) {
      map.setView(points[0], 14);
    } else if (points.length > 1) {
      map.fitBounds(points, { padding: [36, 36] });
    }
  }, [spaces, focus, map]);

  return null;
}

function PickHandler({ onPick }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function MapView({ spaces = [], focus = null, onPick = null }) {
  // Wait until after mount so StrictMode's double render does not init Leaflet twice.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="map-frame" />;
  }

  return (
    <div className="map-frame">
      <MapContainer
        center={[42.5, 12.5]}
        zoom={5}
        scrollWheelZoom
        className="map-canvas"
      >
        {/* Esri's public dark canvas. The path is {z}/{y}/{x}, not the usual {z}/{x}/{y}. */}
        <TileLayer
          attribution="&copy; Esri, HERE, Garmin, OSM contributors"
          url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        />
        <FrameMap spaces={spaces} focus={focus} />
        {onPick ? <PickHandler onPick={onPick} /> : null}
        {spaces.map((space) => {
          const coords = space.location?.coordinates;
          if (!coords) return null;
          const [lng, lat] = coords;
          return (
            <Marker key={space._id || `${lat}-${lng}`} position={[lat, lng]} icon={markerIcon}>
              <Popup>
                <div className="map-popup">
                  <strong>{space.title}</strong>
                  {space.pricePerHour ? <span>{formatPrice(space.pricePerHour)} / hour</span> : null}
                  {space._id ? <Link to={`/spaces/${space._id}`}>View space</Link> : <span>Selected pin</span>}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
