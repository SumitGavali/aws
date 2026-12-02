import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Map as MapIcon, ArrowRight } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import AppTileLayer from '../map/AppTileLayer';
import { getCategoryMeta } from '../../config/domain';

const PREVIEW_LOCATIONS = [
  { id: 'aundh-pothole', name: 'Aundh', lat: 18.558, lon: 73.807, type: 'pothole' },
  { id: 'viman-light', name: 'Viman Nagar', lat: 18.567, lon: 73.914, type: 'streetlight' },
  { id: 'hinj-drain', name: 'Hinjawadi', lat: 18.591, lon: 73.738, type: 'drain_blockage' },
  { id: 'kothrud-water', name: 'Kothrud', lat: 18.507, lon: 73.807, type: 'water_leak' },
  { id: 'katraj-road', name: 'Katraj', lat: 18.448, lon: 73.858, type: 'road_damage' },
];

export default function SidebarMapPreview() {
  const navigate = useNavigate();
  const mapContainerRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstance) return;

    try {
      const map = L.map(mapContainerRef.current, {
        center: [18.5204, 73.8567],
        zoom: 11,
        zoomControl: false,
        attributionControl: false,
        dragging: false,
        scrollWheelZoom: false,
        doubleClickZoom: false,
        touchZoom: false,
        boxZoom: false,
        keyboard: false,
      });

      PREVIEW_LOCATIONS.forEach((loc) => {
        const meta = getCategoryMeta(loc.type);
        const customIcon = L.divIcon({
          html: `<div style="width:26px;height:26px;background:var(--card, #FFFFFF);border:2px solid ${meta.color};border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,0.22);">${meta.icon}</div>`,
          className: 'citizen-preview-custom-icon',
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });

        L.marker([loc.lat, loc.lon], { icon: customIcon }).addTo(map);
      });

      setMapInstance(map);
    } catch (e) {
      console.warn('[MAP_PREVIEW] Leaflet init fallback:', e);
    }

    return () => {
      if (mapInstance) {
        mapInstance.remove();
        setMapInstance(null);
      }
    };
  }, []);

  return (
    <section className="citizen-sidebar-card" aria-label="City Map preview">
      <div className="citizen-sidebar-map-header">
        <span className="citizen-section-title" style={{ whiteSpace: 'nowrap' }}>
          <MapIcon size={15} strokeWidth={2.2} style={{ color: 'var(--primary)' }} aria-hidden="true" />
          City Issue Map
        </span>

        <Link to="/citizen/map" className="citizen-section-link" style={{ whiteSpace: 'nowrap' }}>
          <span>View full map</span>
          <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>

      <div
        className="citizen-map-preview-wrap"
        role="button"
        tabIndex={0}
        onClick={() => navigate('/citizen/map')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate('/citizen/map');
          }
        }}
        aria-label="Interactive map preview. Click to open full city map."
      >
        <div ref={mapContainerRef} className="citizen-map-leaflet-container">
          {mapInstance && <AppTileLayer map={mapInstance} tileType="map" />}
        </div>

        <div className="citizen-map-label" style={{ top: '34%', left: '16%' }}>Hinjawadi</div>
        <div className="citizen-map-label" style={{ top: '24%', left: '46%' }}>Aundh</div>
        <div className="citizen-map-label" style={{ top: '15%', left: '72%' }}>Viman Nagar</div>
        <div className="citizen-map-label" style={{ top: '56%', left: '38%' }}>Kothrud</div>
        <div className="citizen-map-label" style={{ top: '68%', left: '62%' }}>Katraj</div>
      </div>
    </section>
  );
}
