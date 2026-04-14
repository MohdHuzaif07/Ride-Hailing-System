import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons broken by webpack/vite
let L;
async function getLeaflet() {
  if (L) return L;
  L = (await import('leaflet')).default;

  // Fix broken default icons
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  });
  return L;
}

// Custom colored circle marker
function makeIcon(leaflet, color = '#3b82f6') {
  return leaflet.divIcon({
    html: `<div style="
      width:16px;height:16px;
      background:${color};
      border:2.5px solid #fff;
      border-radius:50%;
      box-shadow:0 0 6px 2px ${color}55;
    "></div>`,
    className: '',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

// Car icon for driver
function makeCarIcon(leaflet) {
  return leaflet.divIcon({
    html: `<div style="font-size:24px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.5))">🚗</div>`,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

/**
 * GoogleMapWrapper (now powered by Leaflet + OpenStreetMap — no API key needed)
 *
 * Props:
 *   center        { lat, lng }
 *   zoom          number
 *   markers       [{ lat, lng, color, title }]
 *   driverMarker  { lat, lng } | null
 *   onMapClick    (latLng) => void
 *   className     string
 */
export default function GoogleMapWrapper({
  center = { lat: 12.9716, lng: 77.5946 },
  zoom = 13,
  markers = [],
  driverMarker = null,
  onMapClick = null,
  className = 'w-full h-full',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRefs = useRef([]);
  const driverMarkerRef = useRef(null);
  const leafletRef = useRef(null);
  const initializedRef = useRef(false);
  // Always keep latest onMapClick — fixes stale closure bug
  const onMapClickRef = useRef(onMapClick);
  useEffect(() => { onMapClickRef.current = onMapClick; }, [onMapClick]);

  // Initialize map
  useEffect(() => {
    if (initializedRef.current || !containerRef.current) return;
    initializedRef.current = true;

    getLeaflet().then((L) => {
      leafletRef.current = L;

      const map = L.map(containerRef.current, {
        center: [center.lat, center.lng],
        zoom,
        zoomControl: true,
        attributionControl: true,
      });

      // Dark-style tile layer (CartoDB Dark Matter)
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      // Always use ref so we get latest onMapClick even after step changes
      map.on('click', (e) => {
        if (onMapClickRef.current) {
          onMapClickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
        }
      });

      mapRef.current = map;

      // Render initial markers
      renderMarkers(L, map, markers);
      if (driverMarker) renderDriverMarker(L, map, driverMarker);
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        initializedRef.current = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update center
  useEffect(() => {
    if (!mapRef.current) return;
    mapRef.current.setView([center.lat, center.lng]);
  }, [center.lat, center.lng]);

  // Update regular markers
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    renderMarkers(L, map, markers);
  }, [markers]);

  // Update driver marker
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map || !driverMarker) return;
    renderDriverMarker(L, map, driverMarker);
  }, [driverMarker]);

  function renderMarkers(L, map, markerList) {
    markerRefs.current.forEach((m) => m.remove());
    markerRefs.current = [];

    markerList.forEach(({ lat, lng, color = '#3b82f6', title = '' }) => {
      if (!lat || !lng) return;
      const m = L.marker([lat, lng], { icon: makeIcon(L, color), title })
        .addTo(map);
      if (title) m.bindTooltip(title, { permanent: false, direction: 'top' });
      markerRefs.current.push(m);
    });
  }

  function renderDriverMarker(L, map, pos) {
    if (!pos?.lat || !pos?.lng) return;
    if (driverMarkerRef.current) {
      driverMarkerRef.current.setLatLng([pos.lat, pos.lng]);
    } else {
      driverMarkerRef.current = L.marker([pos.lat, pos.lng], {
        icon: makeCarIcon(L),
        title: 'Driver',
        zIndexOffset: 1000,
      }).addTo(map);
    }
  }

  return (
    <div className={`relative ${className}`}>
      <div ref={containerRef} style={{ width: '100%', height: '100%', borderRadius: '12px' }} />
    </div>
  );
}
