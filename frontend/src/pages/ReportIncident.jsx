import { useState, useRef, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  UploadCloud,
  X,
  Plus,
  Minus,
  CheckCircle2,
  ArrowRight,
  LocateFixed,
  MapPin,
  AlertCircle,
  RefreshCw,
  Image,
} from 'lucide-react';
import { api } from '../api';
import { Button, Input, Textarea, Card } from '../components/ui';
import {
  CATEGORY_LIST,
  getCategoryLabel,
  getStatusLabel,
} from '../config/domain';
import AppTileLayer from '../components/map/AppTileLayer';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES  = ['image/jpeg', 'image/png', 'image/webp'];

const DEFAULT_CENTER = [18.5204, 73.8567]; // Pune Civic Center

const EMPTY_FORM = {
  category:        'pothole',
  description:     '',
  location_text:   '',
  latitude:        '',
  longitude:       '',
  people_affected: 1,
};

function FieldError({ msg }) {
  if (!msg) return null;
  return (
    <p role="alert" style={{ display:'flex', alignItems:'center', gap:5, fontSize:12,
      color:'var(--danger-text)', marginTop:4 }}>
      <AlertCircle size={12} strokeWidth={2} />{msg}
    </p>
  );
}

function fmt(bytes) {
  return bytes < 1024 ? `${bytes} B`
    : bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// ── Upload via XMLHttpRequest (preserves presigned S3 PUT & local direct flow) ─
function uploadWithProgress(url, method, body, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    if (contentType) xhr.setRequestHeader('Content-Type', contentType);

    const token = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    });
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(xhr.responseText ? JSON.parse(xhr.responseText) : {});
      } else {
        reject(new Error(`Upload failed: HTTP ${xhr.status}`));
      }
    });
    xhr.addEventListener('error', () => reject(new Error('Network error during upload.')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled.')));
    xhr.send(body);
  });
}

