import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { renderToString } from 'react-dom/server';
import { useLocation } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import {
  MapPin,
  Search,
  Compass,
  AlertTriangle,
  HeartPulse,
  Home,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  List,
  Map as MapIcon,
  RotateCcw,
  Clock,
  Info,
  Package,
  Truck,
  Layers,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Button,
  Card,
  GlobalStatRow,
  ErrorBoundary,
} from '../components/ui';
import {
  CATEGORY_LIST,
  FEATURE_FLAGS,
  STATUS_LABELS,
  SEVERITY_LABELS,
  SEVERITY_COLORS,
  getCategoryMeta,
  getCategoryLabel,
  getSeverityLabel,
  normalizeCategoryKey,
  isSlaBreached,
} from '../config/domain';

import MapLegend from '../components/map/MapLegend';
import IncidentCard from '../components/map/IncidentCard';
import DetailPanel from '../components/map/DetailPanel';
import AppTileLayer from '../components/map/AppTileLayer';
import AssignTeamModal from '../components/admin/AssignTeamModal';

function haversineKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return null;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

const DEMO_PUNE_CREWS = [
  { id: 901, name: 'Road & Civil Crew Alpha', approx_latitude: 18.5284, approx_longitude: 73.8465, status: 'busy', ward: 'Shivajinagar', isDemo: true },
  { id: 902, name: 'Electrical & Lighting Bravo', approx_latitude: 18.5520, approx_longitude: 73.8010, status: 'busy', ward: 'Aundh', isDemo: true },
  { id: 903, name: 'Sanitation & Drainage Charlie', approx_latitude: 18.5080, approx_longitude: 73.8290, status: 'available', ward: 'Kothrud', isDemo: true },
];

const DEMO_PUNE_DEPOTS = [
  { id: 801, type: 'relief_supply', name: 'Kothrud Supply Depot', latitude: 18.5020, longitude: 73.8150, capacity: 500, available: true, isDemo: true },
  { id: 802, type: 'relief_supply', name: 'Baner Maintenance Yard', latitude: 18.5590, longitude: 73.7860, capacity: 250, available: true, isDemo: true },
];

const ITEMS_PER_PAGE = 6;

