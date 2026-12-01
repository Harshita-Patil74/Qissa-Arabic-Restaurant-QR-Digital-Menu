import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const RESTAURANT = {
  name: 'Qissa Arabic Restaurant',
  address: 'Shop 12-14, Gourmet Galleria, Main Boulevard',
  lat: 12.9716,
  lng: 77.5946,
  zoom: 15,
};

const pinIcon = L.divIcon({
  className: 'custom-div-icon',
  html: `
    <svg width="36" height="48" viewBox="0 0 36 48" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 6c-6.6 0-12 5.4-12 12a12 12 0 0 0 4 9.4L18 46l6-18.6a12 12 0 0 0 4-9.4c0-6.6-5.4-12-12-12z" fill="#d99d26"/>
      <circle cx="18" cy="18" r="5" fill="#171311"/>
    </svg>
  `,
  iconSize: [36, 48],
  iconAnchor: [18, 48],
  popupAnchor: [0, -40],
});

const ScrollWheelHandler = () => {
  const map = useMap();
  const [wheelZoomEnabled, setWheelZoomEnabled] = useState(false);

  useEffect(() => {
    map.scrollWheelZoom.disable();
    setWheelZoomEnabled(false);
  }, [map]);

  const handleClick = () => {
    if (!wheelZoomEnabled) {
      map.scrollWheelZoom.enable();
      setWheelZoomEnabled(true);
    }
  };

  const handleMouseLeave = () => {
    if (wheelZoomEnabled) {
      map.scrollWheelZoom.disable();
      setWheelZoomEnabled(false);
    }
  };

  return null;
};

export const FooterMap = () => {
  const mapRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      if (mapRef.current) {
        mapRef.current.invalidateSize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <section
      id="contact"
      aria-label="Map showing the location of Qissa Arabic Restaurant"
      className="relative w-full"
      style={{
        zIndex: 0,
        isolation: 'isolate',
      }}
    >
      <MapContainer
        center={[RESTAURANT.lat, RESTAURANT.lng]}
        zoom={RESTAURANT.zoom}
        scrollWheelZoom={false}
        dragging={!L.Browser.mobile}
        tap={false}
        ref={mapRef}
        style={{
          width: '100%',
          borderRadius: '24px',
          overflow: 'hidden',
          border: '1px solid rgba(217,157,38,.25)',
          boxShadow:
            '0 0 40px rgba(217,157,38,.22), 0 12px 40px rgba(0,0,0,.4)',
        }}
        className="leaflet-container h-[240px] sm:h-[280px] lg:h-[380px] w-full"
      >
        <TileLayer
          attribution='Leaflet | © OpenStreetMap'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker
          position={[RESTAURANT.lat, RESTAURANT.lng]}
          icon={pinIcon}
          title={`${RESTAURANT.name} - ${RESTAURANT.address}`}
        >
          <Popup>
            <div style={{ color: '#f1ede4', backgroundColor: '#171311' }}>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{RESTAURANT.name}</div>
              <div style={{ marginBottom: '8px' }}>{RESTAURANT.address}</div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${RESTAURANT.lat},${RESTAURANT.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#d99d26', textDecoration: 'underline', fontSize: '14px' }}
              >
                Get directions
              </a>
            </div>
          </Popup>
        </Marker>
        <ScrollWheelHandler />
      </MapContainer>
    </section>
  );
};