// ── Draggable Pin Picker Map ──────────────────────────────────────────────────
function DraggablePinMap({ latitude, longitude, onChangeCoords }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [mapInstance, setMapInstance] = useState(null);

  const parsedLat = latitude !== '' && !Number.isNaN(Number(latitude)) ? Number(latitude) : null;
  const parsedLon = longitude !== '' && !Number.isNaN(Number(longitude)) ? Number(longitude) : null;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    if (containerRef.current._leaflet_id) {
      delete containerRef.current._leaflet_id;
    }

    const initialCenter = parsedLat != null && parsedLon != null ? [parsedLat, parsedLon] : DEFAULT_CENTER;
    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 13,
      minZoom: 10,
      maxZoom: 18,
      zoomControl: true,
    });

    const pinIcon = L.divIcon({
      className: 'custom-navy-marker-wrap',
      html: `<div style="width:28px;height:28px;border-radius:50%;background:var(--primary, #0F766E);border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;cursor:grab;">📍</div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const marker = L.marker(initialCenter, { draggable: true, icon: pinIcon }).addTo(map);
    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChangeCoords(pos.lat.toFixed(6), pos.lng.toFixed(6));
    });

    map.on('click', (ev) => {
      marker.setLatLng(ev.latlng);
      onChangeCoords(ev.latlng.lat.toFixed(6), ev.latlng.lng.toFixed(6));
    });

    mapRef.current = map;
    markerRef.current = marker;
    setMapInstance(map);

    setTimeout(() => {
      if (mapRef.current) mapRef.current.invalidateSize();
    }, 150);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        setMapInstance(null);
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    if (parsedLat != null && parsedLon != null) {
      const cur = markerRef.current.getLatLng();
      if (Math.abs(cur.lat - parsedLat) > 0.00001 || Math.abs(cur.lng - parsedLon) > 0.00001) {
        markerRef.current.setLatLng([parsedLat, parsedLon]);
        mapRef.current.panTo([parsedLat, parsedLon]);
      }
    }
  }, [parsedLat, parsedLon]);

  return (
    <div
      style={{
        position: 'relative',
        height: 200,
        borderRadius: 'var(--radius-md)',
        overflow: 'hidden',
        border: '1px solid var(--border-default)',
        marginTop: 8,
      }}
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }}>
        {mapInstance && <AppTileLayer map={mapInstance} tileType="map" />}
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 8,
          left: 8,
          zIndex: 400,
          background: 'var(--panel)',
          color: 'var(--text-secondary)',
          border: '1px solid var(--border)',
          borderRadius: 6,
          padding: '3px 8px',
          fontSize: 11,
          pointerEvents: 'none',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        Click map or drag pin to refine issue location
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function ReportIncident() {
  const navigate    = useNavigate();
  const fileInputRef = useRef(null);

  const [form, setForm]               = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [globalError, setGlobalError] = useState('');

  // Photo state
  const [photoFile, setPhotoFile]         = useState(null);
  const [photoPreview, setPhotoPreview]   = useState(null);
  const [isDragging, setIsDragging]       = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [photoError, setPhotoError]       = useState('');

  // Submission state
  const [loading, setLoading]               = useState(false);
  const [uploadStatus, setUploadStatus]     = useState('');
  const [submittedIncident, setSubmittedIncident] = useState(null);

  // Geolocation state
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError]     = useState('');

  const set = (k) => (e) => {
    setForm((p) => ({ ...p, [k]: e.target.value }));
    if (fieldErrors[k]) setFieldErrors((p) => ({ ...p, [k]: '' }));
  };

  const handleCoordsChange = useCallback((lat, lon) => {
    setForm((p) => ({ ...p, latitude: lat, longitude: lon }));
    setFieldErrors((p) => ({ ...p, latitude: '', longitude: '' }));
  }, []);

  // ── Geolocation ──────────────────────────────────────────────────────────────
  const handleUseLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((p) => ({
          ...p,
          latitude:  pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setFieldErrors((p) => ({ ...p, latitude: '', longitude: '' }));
        setGeoLoading(false);
      },
      (err) => {
        setGeoLoading(false);
        const msgs = {
          [err.PERMISSION_DENIED]:
            'Location access denied. Drag the map pin or enter coordinates manually.',
          [err.POSITION_UNAVAILABLE]: 'Location unavailable. Drag the map pin or enter coordinates manually.',
          [err.TIMEOUT]: 'Location request timed out. Please try again or drag the map pin.',
        };
        setGeoError(msgs[err.code] || 'Unable to retrieve location.');
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  // ── Photo helpers ─────────────────────────────────────────────────────────────
  const setFile = (file) => {
    if (!file) return;
    setPhotoError('');
    if (!ALLOWED_TYPES.includes(file.type)) {
      setPhotoError('Only JPEG, PNG, or WebP images are accepted.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setPhotoError(`File is too large (${fmt(file.size)}). Maximum is 5 MB.`);
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    setUploadProgress(null);
    setPhotoError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // ── People impacted stepper ──────────────────────────────────────────────────
  const incPeople = () => setForm((p) => ({ ...p, people_affected: Math.min(1000, +p.people_affected + 1) }));
  const decPeople = () => setForm((p) => ({ ...p, people_affected: Math.max(1,    +p.people_affected - 1) }));

  // ── Validation ────────────────────────────────────────────────────────────────
  const validate = () => {
    const e = {};
    if (!form.description || form.description.trim().length < 10)
      e.description = 'Describe the issue (at least 10 characters).';
    if (!form.location_text || form.location_text.trim().length < 3)
      e.location_text = 'Location must be at least 3 characters.';
    const pa = Number(form.people_affected);
    if (!pa || pa < 1 || pa > 1000)
      e.people_affected = 'Estimated residents impacted must be between 1 and 1000.';
    const lat = form.latitude  !== '' ? Number(form.latitude)  : null;
    const lon = form.longitude !== '' ? Number(form.longitude) : null;
    if ((lat !== null) !== (lon !== null)) {
      e.latitude  = 'Both latitude and longitude are required together.';
      e.longitude = 'Both latitude and longitude are required together.';
    } else if (lat !== null) {
      if (lat < 15.6 || lat > 22.1) e.latitude  = `Latitude ${lat} is outside Maharashtra (15.6–22.1).`;
      if (lon < 72.6 || lon > 80.9) e.longitude = `Longitude ${lon} is outside Maharashtra (72.6–80.9).`;
    }
    return e;
  };

  // ── Submit (preserves exact presign + PUT/POST + POST /incidents contract) ───
  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError('');

    const errs = validate();
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setLoading(true);

    try {
      let photo_key = null;

      if (photoFile) {
        setUploadStatus('Requesting upload authorisation…');
        setUploadProgress(0);

        const presign = await api.post('/uploads/presign', {
          content_type: photoFile.type,
          incident_id:  null,
        });

        setUploadStatus(`Uploading photo… (${fmt(photoFile.size)})`);

        if (presign.method === 'PUT') {
          await uploadWithProgress(
            presign.upload_url,
            'PUT',
            photoFile,
            photoFile.type,
            setUploadProgress,
          );
        } else {
          const directUrl = `${presign.upload_url}?key=${encodeURIComponent(presign.photo_key)}`;
          await uploadWithProgress(
            directUrl,
            'POST',
            photoFile,
            photoFile.type,
            setUploadProgress,
          );
        }

        photo_key = presign.photo_key;
        setUploadProgress(100);
      }

      setUploadStatus('Submitting civic issue report…');
      const payload = {
        category:        form.category,
        description:     form.description,
        location_text:   form.location_text,
        people_affected: Number(form.people_affected),
        latitude:        form.latitude  !== '' ? Number(form.latitude)  : null,
        longitude:       form.longitude !== '' ? Number(form.longitude) : null,
        photo_key,
      };

      const result = await api.post('/incidents', payload);
      setSubmittedIncident(result);
    } catch (err) {
      if (err.validationErrors) {
        const fe = {};
        err.validationErrors.forEach((ve) => {
          const field = Array.isArray(ve.loc) && ve.loc.length > 1
            ? ve.loc[ve.loc.length - 1] : null;
          if (field && field in EMPTY_FORM) fe[field] = ve.msg;
        });
        if (Object.keys(fe).length) { setFieldErrors(fe); }
        else setGlobalError(err.message);
      } else {
        setGlobalError(
          err.message || 'Connection failed. Your report data is safe — please try again.'
        );
      }
      setUploadProgress(null);
    } finally {
      setLoading(false);
      setUploadStatus('');
    }
  };

  // ── Success screen ────────────────────────────────────────────────────────────
  if (submittedIncident) {
    return (
      <div className="main-content-narrow" style={{ margin:'0 auto', paddingTop:32 }}>
        <Card padding="lg" style={{ textAlign:'center' }}>
          <div style={{
            width:56, height:56, borderRadius:'50%',
            background:'linear-gradient(135deg,#0F766E 0%,#16A34A 100%)',
            display:'inline-flex', alignItems:'center', justifyContent:'center',
            marginBottom:16, boxShadow:'0 0 0 8px rgba(15,118,110,0.12)',
          }}>
            <CheckCircle2 size={28} strokeWidth={2} color="#fff" />
          </div>

          <h1 className="ui-page-title" style={{ marginBottom:6 }}>Issue report submitted</h1>
          <p className="ui-page-desc" style={{ marginBottom:24 }}>
            Your report is logged and queued for municipal triage. Keep your tracking code for updates.
          </p>

          <div style={{
            padding:'16px 20px', background:'var(--bg-surface-subdued)',
            border:'1px solid var(--border-default)', borderRadius:'var(--radius-md)',
            marginBottom:24, textAlign:'left', display:'flex',
            flexDirection:'column', gap:10, fontSize:13,
          }}>
            {[
              ['Public reference', submittedIncident.public_code],
              ['Tracking code',    submittedIncident.tracking_code],
              ['Category',         getCategoryLabel(submittedIncident.category, submittedIncident.category_label)],
              ['Location',         submittedIncident.location_text || submittedIncident.address],
              ['Residents impacted', submittedIncident.people_affected],
              ['Status',           getStatusLabel(submittedIncident.status, submittedIncident.status_label)],
              ...(submittedIncident.photo_key ? [['Photo', 'Attached ✓']] : []),
            ].map(([label, value]) => (
              <div key={label} style={{ display:'flex', justifyContent:'space-between', gap:12 }}>
                <span style={{ color:'var(--text-secondary)', flexShrink:0 }}>{label}</span>
                <span style={{ fontWeight:600, textAlign:'right', wordBreak:'break-all' }}>{value ?? '—'}</span>
              </div>
            ))}
          </div>

          <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
            <Button variant="secondary" onClick={() => {
              setSubmittedIncident(null); setForm(EMPTY_FORM);
              setFieldErrors({}); setGlobalError(''); removePhoto();
            }}>
              Report another issue
            </Button>
            <Button variant="primary" onClick={() => navigate('/citizen/requests')} icon={ArrowRight}>
              Track in My Reports
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // ── Main form ─────────────────────────────────────────────────────────────────
  return (
    <div className="emergency-form-layout">
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 className="ui-page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }} />
            <span>Report an Issue</span>
          </h1>
          <p className="ui-page-desc">Log street, lighting, water, or sanitation issues for municipal dispatch across Pune wards.</p>
        </div>

        <div className="live-indicator-wrap" style={{ marginTop: 4 }}>
          <span className="live-indicator-dot" style={{ background: 'var(--color-success)' }} />
          <span>Municipal Dispatch Active · 24/7</span>
        </div>
      </div>

      {globalError && (
        <div role="alert" style={{
          display: 'flex', alignItems: 'flex-start', gap: 10,
          padding: '12px 14px', backgroundColor: 'var(--danger-bg)',
          color: 'var(--danger-text)', border: '1px solid var(--danger-border)',
          borderRadius: 'var(--radius-md)', fontSize: 13,
        }}>
          <RefreshCw size={14} strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{globalError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="emergency-form-columns">
          {/* ── Left Column Panel: Issue Classification & Details ── */}
          <div className="emergency-panel-card">
            <div>
              <h2 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
                Issue Classification
              </h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                Select the category that best matches the civic issue so the right repair crew is dispatched.
              </p>
            </div>

            <div className="ui-form-group">
              <label className="ui-label" style={{ marginBottom: 8 }}>
                Issue category <span className="ui-required">*</span>
              </label>
              <div className="category-radio-grid">
                {CATEGORY_LIST.map((cat) => {
                  const Icon = cat.iconComponent;
                  const sel = form.category === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      aria-pressed={sel}
                      data-cat={cat.key}
                      className={`category-radio-item ${sel ? 'is-selected' : ''}`}
                      onClick={() => setForm((p) => ({ ...p, category: cat.key }))}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <span aria-hidden="true">{cat.icon}</span>
                        <Icon size={17} strokeWidth={2} style={{ color: sel ? 'var(--primary)' : cat.color }} />
                      </span>
                      <span className="category-label">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ui-form-group">
              <label className="ui-label" htmlFor="people-stepper">
                Estimated commuters / residents impacted <span className="ui-required">*</span>
              </label>
              <div className="stepper-control">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={decPeople}
                  aria-label="Decrease"
                  disabled={+form.people_affected <= 1}
                >
                  <Minus size={16} strokeWidth={2} />
                </button>
                <input
                  id="people-stepper"
                  type="number"
                  min="1"
                  max="1000"
                  className="stepper-input"
                  value={form.people_affected}
                  onChange={set('people_affected')}
                  required
                />
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={incPeople}
                  aria-label="Increase"
                  disabled={+form.people_affected >= 1000}
                >
                  <Plus size={16} strokeWidth={2} />
                </button>
              </div>
              {fieldErrors.people_affected && <FieldError msg={fieldErrors.people_affected} />}
              <span className="ui-hint" style={{ marginTop: 4 }}>Helps compute severity score and target SLA window.</span>
            </div>

            <Textarea
              label="Issue details & exact landmark notes"
              id="desc"
              required
              rows={4}
              placeholder="Describe the pothole size, streetlight pole number, water main leak rate, or blocked drain location…"
              value={form.description}
              onChange={set('description')}
              hint="Include details such as traffic obstruction, exposed wiring, or water accumulation."
              error={fieldErrors.description}
            />
          </div>

          {/* ── Right Column Panel: Location, Draggable Pin & Photo ── */}
          <div className="emergency-panel-card">
            <div>
              <h2 style={{ fontSize: 'var(--text-base)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px' }}>
                Location &amp; Photo Evidence
              </h2>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>
                Use GPS or drag the pin on the map, and attach a clear photo of the issue.
              </p>
            </div>

            <Input
              label="Street address, ward, or nearby landmark"
              id="location"
              required
              placeholder="e.g. Near Karve Statue, Kothrud, Pune"
              value={form.location_text}
              onChange={set('location_text')}
              hint="Street names, ward numbers, or shop landmarks speed up crew arrival."
              error={fieldErrors.location_text}
            />

            <div className="ui-form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <label className="ui-label" style={{ margin: 0 }}>
                  GPS Coordinates{' '}
                  <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>(optional · click or drag pin)</span>
                </label>
                <button
                  type="button"
                  id="btn-use-location"
                  onClick={handleUseLocation}
                  disabled={geoLoading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    fontWeight: 600,
                    color: geoLoading ? 'var(--text-tertiary)' : 'var(--accent)',
                    cursor: geoLoading ? 'not-allowed' : 'pointer',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-default)',
                    background: 'var(--bg-surface-subdued)',
                  }}
                >
                  {geoLoading ? (
                    <><span className="ui-spinner" style={{ width: 11, height: 11 }} /> Locating…</>
                  ) : (
                    <><LocateFixed size={12} strokeWidth={2} /> Use my current location</>
                  )}
                </button>
              </div>

              {geoError && (
                <p style={{ display: 'flex', gap: 6, fontSize: 12, color: 'var(--danger-text)', marginBottom: 8 }}>
                  <MapPin size={12} strokeWidth={2} style={{ flexShrink: 0, marginTop: 1 }} />
                  {geoError}
                </p>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Input
                  label="Latitude"
                  id="lat"
                  type="number"
                  step="any"
                  placeholder="18.5204"
                  value={form.latitude}
                  onChange={set('latitude')}
                  error={fieldErrors.latitude}
                />
                <Input
                  label="Longitude"
                  id="lng"
                  type="number"
                  step="any"
                  placeholder="73.8567"
                  value={form.longitude}
                  onChange={set('longitude')}
                  error={fieldErrors.longitude}
                />
              </div>

              <DraggablePinMap
                latitude={form.latitude}
                longitude={form.longitude}
                onChangeCoords={handleCoordsChange}
              />
            </div>

            <div className="ui-form-group">
              <label className="ui-label">
                Issue Photo{' '}
                <span style={{ color: 'var(--text-tertiary)', fontWeight: 400 }}>(optional, max 5 MB)</span>
              </label>

              {!photoPreview ? (
                <div
                  className={`photo-dropzone ${isDragging ? 'is-dragging' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setIsDragging(false); setFile(e.dataTransfer.files?.[0]); }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud size={24} strokeWidth={1.5} style={{ color: 'var(--text-tertiary)', marginBottom: 6 }} />
                  <div style={{ fontSize: 13, fontWeight: 500 }}>Click to capture/upload or drag photo here</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                    JPEG, PNG, or WebP · max 5 MB
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={(e) => setFile(e.target.files?.[0])}
                    style={{ display: 'none' }}
                  />
                </div>
              ) : (
                <div className="photo-preview-box">
                  <img src={photoPreview} alt="Issue scene preview" className="photo-preview-img" />

                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '8px 12px', background: 'var(--bg-surface-subdued)',
                    borderTop: '1px solid var(--border-default)', fontSize: 12,
                    color: 'var(--text-secondary)',
                  }}>
                    <Image size={13} strokeWidth={1.8} />
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {photoFile?.name}
                    </span>
                    <span>{fmt(photoFile?.size ?? 0)}</span>
                  </div>

                  {uploadProgress !== null && (
                    <div style={{ padding: '6px 12px 8px', background: 'var(--bg-surface-subdued)', borderTop: '1px solid var(--border-default)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', marginBottom: 4 }}>
                        <span>{uploadProgress < 100 ? 'Uploading…' : 'Upload complete ✓'}</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div style={{ height: 4, borderRadius: 2, background: 'var(--border-default)', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%', borderRadius: 2,
                          background: uploadProgress === 100 ? 'var(--color-success)' : 'var(--accent)',
                          width: `${uploadProgress}%`,
                          transition: 'width 0.2s ease',
                        }} />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    className="photo-remove-btn"
                    onClick={removePhoto}
                    aria-label="Remove photo"
                    title="Remove photo"
                  >
                    <X size={14} strokeWidth={2} />
                  </button>
                </div>
              )}

              {photoError && <FieldError msg={photoError} />}
            </div>
          </div>
        </div>

        <div className="sticky-submit-bar" style={{ marginTop: 24, borderRadius: 'var(--radius-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', animation: 'pulse-live 1.8s infinite' }} />
            <span>Submitted reports are triaged automatically and routed to the nearest ward repair crew.</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Button
              type="submit"
              id="btn-submit-report"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={loading}
              style={{ minHeight: 44, padding: '0 28px', fontWeight: 600 }}
            >
              {loading
                ? (uploadStatus || 'Submitting report…')
                : globalError
                  ? 'Retry submission'
                  : 'Submit Issue Report'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