export default function LiveMap({ adminMode: propAdminMode }) {
  const { user } = useAuth();
  const location = useLocation();
  const toast = useToast();

  const showLegacyLayers = FEATURE_FLAGS.ENABLE_LEGACY_DISASTER_LAYERS;

  const isAdminMode = propAdminMode !== undefined
    ? propAdminMode
    : (location.pathname.startsWith('/admin') || (user?.role === 'admin' && location.pathname.includes('/admin')));

  const [publicData, setPublicData] = useState({
    incidents: [],
    places: [],
    affected_zones: [],
    teams: [],
  });
  const [myIncidents, setMyIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(1);

  const [tileType, setTileType] = useState('map');

  const [layers, setLayers] = useState({
    incidents: true,
    shelters: showLegacyLayers,
    hospitals: showLegacyLayers,
    teams: true,
    supplies: showLegacyLayers,
    zones: showLegacyLayers,
  });
  const [showLegend, setShowLegend] = useState(true);
  const [showLayersDropdown, setShowLayersDropdown] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);
  const [selectedType, setSelectedType] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locating, setLocating] = useState(false);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignIncidentId, setAssignIncidentId] = useState(null);
  const [assignIncidentCode, setAssignIncidentCode] = useState(null);

  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('map');

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);
  const clusterGroupRef = useRef(null);
  const zonesGroupRef = useRef(null);
  const markersByItemKeyRef = useRef(new Map());

  const isUsingDemoTeams = useMemo(() => {
    return (!isAdminMode && (!publicData.teams || publicData.teams.length === 0));
  }, [publicData.teams, isAdminMode]);

  const activeTeams = useMemo(() => {
    if (publicData.teams && publicData.teams.length > 0) return publicData.teams;
    return isAdminMode ? [] : DEMO_PUNE_CREWS;
  }, [publicData.teams, isAdminMode]);

  const activePlaces = useMemo(() => {
    if (!showLegacyLayers) return [];
    const list = [...(publicData.places || [])];
    if (!isAdminMode) {
      const hasSupply = list.some((p) => p.type === 'relief_supply');
      if (!hasSupply) {
        list.push(...DEMO_PUNE_DEPOTS);
      }
    }
    return list;
  }, [publicData.places, isAdminMode, showLegacyLayers]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (isAdminMode) {
        const params = new URLSearchParams();
        if (selectedCategory) params.set('category', selectedCategory);
        if (selectedPriority) params.set('priority', selectedPriority);
        if (selectedStatus) params.set('status', selectedStatus);

        const qs = params.toString();
        const res = await api.get(`/admin/map${qs ? '?' + qs : ''}`);

        setPublicData({
          incidents: Array.isArray(res?.incidents) ? res.incidents : [],
          unlocated_incidents: Array.isArray(res?.unlocated_incidents) ? res.unlocated_incidents : [],
          places: Array.isArray(res?.places) ? res.places : [],
          affected_zones: Array.isArray(res?.affected_zones) ? res.affected_zones : [],
          teams: Array.isArray(res?.response_teams) ? res.response_teams : [],
        });
        setMyIncidents([]);
      } else {
        const pubRes = await api.get('/map/public');
        setPublicData({
          incidents: Array.isArray(pubRes?.incidents) ? pubRes.incidents : [],
          places: Array.isArray(pubRes?.places) ? pubRes.places : [],
          affected_zones: Array.isArray(pubRes?.affected_zones) ? pubRes.affected_zones : [],
          teams: Array.isArray(pubRes?.teams) ? pubRes.teams : [],
        });

        if (user) {
          try {
            const mineRes = await api.get('/incidents/mine');
            const list = Array.isArray(mineRes) ? mineRes : mineRes?.items || [];
            setMyIncidents(list);
          } catch (e) {
            console.warn('[MAP] Could not fetch user own incidents:', e);
            setMyIncidents([]);
          }
        }
      }

      const now = new Date();
      setLastUpdated(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err) {
      console.error('[MAP] Error loading map data:', err);
      setError(err.message || 'Failed to load city map data.');
      toast.error(err.message || 'Failed to load city map data.');
    } finally {
      setLoading(false);
    }
  }, [isAdminMode, selectedCategory, selectedPriority, selectedStatus, user, toast]);

  useEffect(() => {
    fetchData();
    const pollInterval = setInterval(fetchData, 30000);
    return () => clearInterval(pollInterval);
  }, [fetchData]);

  const myIncidentIds = useMemo(() => new Set((myIncidents || []).map((i) => i.id)), [myIncidents]);

  const allIncidents = useMemo(() => {
    if (isAdminMode) {
      return (publicData?.incidents || []).map((inc) => {
        const lat = typeof inc.latitude === 'number' ? inc.latitude : parseFloat(inc.latitude);
        const lon = typeof inc.longitude === 'number' ? inc.longitude : parseFloat(inc.longitude);
        const catLabel = getCategoryLabel(inc.category, inc.category_label);
        return {
          ...inc,
          isOwn: false,
          displayLat: !isNaN(lat) ? lat : null,
          displayLon: !isNaN(lon) ? lon : null,
          displayArea: inc.address || inc.location_text || 'Exact Coordinates',
          headline: inc.description || `${catLabel} issue`,
        };
      });
    }

    const list = [];
    (myIncidents || []).forEach((inc) => {
      const lat = typeof inc.latitude === 'number' ? inc.latitude : parseFloat(inc.latitude);
      const lon = typeof inc.longitude === 'number' ? inc.longitude : parseFloat(inc.longitude);
      const catLabel = getCategoryLabel(inc.category, inc.category_label);
      list.push({
        ...inc,
        isOwn: true,
        displayLat: !isNaN(lat) ? lat : null,
        displayLon: !isNaN(lon) ? lon : null,
        displayArea: inc.location_text || inc.address || 'Reported Location',
        headline: inc.title || inc.description || `${catLabel} issue`,
      });
    });

    (publicData?.incidents || []).forEach((inc) => {
      if (!myIncidentIds.has(inc.id)) {
        const lat = typeof inc.approx_latitude === 'number' ? inc.approx_latitude : parseFloat(inc.approx_latitude);
        const lon = typeof inc.approx_longitude === 'number' ? inc.approx_longitude : parseFloat(inc.approx_longitude);
        const catLabel = getCategoryLabel(inc.category, inc.category_label);
        list.push({
          ...inc,
          isOwn: false,
          displayLat: !isNaN(lat) ? lat : null,
          displayLon: !isNaN(lon) ? lon : null,
          displayArea: inc.general_area || 'Pune Metro Area',
          headline: `${catLabel} reported`,
        });
      }
    });

    return list;
  }, [isAdminMode, publicData?.incidents, myIncidents, myIncidentIds]);

  const filteredIncidents = useMemo(() => {
    return allIncidents.filter((item) => {
      if (selectedCategory && normalizeCategoryKey(item.category) !== selectedCategory) return false;
      if (selectedPriority && (item.priority || '').toLowerCase() !== selectedPriority) return false;
      if (selectedStatus && (item.status || '').toLowerCase() !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const code = (item.public_code || '').toLowerCase();
        const area = (item.displayArea || '').toLowerCase();
        const cat = getCategoryLabel(item.category, item.category_label).toLowerCase();
        const title = (item.headline || '').toLowerCase();
        const desc = (item.description || '').toLowerCase();
        if (!code.includes(q) && !area.includes(q) && !cat.includes(q) && !title.includes(q) && !desc.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [allIncidents, selectedCategory, selectedPriority, selectedStatus, searchQuery]);

  const unlocatedIncidents = useMemo(() => {
    if (!isAdminMode) return [];
    return filteredIncidents.filter((item) => item.displayLat == null || item.displayLon == null);
  }, [isAdminMode, filteredIncidents]);

  const totalPages = Math.max(1, Math.ceil(filteredIncidents.length / ITEMS_PER_PAGE));
  const paginatedIncidents = useMemo(() => {
    const offset = (page - 1) * ITEMS_PER_PAGE;
    return filteredIncidents.slice(offset, offset + ITEMS_PER_PAGE);
  }, [filteredIncidents, page]);

  useEffect(() => {
    if (!selectedItem && filteredIncidents.length > 0) {
      setSelectedItem(filteredIncidents[0]);
      setSelectedType(filteredIncidents[0].isOwn ? 'own' : 'public');
    }
  }, [filteredIncidents, selectedItem]);

  const referenceCoords = useMemo(() => {
    if (selectedItem?.displayLat != null && selectedItem?.displayLon != null) {
      return { lat: selectedItem.displayLat, lon: selectedItem.displayLon };
    }
    if (selectedItem?.latitude != null && selectedItem?.longitude != null) {
      return { lat: selectedItem.latitude, lon: selectedItem.longitude };
    }
    if (userLocation) return userLocation;
    return { lat: 18.5204, lon: 73.8567 };
  }, [selectedItem, userLocation]);

  const nearbyResources5km = useMemo(() => {
    if (!referenceCoords) return [];
    const pool = [
      ...(showLegacyLayers ? activePlaces.map((p) => ({ ...p, kind: 'place' })) : []),
      ...activeTeams.map((t) => ({
        ...t,
        type: 'team',
        latitude: t.latitude != null ? t.latitude : t.approx_latitude,
        longitude: t.longitude != null ? t.longitude : t.approx_longitude,
        kind: 'team',
      })),
    ];

    const withDist = pool
      .map((item) => {
        const dist = haversineKm(
          referenceCoords.lat,
          referenceCoords.lon,
          item.latitude,
          item.longitude
        );
        return { ...item, distance_km: dist };
      })
      .filter((item) => item.distance_km != null);

    withDist.sort((a, b) => a.distance_km - b.distance_km);

    const within5 = withDist.filter((p) => p.distance_km <= 5.0);
    if (within5.length > 0) return within5.slice(0, 5);
    return withDist.slice(0, 3);
  }, [referenceCoords, activePlaces, activeTeams, showLegacyLayers]);

  const incidentDistanceKm = useMemo(() => {
    if (!userLocation || !selectedItem) return null;
    const targetLat = selectedItem.displayLat ?? selectedItem.latitude;
    const targetLon = selectedItem.displayLon ?? selectedItem.longitude;
    if (targetLat == null || targetLon == null) return null;
    return haversineKm(userLocation.lat, userLocation.lon, targetLat, targetLon);
  }, [userLocation, selectedItem]);

  // ── Initialize Leaflet Map ────────────────────────────────────
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id;
    }

    try {
      const map = L.map(mapContainerRef.current, {
        center: [18.5204, 73.8567],
        zoom: 12,
        minZoom: 10,
        maxZoom: 18,
        zoomControl: false,
        attributionControl: true,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);
      L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);

      zonesGroupRef.current = L.layerGroup().addTo(map);

      const clusterGroup = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 38,
        spiderfyOnMaxZoom: true,
        disableClusteringAtZoom: 16,
        iconCreateFunction: (cluster) => {
          const count = cluster.getChildCount();
          return L.divIcon({
            html: `<div class="custom-cluster-badge"><span>${count}</span></div>`,
            className: 'custom-cluster-icon',
            iconSize: [36, 36],
            iconAnchor: [18, 18],
          });
        },
      });
      map.addLayer(clusterGroup);
      clusterGroupRef.current = clusterGroup;

      mapInstanceRef.current = map;
      setMapInstance(map);

      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 100);
    } catch (err) {
      console.error('[LEAFLET_INIT_ERROR]', err);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        setMapInstance(null);
      }
    };
  }, []);

  // ── Legacy Affected Zones (Gated behind feature flag) ─────────
  useEffect(() => {
    if (!mapInstanceRef.current || !zonesGroupRef.current) return;
    zonesGroupRef.current.clearLayers();

    if (!showLegacyLayers || !layers.zones) return;

    (publicData?.affected_zones || []).forEach((zone) => {
      const zLat = typeof zone.center_latitude === 'number' ? zone.center_latitude : parseFloat(zone.center_latitude);
      const zLon = typeof zone.center_longitude === 'number' ? zone.center_longitude : parseFloat(zone.center_longitude);
      if (isNaN(zLat) || isNaN(zLon) || zLat == null || zLon == null) return;

      const circle = L.circle([zLat, zLon], {
        radius: zone.radius_meters || 1600,
        color: '#DC2626',
        fillColor: '#DC2626',
        fillOpacity: 0.12,
        weight: 2,
        dashArray: '6, 6',
      });

      circle.bindPopup(`
        <div class="zone-popup-card">
          <span class="zone-popup-title">${zone.name}</span>
          <span class="zone-popup-desc">${zone.description || ''}</span>
        </div>
      `, { className: 'custom-dark-popup' });

      zonesGroupRef.current.addLayer(circle);
    });
  }, [publicData?.affected_zones, layers.zones, showLegacyLayers]);

  // ── Render Markers with Clustering ────────────────────────────
  useEffect(() => {
    if (!mapInstanceRef.current || !clusterGroupRef.current) return;
    clusterGroupRef.current.clearLayers();
    markersByItemKeyRef.current.clear();

    if (layers.incidents) {
      filteredIncidents.forEach((inc) => {
        const isOwn = inc.isOwn;
        const lat = inc.displayLat;
        const lon = inc.displayLon;
        if (lat == null || lon == null || isNaN(lat) || isNaN(lon)) {
          return;
        }

        const isSelected = selectedItem?.id === inc.id;
        const isCritical = inc.priority === 'critical';
        const breached = isSlaBreached(inc);

        const prioKey = (inc.priority || 'pending').toLowerCase();
        const prioColor = SEVERITY_COLORS[prioKey] || SEVERITY_COLORS.pending;
        const catMeta = getCategoryMeta(inc.category);
        const CatIcon = catMeta.iconComponent;
        const markerColor = breached ? '#DC2626' : (isAdminMode ? prioColor : catMeta.color);

        const svgIconStr = renderToString(
          <CatIcon size={18} strokeWidth={2.2} color={markerColor} />
        );

        const htmlContent = `
          <div class="custom-navy-marker ${isCritical ? 'is-critical-glow' : ''} ${breached ? 'is-sla-breached' : ''} ${isSelected ? 'is-marker-selected' : ''}" style="--marker-border-color: ${markerColor};">
            ${isOwn ? '<span class="marker-own-star">★</span>' : ''}
            ${svgIconStr}
          </div>
        `;

        const icon = L.divIcon({
          className: 'custom-navy-marker-wrap',
          html: htmlContent,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const marker = L.marker([lat, lon], { icon });

        const displayTitle = inc.headline || `${getCategoryLabel(inc.category, inc.category_label)} • ${inc.displayArea}`;
        const displayId = inc.public_code || `#CP-${inc.id}`;
        const prioLabel = getSeverityLabel(inc.priority, inc.priority_label);
        const prioTag = isAdminMode
          ? `<span style="color: ${prioColor}; font-weight: 700; font-size: 10px; margin-left: 6px; text-transform: uppercase;">[${prioLabel}]</span>`
          : '';
        const slaTag = breached
          ? `<span style="color: #DC2626; font-weight: 700; font-size: 10px; margin-left: 6px;">[SLA BREACHED]</span>`
          : '';

        const popupHtml = `
          <div class="incident-popup-card">
            <div class="incident-popup-content">
              <span class="incident-popup-id">${displayId}${prioTag}${slaTag}</span>
              <span class="incident-popup-title" title="${displayTitle}">${displayTitle}</span>
            </div>
            <div class="incident-popup-chevron">&rsaquo;</div>
          </div>
        `;
        marker.bindPopup(popupHtml, {
          offset: [0, -22],
          closeButton: false,
          className: 'custom-dark-popup',
        });

        marker.on('click', () => {
          setSelectedItem(inc);
          setSelectedType(isOwn ? 'own' : 'public');
        });

        const itemKey = `${isOwn ? 'own' : 'pub'}-${inc.id}`;
        markersByItemKeyRef.current.set(itemKey, marker);
        clusterGroupRef.current.addLayer(marker);

        if (isSelected) {
          setTimeout(() => {
            if (marker && mapInstanceRef.current) {
              marker.openPopup();
            }
          }, 150);
        }
      });
    }

    // Legacy Places (Only if feature flag enabled)
    if (showLegacyLayers) {
      activePlaces.forEach((place) => {
        const isShelter = place.type === 'shelter';
        const isHospital = place.type === 'hospital';
        const isRelief = place.type === 'relief_supply';

        if (isShelter && !layers.shelters) return;
        if (isHospital && !layers.hospitals) return;
        if (isRelief && !layers.supplies) return;

        const pLat = typeof place.latitude === 'number' ? place.latitude : parseFloat(place.latitude);
        const pLon = typeof place.longitude === 'number' ? place.longitude : parseFloat(place.longitude);
        if (isNaN(pLat) || isNaN(pLon) || pLat == null || pLon == null) return;

        const isSelected = selectedItem?.id === place.id;
        const borderColor = isHospital ? '#0284C7' : isShelter ? '#16A34A' : '#D97706';
        const PlaceIcon = isHospital ? HeartPulse : isShelter ? Home : Package;

        const svgIconStr = renderToString(
          <PlaceIcon size={18} strokeWidth={2.2} color={borderColor} />
        );

        const icon = L.divIcon({
          className: 'custom-navy-marker-wrap',
          html: `<div class="custom-navy-marker ${isSelected ? 'is-marker-selected' : ''}" style="--marker-border-color: ${borderColor};">${svgIconStr}</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const marker = L.marker([pLat, pLon], { icon });
        marker.bindPopup(`
          <div class="incident-popup-card">
            <div class="incident-popup-content">
              <span class="incident-popup-id">${place.type.replace('_', ' ').toUpperCase()}</span>
              <span class="incident-popup-title">${place.name}</span>
            </div>
            <div class="incident-popup-chevron">&rsaquo;</div>
          </div>
        `, { offset: [0, -22], closeButton: false, className: 'custom-dark-popup' });

        marker.on('click', () => {
          setSelectedItem(place);
          setSelectedType('place');
        });

        markersByItemKeyRef.current.set(`place-${place.id}`, marker);
        clusterGroupRef.current.addLayer(marker);
      });
    }

    // Repair Crews
    if (layers.teams) {
      activeTeams.forEach((team) => {
        const rawLat = team.latitude != null ? team.latitude : team.approx_latitude;
        const rawLon = team.longitude != null ? team.longitude : team.approx_longitude;
        const tLat = typeof rawLat === 'number' ? rawLat : parseFloat(rawLat);
        const tLon = typeof rawLon === 'number' ? rawLon : parseFloat(rawLon);
        if (isNaN(tLat) || isNaN(tLon) || tLat == null || tLon == null) return;

        const isSelected = selectedItem?.id === team.id;
        const borderColor = '#0F766E';

        const svgIconStr = renderToString(
          <Truck size={18} strokeWidth={2.2} color={borderColor} />
        );

        const icon = L.divIcon({
          className: 'custom-navy-marker-wrap',
          html: `<div class="custom-navy-marker ${isSelected ? 'is-marker-selected' : ''}" style="--marker-border-color: ${borderColor};">${svgIconStr}</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const marker = L.marker([tLat, tLon], { icon });
        marker.bindPopup(`
          <div class="incident-popup-card">
            <div class="incident-popup-content">
              <span class="incident-popup-id">REPAIR CREW (${(team.status || 'ACTIVE').toUpperCase()})</span>
              <span class="incident-popup-title">${team.name}</span>
            </div>
            <div class="incident-popup-chevron">&rsaquo;</div>
          </div>
        `, { offset: [0, -22], closeButton: false, className: 'custom-dark-popup' });

        marker.on('click', () => {
          setSelectedItem(team);
          setSelectedType('team');
        });

        markersByItemKeyRef.current.set(`team-${team.id}`, marker);
        clusterGroupRef.current.addLayer(marker);
      });
    }
  }, [filteredIncidents, activePlaces, activeTeams, layers, selectedItem?.id, isAdminMode, showLegacyLayers]);

  const handleSelectIncident = (item) => {
    setSelectedItem(item);
    setSelectedType(item.isOwn ? 'own' : 'public');
    setLeftDrawerOpen(false);

    if (window.innerWidth <= 600) {
      setMobileTab('map');
    }

    if (mapInstanceRef.current && item.displayLat != null && item.displayLon != null) {
      mapInstanceRef.current.flyTo([item.displayLat, item.displayLon], 15, {
        duration: 1.0,
      });

      const itemKey = `${item.isOwn ? 'own' : 'pub'}-${item.id}`;
      const marker = markersByItemKeyRef.current.get(itemKey);
      if (marker && clusterGroupRef.current) {
        clusterGroupRef.current.zoomToShowLayer(marker, () => {
          marker.openPopup();
        });
        setTimeout(() => {
          marker.openPopup();
        }, 300);
      }
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setUserLocation({ lat, lon });

        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([lat, lon], 14, { duration: 1.2 });
        }
        toast.success('Centered on your GPS location.');
      },
      () => {
        setLocating(false);
        toast.error('Could not acquire your current location.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const toggleLayer = (layerKey) => {
    setLayers((prev) => ({ ...prev, [layerKey]: !prev[layerKey] }));
  };

  const handleMarkResponding = async (incidentId) => {
    setActionLoading(true);
    try {
      await api.post(`/incidents/${incidentId}/respond`);
      toast.success('Issue marked as repair in progress.');
      fetchData();
    } catch (err) {
      toast.error(err.message || 'Failed to update issue status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignTeam = (incidentId) => {
    const inc = allIncidents.find((i) => i.id === incidentId);
    setAssignIncidentId(incidentId);
    setAssignIncidentCode(inc?.public_code || `CP-${incidentId}`);
    setAssignModalOpen(true);
  };

  const handleTeamAssigned = () => {
    fetchData();
    toast.success('Repair crew successfully dispatched.');
  };

  const resetFilters = () => {
    setSelectedCategory('');
    setSelectedPriority('');
    setSelectedStatus('');
    setSearchQuery('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    selectedCategory || selectedPriority || selectedStatus || searchQuery.trim()
  );

  return (
    <div className="live-map-wrapper">
      <ErrorBoundary title="Failed to load telemetry stats" compact>
        <GlobalStatRow
          userCoords={
            userLocation?.lat != null && userLocation?.lon != null
              ? { latitude: userLocation.lat, longitude: userLocation.lon }
              : null
          }
        />
      </ErrorBoundary>

      {error && (
        <Card style={{ marginBottom: 12, padding: '10px 16px', background: 'var(--danger-bg)', borderColor: 'var(--danger-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger-text)', fontSize: 13 }}>
            <AlertTriangle size={16} />
            <span>Map sync error: {error}</span>
          </div>
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={fetchData}>
            Retry
          </Button>
        </Card>
      )}

      <div className="map-view-switcher">
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`ui-btn ui-btn-sm ${mobileTab === 'map' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
            onClick={() => setMobileTab('map')}
            style={{ height: 32, fontSize: 'var(--text-xs)', padding: '0 12px' }}
          >
            <MapIcon size={13} />
            <span>Map</span>
          </button>
          <button
            type="button"
            className={`ui-btn ui-btn-sm ${mobileTab === 'list' ? 'ui-btn-primary' : 'ui-btn-secondary'}`}
            onClick={() => setMobileTab('list')}
            style={{ height: 32, fontSize: 'var(--text-xs)', padding: '0 12px' }}
          >
            <List size={13} />
            <span>List ({filteredIncidents.length})</span>
          </button>
        </div>

        <button
          type="button"
          className="tablet-drawer-toggle-btn"
          onClick={() => setLeftDrawerOpen((prev) => !prev)}
          aria-label="Toggle Issues List Drawer"
        >
          <List size={14} />
          <span>Directory ({filteredIncidents.length})</span>
        </button>
      </div>

      <div className="live-map-main-area">
        <aside
          className={`map-left-list-panel ${leftDrawerOpen ? 'drawer-open' : ''} ${mobileTab === 'list' ? 'mobile-visible' : ''}`}
          aria-label="Issues Directory"
        >
          <div className="map-left-header-top">
            <div className="map-left-title-row">
              <h2 className="map-left-title">{isAdminMode ? 'City Issues Directory' : 'City Issues'}</h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                {isUsingDemoTeams && (
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: 'var(--amber-accent)',
                      background: 'var(--tint-amber-bg)',
                      border: '1px solid var(--tint-amber-border)',
                      padding: '1px 6px',
                      borderRadius: '9999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                    }}
                    title="Showing sample crew positions"
                  >
                    <Info size={10} />
                    Sample crews
                  </span>
                )}

                {lastUpdated && (
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} />
                    {lastUpdated}
                  </span>
                )}

                <button
                  type="button"
                  onClick={fetchData}
                  disabled={loading}
                  className="ui-btn ui-btn-sm ui-btn-secondary"
                  style={{ height: 26, padding: '0 8px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  title="Refresh map data"
                  id="btn-manual-refresh"
                >
                  <RotateCcw size={12} className={loading ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>

                {leftDrawerOpen && (
                  <button
                    type="button"
                    onClick={() => setLeftDrawerOpen(false)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', marginLeft: 4 }}
                    aria-label="Close drawer"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Chips from domain.js */}
            <div className="map-category-chips-scroll" role="tablist" aria-label="Category filter">
              <button
                type="button"
                className={`category-chip-pill ${selectedCategory === '' ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCategory('');
                  setPage(1);
                }}
                role="tab"
                aria-selected={selectedCategory === ''}
              >
                <span>All</span>
              </button>
              {CATEGORY_LIST.map((cat) => {
                const isActive = selectedCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    className={`category-chip-pill ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedCategory(cat.key);
                      setPage(1);
                    }}
                    role="tab"
                    aria-selected={isActive}
                  >
                    <span>{cat.icon} {cat.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="map-search-wrap">
              <input
                type="text"
                placeholder={isAdminMode ? 'Search ID, description, or address...' : 'Search issues by location or ID...'}
                className="map-search-input"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                id="incidents-search-input"
                aria-label="Search issues"
              />
              <Search size={16} className="map-search-icon" aria-hidden="true" />
            </div>

            <div className="map-dropdowns-row">
              <div className="map-select-field-group">
                <label htmlFor="incidents-filter-priority" className="map-select-field-label">
                  Severity
                </label>
                <div className="map-custom-select-wrapper">
                  <select
                    className="map-select-filter"
                    value={selectedPriority}
                    onChange={(e) => {
                      setSelectedPriority(e.target.value);
                      setPage(1);
                    }}
                    id="incidents-filter-priority"
                    aria-label="Filter by severity"
                  >
                    <option value="">All severities</option>
                    {Object.entries(SEVERITY_LABELS)
                      .filter(([k]) => k !== 'pending')
                      .map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                  </select>
                  <ChevronDown size={14} className="map-select-chevron" aria-hidden="true" />
                </div>
              </div>

              <div className="map-select-field-group">
                <label htmlFor="incidents-filter-status" className="map-select-field-label">
                  Status
                </label>
                <div className="map-custom-select-wrapper">
                  <select
                    className="map-select-filter"
                    value={selectedStatus}
                    onChange={(e) => {
                      setSelectedStatus(e.target.value);
                      setPage(1);
                    }}
                    id="incidents-filter-status"
                    aria-label="Filter by status"
                  >
                    <option value="">All statuses</option>
                    {Object.entries(STATUS_LABELS)
                      .filter(([k]) => isAdminMode || k !== 'cancelled')
                      .map(([val, label]) => (
                        <option key={val} value={val}>{label}</option>
                      ))}
                  </select>
                  <ChevronDown size={14} className="map-select-chevron" aria-hidden="true" />
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <div style={{ marginTop: 6, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={resetFilters}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary)',
                    fontSize: 11.5,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <RotateCcw size={12} /> Reset filters
                </button>
              </div>
            )}
          </div>

          {isAdminMode && unlocatedIncidents.length > 0 && (
            <div
              className="unlocated-incidents-panel"
              style={{
                margin: '8px 12px 0 12px',
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--tint-amber-bg)',
                border: '1px solid var(--tint-amber-border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--amber-accent)', fontSize: 12, fontWeight: 700 }}>
                  <AlertTriangle size={14} />
                  <span>Unlocated issues ({unlocatedIncidents.length})</span>
                </div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>No GPS pin</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 180, overflowY: 'auto' }}>
                {unlocatedIncidents.map((unloc) => {
                  const isSelected = selectedItem?.id === unloc.id;
                  return (
                    <div
                      key={`unloc-${unloc.id}`}
                      onClick={() => handleSelectIncident(unloc)}
                      role="button"
                      tabIndex={0}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 6,
                        background: isSelected ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                        border: isSelected ? '1px solid var(--primary)' : '1px solid var(--border-default)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)' }}>
                          {unloc.public_code || `#CP-${unloc.id}`}
                        </span>
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)' }}>
                          {getSeverityLabel(unloc.priority)}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {unloc.headline || unloc.description}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--amber-accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <MapPin size={11} style={{ flexShrink: 0 }} />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {unloc.address || 'Location unknown'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="map-incident-scroll" role="list" aria-label="Issue cards">
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 8 }}>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} style={{ padding: 12, borderRadius: 10, background: 'var(--bg-canvas)', border: '1px solid var(--border-default)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <div style={{ width: 80, height: 14, background: 'var(--border-default)', borderRadius: 4 }} />
                      <div style={{ width: 50, height: 14, background: 'var(--border-default)', borderRadius: 4 }} />
                    </div>
                    <div style={{ width: '70%', height: 16, background: 'var(--border-default)', borderRadius: 4, marginBottom: 6 }} />
                    <div style={{ width: '50%', height: 12, background: 'var(--border-default)', borderRadius: 4 }} />
                  </div>
                ))}
              </div>
            ) : filteredIncidents.length === 0 ? (
              <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <p style={{ fontSize: 13, fontWeight: 500 }}>No matching issues found.</p>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  {hasActiveFilters ? 'Try adjusting your search criteria or resetting filters.' : 'Reported civic issues will appear here in real time.'}
                </p>
                {hasActiveFilters && (
                  <Button variant="secondary" size="sm" onClick={resetFilters} style={{ marginTop: 12 }}>
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              paginatedIncidents.map((item) => (
                <IncidentCard
                  key={`${item.isOwn ? 'own' : 'pub'}-${item.id}`}
                  incident={item}
                  isSelected={selectedItem?.id === item.id}
                  onClick={handleSelectIncident}
                />
              ))
            )}
          </div>

          {totalPages > 1 && (
            <div className="map-pagination-bar" role="navigation" aria-label="Issues pagination">
              <button
                type="button"
                className="map-page-num-btn"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
              >
                <ChevronLeft size={13} />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                if (
                  pageNum === 1 ||
                  pageNum === totalPages ||
                  (pageNum >= page - 1 && pageNum <= page + 1)
                ) {
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      className={`map-page-num-btn ${page === pageNum ? 'active' : ''}`}
                      onClick={() => setPage(pageNum)}
                      aria-current={page === pageNum ? 'page' : undefined}
                    >
                      {pageNum}
                    </button>
                  );
                } else if (pageNum === page - 2 || pageNum === page + 2) {
                  return (
                    <span key={pageNum} style={{ fontSize: 11, color: 'var(--text-muted)', padding: '0 2px' }}>
                      &hellip;
                    </span>
                  );
                }
                return null;
              })}

              <button
                type="button"
                className="map-page-num-btn"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                aria-label="Next page"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}
        </aside>

        <main className="map-viewport-container" aria-label="Interactive city map">
          <ErrorBoundary
            title="Map view encountered an issue"
            description="The interactive map component could not render properly. You can reload or view issues in list format."
            compact
          >
            <div ref={mapContainerRef} className="leaflet-map-root">
              {mapInstance && <AppTileLayer map={mapInstance} tileType={tileType} />}
            </div>
          </ErrorBoundary>

          <div className="map-tile-segmented-control" role="group" aria-label="Map tile selection">
            <button
              type="button"
              className={`map-tile-segmented-btn ${tileType === 'map' ? 'active' : ''}`}
              onClick={() => setTileType('map')}
              aria-pressed={tileType === 'map'}
            >
              Map
            </button>
            <button
              type="button"
              className={`map-tile-segmented-btn ${tileType === 'satellite' ? 'active' : ''}`}
              onClick={() => setTileType('satellite')}
              aria-pressed={tileType === 'satellite'}
            >
              Satellite
            </button>
          </div>

          <div className="map-layers-dropdown-wrap">
            <button
              type="button"
              className={`map-layers-trigger-btn ${showLayersDropdown ? 'active' : ''}`}
              onClick={() => setShowLayersDropdown((prev) => !prev)}
              aria-expanded={showLayersDropdown}
              aria-haspopup="true"
              id="btn-map-layers-menu"
              title="Toggle map layers"
            >
              <Layers size={14} />
              <span>Layers</span>
              <ChevronDown size={13} className={showLayersDropdown ? 'rotate-180' : ''} />
            </button>

            {showLayersDropdown && (
              <div
                className="map-layers-dropdown-menu"
                role="menu"
                aria-label="Layer toggles"
              >
                <div className="map-layers-menu-header">Map Layers</div>

                <label className="map-layer-menu-item">
                  <input
                    type="checkbox"
                    checked={layers.incidents}
                    onChange={() => toggleLayer('incidents')}
                  />
                  <span className="layer-item-icon">📍</span>
                  <span className="layer-item-label">Civic Issues ({filteredIncidents.length})</span>
                </label>

                <label className="map-layer-menu-item">
                  <input
                    type="checkbox"
                    checked={layers.teams}
                    onChange={() => toggleLayer('teams')}
                  />
                  <span className="layer-item-icon">🚚</span>
                  <span className="layer-item-label">Repair Crews ({activeTeams.length})</span>
                </label>

                {showLegacyLayers && (
                  <>
                    <label className="map-layer-menu-item">
                      <input
                        type="checkbox"
                        checked={layers.shelters}
                        onChange={() => toggleLayer('shelters')}
                      />
                      <span className="layer-item-icon">🏠</span>
                      <span className="layer-item-label">Shelters</span>
                    </label>
                    <label className="map-layer-menu-item">
                      <input
                        type="checkbox"
                        checked={layers.hospitals}
                        onChange={() => toggleLayer('hospitals')}
                      />
                      <span className="layer-item-icon">🏥</span>
                      <span className="layer-item-label">Hospitals</span>
                    </label>
                    <label className="map-layer-menu-item">
                      <input
                        type="checkbox"
                        checked={layers.supplies}
                        onChange={() => toggleLayer('supplies')}
                      />
                      <span className="layer-item-icon">📦</span>
                      <span className="layer-item-label">Supplies</span>
                    </label>
                    <label className="map-layer-menu-item">
                      <input
                        type="checkbox"
                        checked={layers.zones}
                        onChange={() => toggleLayer('zones')}
                      />
                      <span className="layer-item-icon">⚠️</span>
                      <span className="layer-item-label">Affected Regions</span>
                    </label>
                  </>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            className="map-locate-control-btn"
            onClick={handleLocateMe}
            disabled={locating}
            id="btn-locate-me"
            title="Locate me"
            aria-label="Focus map to current location"
          >
            <Compass size={17} className={locating ? 'animate-spin' : ''} />
          </button>

          <MapLegend isOpen={showLegend} onToggle={setShowLegend} adminMode={isAdminMode} />
        </main>

        <DetailPanel
          selectedItem={selectedItem}
          selectedType={selectedType}
          onClose={() => setSelectedItem(null)}
          incidentDistanceKm={incidentDistanceKm}
          nearbyResources={nearbyResources5km}
          user={user}
          onMarkResponding={handleMarkResponding}
          onAssignTeam={handleAssignTeam}
          actionLoading={actionLoading}
          adminMode={isAdminMode}
        />
      </div>

      <AssignTeamModal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        incidentId={assignIncidentId}
        incidentCode={assignIncidentCode}
        onAssigned={handleTeamAssigned}
      />
    </div>
  );
}
