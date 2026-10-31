import { useState, useEffect } from 'react';
import { ImageOff, Lock, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';

/**
 * IncidentImage
 * Shared component for incident photographs with strictly enforced privacy states:
 * 1. Own incident + photo_key/photo_url -> Load via owner-only API and render.
 *    If loading fails -> Placeholder with "Image unavailable".
 * 2. Own incident + no photo -> Placeholder with "No image provided" (ImageOff 28px).
 * 3. Another user's incident -> Placeholder with "Photo is private" (Lock 28px).
 *    Never requests or exposes another user's photo.
 */
export default function IncidentImage({
  incident,
  isOwn: explicitIsOwn,
  height = 180,
  roundedCorners = 'top',
  alt = 'Incident scene photograph',
  children,
  className = '',
  style = {},
  onImageClick,
}) {
  const { user, token } = useAuth();
  const [photoUrl, setPhotoUrl] = useState(() => {
    const raw = incident?.photo_url;
    if (!raw) return null;
    if (token && raw.startsWith('/uploads') && !raw.includes('token=')) {
      const sep = raw.includes('?') ? '&' : '?';
      return `${raw}${sep}token=${encodeURIComponent(token)}`;
    }
    return raw;
  });
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const resolvePhotoUrl = (rawUrl, authToken) => {
    if (!rawUrl) return null;
    if (authToken && rawUrl.startsWith('/uploads') && !rawUrl.includes('token=')) {
      const sep = rawUrl.includes('?') ? '&' : '?';
      return `${rawUrl}${sep}token=${encodeURIComponent(authToken)}`;
    }
    return rawUrl;
  };

  // Determine ownership:
  // - Explicit prop if passed
  // - Admin always has authorized access
  // - Otherwise, match reporter_id or incident.isOwn flag
  const isAdmin = user?.role === 'admin';
  const isOwner = explicitIsOwn !== undefined
    ? explicitIsOwn
    : Boolean(
        isAdmin ||
        incident?.isOwn ||
        (user?.id && incident?.reporter_id && user.id === incident.reporter_id)
      );

  const hasPhotoKey = Boolean(incident?.photo_key);
  const incidentId = incident?.id;

  useEffect(() => {
    // Reset state when incident changes
    setLoadError(false);

    if (incident?.photo_url) {
      setPhotoUrl(resolvePhotoUrl(incident.photo_url, token));
      setLoading(false);
      return;
    }

    // Only owner/admin can request photo URL
    if (isOwner && hasPhotoKey && incidentId) {
      let isMounted = true;
      setLoading(true);

      api.get(`/incidents/${incidentId}/photo-url`)
        .then((data) => {
          if (isMounted) {
            if (data?.photo_url) {
              setPhotoUrl(resolvePhotoUrl(data.photo_url, token));
            } else {
              setLoadError(true);
            }
          }
        })
        .catch(() => {
          if (isMounted) setLoadError(true);
        })
        .finally(() => {
          if (isMounted) setLoading(false);
        });

      return () => {
        isMounted = false;
      };
    } else {
      setPhotoUrl(null);
      setLoading(false);
    }
  }, [incidentId, hasPhotoKey, isOwner, incident?.photo_url]);

  const cornerRadiusStyle =
    roundedCorners === 'all'
      ? { borderRadius: '12px' }
      : roundedCorners === 'none'
      ? { borderRadius: 0 }
      : { borderTopLeftRadius: '12px', borderTopRightRadius: '12px' };

  const containerStyle = {
    position: 'relative',
    width: '100%',
    height: typeof height === 'number' ? `${height}px` : height,
    boxSizing: 'border-box',
    overflow: 'hidden',
    ...cornerRadiusStyle,
    ...style,
  };

  // State 3: Another user's incident -> Photo is private (Lock icon)
  if (!isOwner) {
    return (
      <div
        className={`incident-image-container incident-image-private ${className}`}
        style={containerStyle}
        data-testid="incident-image-private"
      >
        <div className="incident-image-placeholder" style={cornerRadiusStyle}>
          <Lock size={28} className="incident-image-placeholder-icon" aria-hidden="true" />
          <span className="incident-image-placeholder-text">Photo is private</span>
        </div>
        {children}
      </div>
    );
  }

  // State 2: Own incident without photo -> No image provided (ImageOff icon)
  if (!hasPhotoKey && !photoUrl) {
    return (
      <div
        className={`incident-image-container incident-image-empty ${className}`}
        style={containerStyle}
        data-testid="incident-image-none"
      >
        <div className="incident-image-placeholder" style={cornerRadiusStyle}>
          <ImageOff size={28} className="incident-image-placeholder-icon" aria-hidden="true" />
          <span className="incident-image-placeholder-text">No image provided</span>
        </div>
        {children}
      </div>
    );
  }

  // State 1b: Own incident with photo, but loading failed
  if (loadError) {
    return (
      <div
        className={`incident-image-container incident-image-error ${className}`}
        style={containerStyle}
        data-testid="incident-image-unavailable"
      >
        <div className="incident-image-placeholder" style={cornerRadiusStyle}>
          <ImageOff size={28} className="incident-image-placeholder-icon" aria-hidden="true" />
          <span className="incident-image-placeholder-text">Image unavailable</span>
        </div>
        {children}
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div
        className={`incident-image-container incident-image-loading ${className}`}
        style={containerStyle}
      >
        <div className="incident-image-placeholder" style={cornerRadiusStyle}>
          <Loader2 size={24} className="incident-image-placeholder-icon ui-spinner" aria-hidden="true" />
          <span className="incident-image-placeholder-text">Loading image...</span>
        </div>
        {children}
      </div>
    );
  }

  // State 1a: Own incident with photo -> Display image
  return (
    <div
      className={`incident-image-container ${className}`}
      style={containerStyle}
      data-testid="incident-image-loaded"
      onClick={onImageClick}
    >
      <img
        src={photoUrl}
        alt={alt}
        className="incident-image-img"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
          ...cornerRadiusStyle,
        }}
        onError={() => setLoadError(true)}
      />
      {children}
    </div>
  );
}
