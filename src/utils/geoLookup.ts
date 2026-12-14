export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
}

export function getMapboxToken(): string {
  return String(
    import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || import.meta.env.VITE_MAPBOX_PUBLIC_TOKEN || ''
  ).trim();
}

const KNOWN_HUBS: Array<[RegExp, [number, number]]> = [
  // Major hubs & corridors
  [/rotterdam|europort|maasvlakte/i, [51.9244, 4.4777]],
  [/newark/i, [40.6895, -74.1745]],
  [/new york|\bny\b|manhattan|brooklyn/i, [40.6681, -74.0451]],
  [/chicago|\bil\b/i, [41.8781, -87.6298]],
  [/dallas|\btx\b/i, [32.7767, -96.797]],
  [/denver|\bco\b/i, [39.7392, -104.9903]],
  [/singapore|changi|\bsg\b/i, [1.3521, 103.8198]],
  [/hamburg|\bhh\b/i, [53.5511, 9.9937]],

  // North America
  [/miami|\bfl\b/i, [25.7617, -80.1918]],
  [/los angeles|long beach|\bla\b/i, [33.7701, -118.1937]],
  [/san francisco|oakland/i, [37.7749, -122.4194]],
  [/seattle|tacoma|\bwa\b/i, [47.6062, -122.3321]],
  [/houston/i, [29.7604, -95.3698]],
  [/savannah/i, [32.0809, -81.0912]],
  [/atlanta/i, [33.749, -84.388]],
  [/memphis/i, [35.1495, -90.049]],
  [/louisville/i, [38.2527, -85.7585]],
  [/phoenix/i, [33.4484, -112.074]],
  [/boston/i, [42.3601, -71.0589]],
  [/baltimore/i, [39.2904, -76.6122]],
  [/charleston/i, [32.7765, -79.9311]],
  [/norfolk/i, [36.8508, -76.2859]],
  [/detroit/i, [42.3314, -83.0458]],
  [/minneapolis/i, [44.9778, -93.265]],
  [/vancouver/i, [49.2827, -123.1207]],
  [/toronto/i, [43.6532, -79.3832]],
  [/montreal/i, [45.5017, -73.5673]],
  [/mexico city|veracruz|manzanillo/i, [19.4326, -99.1332]],

  // Europe
  [/antwerp/i, [51.2194, 4.4025]],
  [/amsterdam|schiphol/i, [52.3676, 4.9041]],
  [/bremerhaven|bremen/i, [53.5396, 8.5809]],
  [/frankfurt/i, [50.1109, 8.6821]],
  [/munich/i, [48.1351, 11.582]],
  [/berlin/i, [52.52, 13.405]],
  [/london|felixstowe|southampton/i, [51.5074, -0.1278]],
  [/paris|le havre/i, [48.8566, 2.3522]],
  [/marseille/i, [43.2965, 5.3698]],
  [/barcelona/i, [41.3874, 2.1686]],
  [/valencia|algeciras/i, [39.4699, -0.3763]],
  [/madrid/i, [40.4168, -3.7038]],
  [/genoa|milan/i, [44.4056, 8.9463]],
  [/piraeus|athens/i, [37.942, 23.6465]],
  [/istanbul/i, [41.0082, 28.9784]],
  [/zurich|basel/i, [47.3769, 8.5417]],
  [/gdansk|warsaw/i, [54.352, 18.6466]],
  [/gothenburg|stockholm/i, [57.7089, 11.9746]],

  // Asia-Pacific & Middle East
  [/shanghai/i, [31.2304, 121.4737]],
  [/ningbo/i, [29.8683, 121.544]],
  [/shenzhen|yantian/i, [22.5431, 114.0579]],
  [/hong kong/i, [22.3193, 114.1694]],
  [/guangzhou|beijing|tianjin|qingdao/i, [39.9042, 116.4074]],
  [/busan|seoul|incheon/i, [35.1796, 129.0756]],
  [/tokyo|yokohama|narita/i, [35.6762, 139.6503]],
  [/osaka|kobe/i, [34.6937, 135.5023]],
  [/taipei|kaohsiung/i, [25.033, 121.5654]],
  [/port klang|kuala lumpur/i, [3.0006, 101.3928]],
  [/bangkok|laem chabang/i, [13.7563, 100.5018]],
  [/ho chi minh|hanoi|haiphong/i, [10.8231, 106.6297]],
  [/jakarta|surabaya/i, [-6.2088, 106.8456]],
  [/manila/i, [14.5995, 120.9842]],
  [/mumbai|nhava sheva|chennai|delhi/i, [19.076, 72.8777]],
  [/dubai|jebel ali/i, [25.2048, 55.2708]],
  [/doha|abu dhabi/i, [25.2854, 51.531]],
  [/jeddah|riyadh/i, [21.4858, 39.1925]],
  [/sydney|melbourne|brisbane/i, [-33.8688, 151.2093]],
  [/auckland/i, [-36.8485, 174.7633]],

  // Africa & South America
  [/lagos|apapa/i, [6.5244, 3.3792]],
  [/cape town|durban|johannesburg/i, [-33.9249, 18.4241]],
  [/cairo|suez|alexandria|port said/i, [30.0444, 31.2357]],
  [/casablanca|tanger/i, [33.5731, -7.5898]],
  [/mombasa|nairobi/i, [-4.0435, 39.6682]],
  [/santos|sao paulo|rio de janeiro/i, [-23.9608, -46.3336]],
  [/buenos aires/i, [-34.6037, -58.3816]],
  [/panama|balboa|colon/i, [8.9824, -79.5199]],
  [/cartagena|bogota/i, [10.391, -75.4794]],
  [/santiago|valparaiso/i, [-33.4489, -70.6693]],

  // Country-level fallbacks (last resort after city matches)
  [/,\s*nl$|\bnetherlands\b/i, [52.1326, 5.2913]],
  [/,\s*de$|\bgermany\b/i, [51.1657, 10.4515]],
  [/,\s*us$|\busa\b|\bunited states\b/i, [39.8283, -98.5795]],
  [/,\s*uk$|\bgb$|\bunited kingdom\b/i, [52.3555, -1.1743]],
  [/,\s*fr$|\bfrance\b/i, [46.2276, 2.2137]],
  [/,\s*cn$|\bchina\b/i, [35.8617, 104.1954]],
  [/,\s*jp$|\bjapan\b/i, [36.2048, 138.2529]],
  [/,\s*ca$|\bcanada\b/i, [56.1304, -106.3468]],
  [/,\s*au$|\baustralia\b/i, [-25.2744, 133.7751]],
];

