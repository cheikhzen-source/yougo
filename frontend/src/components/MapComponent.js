import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom car icon
const carIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg width="40" height="40" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="18" fill="#FFC107" stroke="#1A1A1A" stroke-width="2"/>
      <path d="M12 18 L16 14 L24 14 L28 18 L28 26 L26 26 L26 24 L14 24 L14 26 L12 26 Z" fill="#1A1A1A"/>
      <circle cx="16" cy="26" r="2" fill="#1A1A1A"/>
      <circle cx="24" cy="26" r="2" fill="#1A1A1A"/>
      <rect x="16" y="16" width="8" height="4" fill="white" opacity="0.5"/>
    </svg>
  `),
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -20],
});

// Custom destination pin icon
const pinIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0 C7.163 0 0 7.163 0 16 C0 28 16 40 16 40 S32 28 32 16 C32 7.163 24.837 0 16 0 Z" fill="#00C853"/>
      <circle cx="16" cy="16" r="6" fill="white"/>
    </svg>
  `),
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  popupAnchor: [0, -40],
});

// Pickup pin icon
const pickupIcon = new L.Icon({
  iconUrl: 'data:image/svg+xml;base64,' + btoa(`
    <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0 C7.163 0 0 7.163 0 16 C0 28 16 40 16 40 S32 28 32 16 C32 7.163 24.837 0 16 0 Z" fill="#3B82F6"/>
      <circle cx="16" cy="16" r="6" fill="white"/>
    </svg>
  `),
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  popupAnchor: [0, -40],
});

// Component to auto-center map
const AutoCenter = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || map.getZoom());
    }
  }, [center, zoom, map]);
  return null;
};

const MapComponent = ({
  center,
  zoom = 13,
  markers = [],
  route = null,
  pickup = null,
  dropoff = null,
  currentLocation = null,
  className = '',
}) => {
  const mapRef = useRef();

  return (
    <div className={`map-container ${className}`} data-testid="map-container">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        <AutoCenter center={center} zoom={zoom} />

        {/* Pickup marker */}
        {pickup && (
          <Marker position={[pickup.lat, pickup.lng]} icon={pickupIcon}>
            <Popup>
              <strong>Point de départ</strong>
              {pickup.address && <p className="text-sm">{pickup.address}</p>}
            </Popup>
          </Marker>
        )}

        {/* Dropoff marker */}
        {dropoff && (
          <Marker position={[dropoff.lat, dropoff.lng]} icon={pinIcon}>
            <Popup>
              <strong>Destination</strong>
              {dropoff.address && <p className="text-sm">{dropoff.address}</p>}
            </Popup>
          </Marker>
        )}

        {/* Current location (car) */}
        {currentLocation && (
          <Marker
            position={[currentLocation.lat, currentLocation.lng]}
            icon={carIcon}
          >
            <Popup>
              <strong>Chauffeur</strong>
            </Popup>
          </Marker>
        )}

        {/* Generic markers */}
        {markers.map((marker, index) => (
          <Marker
            key={index}
            position={[marker.lat, marker.lng]}
            icon={marker.icon || undefined}
          >
            {marker.popup && <Popup>{marker.popup}</Popup>}
          </Marker>
        ))}

        {/* Route line */}
        {route && route.length > 0 && (
          <Polyline
            positions={route.map((point) => [point.lat, point.lng])}
            color="#3B82F6"
            weight={4}
            opacity={0.7}
          />
        )}
      </MapContainer>
    </div>
  );
};

export default MapComponent;