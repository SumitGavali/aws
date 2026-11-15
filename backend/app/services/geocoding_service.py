import logging
from typing import Optional, Tuple
import httpx

logger = logging.getLogger(__name__)

# Maharashtra bounding box for geographic validation
MH_LAT_MIN = 15.6
MH_LAT_MAX = 22.1
MH_LON_MIN = 72.6
MH_LON_MAX = 80.9


class GeocodingService:
    """
    Geocoding service using OpenStreetMap Nominatim with timeout,
    Maharashtra boundary validation, and safe failure handling.
    """

    def __init__(
        self,
        base_url: str = "https://nominatim.openstreetmap.org/search",
        timeout_seconds: float = 3.0,
    ):
        self.base_url = base_url
        self.timeout_seconds = timeout_seconds

    async def geocode(self, address: str) -> Tuple[Optional[float], Optional[float]]:
        """
        Attempt to geocode an address to (latitude, longitude).
        Returns (lat, lon) on success, or (None, None) if geocoding fails or is outside region.
        Never throws exceptions so caller workflows are not disrupted.
        """
        if not address or not address.strip():
            return None, None

        clean_address = address.strip()
        headers = {
            "User-Agent": "DisasterManagementPlatform/1.0 (emergency-response-geocoder)",
            "Accept": "application/json",
        }

        # Build query candidates (direct address, then with Pune/Maharashtra context if not present)
        queries = [clean_address]
        lower_addr = clean_address.lower()
        if "pune" not in lower_addr and "maharashtra" not in lower_addr:
            queries.append(f"{clean_address}, Pune, Maharashtra, India")
        elif "maharashtra" not in lower_addr:
            queries.append(f"{clean_address}, Maharashtra, India")

        for query in queries:
            try:
                async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                    resp = await client.get(
                        self.base_url,
                        params={"q": query, "format": "json", "limit": 1},
                        headers=headers,
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        if isinstance(data, list) and len(data) > 0:
                            lat = float(data[0]["lat"])
                            lon = float(data[0]["lon"])
                            # Validate coordinates within Maharashtra
                            if MH_LAT_MIN <= lat <= MH_LAT_MAX and MH_LON_MIN <= lon <= MH_LON_MAX:
                                logger.info("Geocoded '%s' -> lat=%f, lon=%f", address, lat, lon)
                                return lat, lon
                            logger.warning(
                                "Geocoded coordinates (%f, %f) for '%s' outside Maharashtra boundary",
                                lat, lon, address
                            )
            except Exception as e:
                logger.warning("Geocoding query '%s' failed: %s", query, e)
                # Network or timeout failure; don't hang further attempts
                break

        return None, None


geocoding_service = GeocodingService()