const geocodeCache = new Map<string, [number, number] | null>();

export function matchKnownHubCoords(query: string): [number, number] | null {
  const clean = query.trim();
  if (!clean) return null;
  for (const [pattern, coords] of KNOWN_HUBS) {
    if (pattern.test(clean)) {
      return coords;
    }
  }
  return null;
}

export async function geocodeLocation(query: string): Promise<[number, number] | null> {
  const clean = query.trim();
  if (!clean) return null;

  const known = matchKnownHubCoords(clean);
  if (known) return known;

  const cacheKey = clean.toLowerCase();
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey) ?? null;
  }

  const mapboxToken = getMapboxToken();
  if (mapboxToken) {
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          clean
        )}.json?limit=1&access_token=${encodeURIComponent(mapboxToken)}`,
        {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        }
      );
      window.clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as {
          features?: Array<{ center?: [number, number] }>;
        };
        const center = data.features?.[0]?.center;
        if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
          // Store as [lat, lng] to match KNOWN_HUBS convention
          const coords: [number, number] = [center[1], center[0]];
          geocodeCache.set(cacheKey, coords);
          return coords;
        }
      }
    } catch {
      // Fall back to Nominatim if Mapbox geocoding is unreachable
    }
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(clean)}`,
      {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      }
    );
    window.clearTimeout(timer);
    if (!res.ok) {
      geocodeCache.set(cacheKey, null);
      return null;
    }
    const items = (await res.json()) as Array<{ lat?: string; lon?: string }>;
    if (items.length > 0 && items[0].lat && items[0].lon) {
      const coords: [number, number] = [Number(items[0].lat), Number(items[0].lon)];
      if (Number.isFinite(coords[0]) && Number.isFinite(coords[1])) {
        geocodeCache.set(cacheKey, coords);
        return coords;
      }
    }
  } catch {
    // Ignore offline or throttled lookup failures
  }

  geocodeCache.set(cacheKey, null);
  return null;
}

/**
 * Generates smooth intermediate [lng, lat] coordinates along a slight arc so long-haul routes
 * render cleanly on Mapbox GL JS across continents and oceans.
 */
export function buildMapboxRouteArc(
  points: [number, number][],
  segmentsPerLeg = 20
): [number, number][] {
  if (points.length < 2) {
    return points.map(([lat, lng]) => [lng, lat]);
  }
  const result: [number, number][] = [];

  for (let i = 0; i < points.length - 1; i += 1) {
    const [lat1, lng1] = points[i];
    const [lat2, lng2] = points[i + 1];

    // Unwrap across antimeridian if shortest path crosses 180°
    let adjLng2 = lng2;
    if (Math.abs(lng2 - lng1) > 180) {
      adjLng2 = lng2 > lng1 ? lng2 - 360 : lng2 + 360;
    }

    const dLat = lat2 - lat1;
    const dLng = adjLng2 - lng1;
    const dist = Math.hypot(dLat, dLng);
    const lift = Math.min(10, dist * 0.12);

    for (let s = 0; s <= segmentsPerLeg; s += 1) {
      if (i > 0 && s === 0) continue;
      const t = s / segmentsPerLeg;
      const arch = Math.sin(t * Math.PI) * lift;
      const lat = Math.max(-82, Math.min(82, lat1 + dLat * t + arch * 0.65));
      const lng = lng1 + dLng * t;
      result.push([lng, lat]);
    }
  }

  return result;
}
