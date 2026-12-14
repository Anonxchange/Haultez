import { useEffect, useMemo, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  formatDestinationLine,
  formatOriginLine,
  type Shipment,
  type TrackingUpdate,
} from '../../data/shipmentRepository';
import {
  geocodeLocation,
  getMapboxToken,
  matchKnownHubCoords,
} from '../../utils/geoLookup';

type LngLat = [number, number];

type IconName =
  | 'package'
  | 'stopover'
  | 'truck'
  | 'plane'
  | 'ship'
  | 'pin'
  | 'delivered'
  | 'alert';

interface ShipmentRouteMapProps {
  shipment: Shipment | null;
  updates: TrackingUpdate[];
}

const COMPLETED_SOURCE = 'htx-route-completed';
const REMAINING_SOURCE = 'htx-route-remaining';
const COMPLETED_CASING = 'htx-route-completed-casing';
const COMPLETED_LINE = 'htx-route-completed-line';
const REMAINING_LINE = 'htx-route-remaining-line';

const DASH_SEQUENCE: number[][] = [
  [0, 4, 3],
  [0.5, 4, 2.5],
  [1, 4, 2],
  [1.5, 4, 1.5],
  [2, 4, 1],
  [2.5, 4, 0.5],
  [3, 4, 0],
  [0, 0.5, 3, 3.5],
  [0, 1, 3, 3],
  [0, 1.5, 3, 2.5],
  [0, 2, 3, 2],
  [0, 2.5, 3, 1.5],
  [0, 3, 3, 1],
  [0, 3.5, 3, 0.5],
];

const STAGE_STATUSES = new Set([
  'booked',
  'pending',
  'picked up',
  'in transit',
  'delayed',
  'exception',
  'stopover',
  'held by customs',
  'out for delivery',
  'failed delivery',
  'delivered',
]);

const GENERIC_PLACE = new Set([
  '',
  'in transit',
  'transit',
  'unknown',
  'n/a',
  'na',
  'not available',
  'none',
]);

const ICON_MARKUP: Record<IconName, string> = {
  package:
    '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  stopover:
    '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><circle cx="12" cy="12" r="2"/>',
  truck:
    '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  plane:
    '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  ship:
    '<path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/><path d="M12 2v3"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  delivered:
    '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  alert:
    '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
};

function normalizedStatus(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, ' ');
}

function transportIcon(mode: string): IconName {
  const value = mode.toLowerCase();
  if (value.includes('air')) return 'plane';
  if (/(sea|ocean|ship|vessel|boat)/.test(value)) return 'ship';
  return 'truck';
}

function toLngLat(latLng: [number, number]): LngLat {
  return [latLng[1], latLng[0]];
}

function sameCoordinates(a: LngLat, b: LngLat): boolean {
  return Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5;
}

function isRealPlace(text: string | null | undefined, statusText: string): boolean {
  const value = normalizedStatus(text ?? '');
  if (GENERIC_PLACE.has(value)) return false;
  if (value === normalizedStatus(statusText)) return false;
  return !STAGE_STATUSES.has(value);
}

function formatCoordinates(coordinates: LngLat): string {
  const [lng, lat] = coordinates;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const latPart = `${Math.abs(lat).toFixed(4)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lngPart = `${Math.abs(lng).toFixed(4)}° ${lng >= 0 ? 'E' : 'W'}`;
  return `${latPart}, ${lngPart}`;
}

function createPinElement(kind: string, name: IconName, size = 18): HTMLDivElement {
  const element = document.createElement('div');
  element.className = 'htx-live-pin';
  element.dataset.kind = kind;
  const iconWrap = document.createElement('span');
  iconWrap.className = 'htx-live-icon';
  iconWrap.setAttribute('aria-hidden', 'true');
  iconWrap.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON_MARKUP[name]}</svg>`;
  element.append(iconWrap);
  return element;
}

function createPopupContent(title: string, text: string, coordinates: LngLat): HTMLDivElement {
  const content = document.createElement('div');
  content.className = 'htx-live-popup';
  const strong = document.createElement('strong');
  strong.textContent = title;
  const place = document.createElement('span');
  place.textContent = text;
  content.append(strong, place);
  const coords = formatCoordinates(coordinates);
  if (coords) {
    const coordsSpan = document.createElement('span');
    coordsSpan.className = 'htx-live-coords';
    coordsSpan.textContent = coords;
    content.append(coordsSpan);
  }
  return content;
}

function greatCircle(a: LngLat, b: LngLat, steps = 64): LngLat[] {
  const rad = Math.PI / 180;
  const [lng1, lat1] = [a[0] * rad, a[1] * rad];
  const [lng2, lat2] = [b[0] * rad, b[1] * rad];
  const delta =
    2 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat2 - lat1) / 2) ** 2 +
          Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2
      )
    );
  if (!Number.isFinite(delta) || delta < 1e-6) return [a, b];

  const points: LngLat[] = [];
  let previousLng = a[0];
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const A = Math.sin((1 - f) * delta) / Math.sin(delta);
    const B = Math.sin(f * delta) / Math.sin(delta);
    const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
    const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
    const z = A * Math.sin(lat1) + B * Math.sin(lat2);
    let lng = Math.atan2(y, x) / rad;
    const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) / rad;
    while (lng - previousLng > 180) lng -= 360;
    while (lng - previousLng < -180) lng += 360;
    previousLng = lng;
    points.push([lng, lat]);
  }
  return points;
}

async function mapboxRoadLeg(a: LngLat, b: LngLat, token: string): Promise<LngLat[] | null> {
  if (!token) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const url =
      `https://api.mapbox.com/directions/v5/mapbox/driving/${a[0]},${a[1]};${b[0]},${b[1]}` +
      `?geometries=geojson&overview=full&access_token=${encodeURIComponent(token)}`;
    const response = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!response.ok) return null;
    const data = (await response.json()) as {
      routes?: { geometry?: { coordinates?: LngLat[] } }[];
    };
    const coordinates = data.routes?.[0]?.geometry?.coordinates;
    return coordinates && coordinates.length > 1 ? coordinates : null;
  } catch {
    return null;
  }
}

async function expandPath(points: LngLat[], road: boolean, token: string): Promise<LngLat[]> {
  if (points.length < 2) return points;
  const legs = await Promise.all(
    points.slice(1).map(async (end, i) => {
      const start = points[i];
      if (sameCoordinates(start, end)) return [start, end];
      const detailed = road ? await mapboxRoadLeg(start, end, token) : null;
      return detailed ?? greatCircle(start, end);
    })
  );
  return legs.flatMap((leg, i) => (i === 0 ? leg : leg.slice(1)));
}

interface ResolvedRouteData {
  origin: { coordinates: LngLat; label: string };
  destination: { coordinates: LngLat; label: string };
  stopover: { coordinates: LngLat; label: string } | null;
  current: { coordinates: LngLat; label: string } | null;
}

export function ShipmentRouteMap({ shipment, updates }: ShipmentRouteMapProps) {
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const dashFrameRef = useRef<number>(0);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string>('');
  const [routeData, setRouteData] = useState<ResolvedRouteData | null>(null);

  const mapboxToken = getMapboxToken();
  const fromPlace = shipment ? formatOriginLine(shipment) : '';
  const toPlace = shipment ? formatDestinationLine(shipment) : '';

  const descendingUpdates = useMemo(() => {
    return [...updates].sort((a, b) =>
      String(b.timestamp || '').localeCompare(String(a.timestamp || ''))
    );
  }, [updates]);

  const stopoverEvent = useMemo(() => {
    return descendingUpdates.find(
      (u) => normalizedStatus(u.status) === 'stopover' && isRealPlace(u.location, u.status)
    );
  }, [descendingUpdates]);

  const delivered = shipment ? normalizedStatus(shipment.status) === 'delivered' : false;
  const statusNorm = shipment ? normalizedStatus(shipment.status) : '';
  const atStopover = Boolean(statusNorm === 'stopover' && (stopoverEvent || shipment?.currentLocation));

  // Resolve origin, stopover, current, and destination coordinates
  useEffect(() => {
    if (!shipment) {
      setRouteData(null);
      return;
    }

    let cancelled = false;

    const resolve = async () => {
      const originQuery =
        [shipment.originCity, shipment.originRegion, shipment.originCountry]
          .filter(Boolean)
          .join(', ') || fromPlace;
      const destQuery =
        [shipment.destinationCity, shipment.destinationRegion, shipment.destinationCountry]
          .filter(Boolean)
          .join(', ') || toPlace;

      const fastOrigin = toLngLat(matchKnownHubCoords(originQuery) || [39.8283, -98.5795]);
      const fastDest = toLngLat(matchKnownHubCoords(destQuery) || [51.5074, -0.1278]);

      const explicitCurrent = (shipment.currentLocation || '').trim();
      const latestUpdatePlace = descendingUpdates.find((u) =>
        isRealPlace(u.location, shipment.status)
      )?.location;

      const currentPlaceCandidate = isRealPlace(explicitCurrent, shipment.status)
        ? explicitCurrent
        : isRealPlace(latestUpdatePlace, shipment.status)
          ? latestUpdatePlace || ''
          : '';

      const stopoverPlace = stopoverEvent?.location?.trim() || (atStopover ? currentPlaceCandidate : '');

      const [geoOrigin, geoDest, geoStopover, geoCurrent] = await Promise.all([
        geocodeLocation(originQuery),
        geocodeLocation(destQuery),
        stopoverPlace ? geocodeLocation(stopoverPlace) : Promise.resolve(null),
        !delivered && currentPlaceCandidate
          ? geocodeLocation(currentPlaceCandidate)
          : Promise.resolve(null),
      ]);

      if (cancelled) return;

      const originCoords = geoOrigin ? toLngLat(geoOrigin) : fastOrigin;
      const destCoords = geoDest ? toLngLat(geoDest) : fastDest;
      const stopoverCoords = geoStopover ? toLngLat(geoStopover) : null;
      const currentCoords = geoCurrent ? toLngLat(geoCurrent) : null;

      setRouteData({
        origin: {
          coordinates: originCoords,
          label: fromPlace || 'Origin',
        },
        destination: {
          coordinates: destCoords,
          label: toPlace || 'Destination',
        },
        stopover:
          stopoverPlace && stopoverCoords
            ? { coordinates: stopoverCoords, label: stopoverPlace }
            : null,
        current:
          !delivered && currentPlaceCandidate && currentCoords
            ? { coordinates: currentCoords, label: currentPlaceCandidate }
            : null,
      });
    };

    void resolve();

    return () => {
      cancelled = true;
    };
  }, [shipment, fromPlace, toPlace, descendingUpdates, stopoverEvent, atStopover, delivered]);

  // Initialize Mapbox GL instance with mercator projection (exact main.ts match)
  useEffect(() => {
    if (!shipment || !mapboxToken || !canvasRef.current) {
      if (dashFrameRef.current) cancelAnimationFrame(dashFrameRef.current);
      dashFrameRef.current = 0;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      setMapReady(false);
      return;
    }

    if (mapRef.current) return;

    setMapError('');
    mapboxgl.accessToken = mapboxToken;
    const map = new mapboxgl.Map({
      container: canvasRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [0, 20],
      zoom: 1.5,
      projection: 'mercator',
    });
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    let settled = false;
    const timeout = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        setMapError('The map took too long to load.');
      }
    }, 20000);

    map.on('error', (event) => {
      if (settled) return;
      const msg =
        event && typeof event === 'object' && 'error' in event && event.error instanceof Error
          ? event.error.message
          : '';
      if (msg) {
        settled = true;
        window.clearTimeout(timeout);
        setMapError(`Unable to load interactive map (${msg}).`);
      }
    });

    map.once('load', () => {
      settled = true;
      window.clearTimeout(timeout);
      setMapReady(true);
    });

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(canvasRef.current);
    mapRef.current = map;

    return () => {
      window.clearTimeout(timeout);
      ro.disconnect();
      if (dashFrameRef.current) cancelAnimationFrame(dashFrameRef.current);
      dashFrameRef.current = 0;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [shipment, mapboxToken]);

  // Draw completed & remaining lines, animated dash, pins, and fitBounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !shipment || !routeData) return;

    let cancelled = false;

    const clearMapRoute = () => {
      if (dashFrameRef.current) cancelAnimationFrame(dashFrameRef.current);
      dashFrameRef.current = 0;
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      for (const layer of [REMAINING_LINE, COMPLETED_LINE, COMPLETED_CASING]) {
        if (map.getLayer(layer)) map.removeLayer(layer);
      }
      for (const source of [COMPLETED_SOURCE, REMAINING_SOURCE]) {
        if (map.getSource(source)) map.removeSource(source);
      }
    };

    const draw = async () => {
      clearMapRoute();

      const styles = canvasRef.current ? getComputedStyle(canvasRef.current) : null;
      const readToken = (name: string, fallback: string) =>
        styles?.getPropertyValue(name).trim() || fallback;
      const completeColor = readToken('--hlive-complete', '#438a68');
      const completeCasing = readToken('--hlive-complete-casing', '#275b45');
      const remainingColor = readToken('--hlive-remaining', '#ff5d18');

      const origin = routeData.origin.coordinates;
      const destination = routeData.destination.coordinates;
      const stopover = routeData.stopover?.coordinates ?? null;
      const current = atStopover && stopover ? stopover : routeData.current?.coordinates ?? null;
      const currentLabel = atStopover && routeData.stopover
        ? routeData.stopover.label
        : routeData.current?.label ?? '';

      const knownPlace =
        currentLabel && normalizedStatus(currentLabel) !== statusNorm ? currentLabel : '';
      const currentText = knownPlace ? `${shipment.status} · ${knownPlace}` : shipment.status;
      let currentIcon: IconName = transportIcon(shipment.mode || '');
      let currentPopupTitle = 'Current location';
      if (atStopover) {
        currentIcon = 'stopover';
        currentPopupTitle = 'At stopover';
      } else if (statusNorm === 'held by customs') {
        currentIcon = 'alert';
        currentPopupTitle = 'Held by customs';
      } else if (statusNorm === 'out for delivery' || statusNorm === 'failed delivery') {
        currentIcon = 'truck';
      }

      const addPin = (
        kind: string,
        name: IconName,
        coordinates: LngLat,
        title: string,
        text: string,
        size = 18,
        pulse = false
      ) => {
        const el = createPinElement(kind, name, size);
        if (pulse) {
          el.dataset.status = statusNorm.replaceAll(' ', '-');
          el.classList.add('htx-live-pin-pulse');
        }
        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat(coordinates)
          .setPopup(
            new mapboxgl.Popup({ offset: 26 }).setDOMContent(
              createPopupContent(title, text, coordinates)
            )
          )
          .addTo(map);
        markersRef.current.push(marker);
      };

      addPin('origin', 'package', origin, 'Origin', routeData.origin.label);
      if (stopover && routeData.stopover) {
        addPin('stopover', 'stopover', stopover, 'Stopover', routeData.stopover.label);
      }
      addPin(
        delivered ? 'delivered' : 'destination',
        delivered ? 'delivered' : 'pin',
        destination,
        delivered ? 'Delivered' : 'Destination',
        routeData.destination.label
      );
      if (current && !delivered) {
        addPin('current', currentIcon, current, currentPopupTitle, currentText, 20, true);
      }

      const stopoverVisited =
        stopover !== null &&
        (delivered ||
          (current !== null && sameCoordinates(current, stopover)) ||
          Boolean(stopoverEvent) ||
          ['held by customs', 'out for delivery', 'failed delivery'].includes(statusNorm));

      let completed: LngLat[] = [];
      let remaining: LngLat[] = [];
      if (delivered) {
        completed = [origin, ...(stopover ? [stopover] : []), destination];
      } else if (current) {
        if (stopover && stopoverVisited && !sameCoordinates(current, stopover)) {
          completed = [origin, stopover, current];
          remaining = [current, destination];
        } else if (stopover && !stopoverVisited) {
          completed = [origin, current];
          remaining = [current, stopover, destination];
        } else if (stopover) {
          completed = [origin, stopover];
          remaining = [stopover, destination];
        } else {
          completed = [origin, current];
          remaining = [current, destination];
        }
      } else {
        remaining = [origin, ...(stopover ? [stopover] : []), destination];
      }

      const isRoad = transportIcon(shipment.mode || '') === 'truck';
      [completed, remaining] = await Promise.all([
        expandPath(completed, isRoad, mapboxToken),
        expandPath(remaining, isRoad, mapboxToken),
      ]);

      if (cancelled || mapRef.current !== map) return;

      const lineData = (coordinates: LngLat[]) => ({
        type: 'Feature' as const,
        properties: {},
        geometry: { type: 'LineString' as const, coordinates },
      });
      const layout = { 'line-join': 'round' as const, 'line-cap': 'round' as const };

      if (completed.length > 1) {
        map.addSource(COMPLETED_SOURCE, { type: 'geojson', data: lineData(completed) });
        map.addLayer({
          id: COMPLETED_CASING,
          type: 'line',
          source: COMPLETED_SOURCE,
          layout,
          paint: { 'line-color': completeCasing, 'line-width': 7, 'line-opacity': 0.35 },
        });
        map.addLayer({
          id: COMPLETED_LINE,
          type: 'line',
          source: COMPLETED_SOURCE,
          layout,
          paint: { 'line-color': completeColor, 'line-width': 4 },
        });
      }

      if (remaining.length > 1) {
        map.addSource(REMAINING_SOURCE, { type: 'geojson', data: lineData(remaining) });
        map.addLayer({
          id: REMAINING_LINE,
          type: 'line',
          source: REMAINING_SOURCE,
          layout: { 'line-join': 'round', 'line-cap': 'butt' },
          paint: {
            'line-color': remainingColor,
            'line-width': 4,
            'line-dasharray': DASH_SEQUENCE[0],
            'line-opacity': 0.85,
          },
        });

        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          let lastStep = -1;
          const tick = (time: number) => {
            if (cancelled || mapRef.current !== map || !map.getLayer(REMAINING_LINE)) {
              dashFrameRef.current = 0;
              return;
            }
            const step = Math.floor(time / 70) % DASH_SEQUENCE.length;
            if (step !== lastStep) {
              map.setPaintProperty(REMAINING_LINE, 'line-dasharray', DASH_SEQUENCE[step]);
              lastStep = step;
            }
            dashFrameRef.current = requestAnimationFrame(tick);
          };
          dashFrameRef.current = requestAnimationFrame(tick);
        }
      }

      const bounds = new mapboxgl.LngLatBounds(origin, origin);
      [stopover, current, destination].forEach((point) => {
        if (point) bounds.extend(point);
      });
      map.resize();
      map.fitBounds(bounds, { padding: 80, maxZoom: 8, duration: 800 });
    };

    void draw();

    return () => {
      cancelled = true;
      clearMapRoute();
    };
  }, [shipment, routeData, mapReady, mapboxToken, delivered, statusNorm, atStopover, stopoverEvent]);

  const currentLegendText = useMemo(() => {
    if (!shipment || delivered || !routeData?.current) return '';
    const place = (atStopover && routeData.stopover?.label) || routeData.current.label;
    const known = place && normalizedStatus(place) !== statusNorm ? place : '';
    return known ? `${shipment.status} · ${known}` : shipment.status;
  }, [shipment, delivered, routeData, atStopover, statusNorm]);

  if (!shipment) {
    return (
      <div
        className="htx-tracking-map htx-live-map"
        aria-label="Shipment route map will appear after a tracking reference is entered"
        aria-live="polite"
      >
        <div className="htx-map-placeholder" aria-hidden="true">
          <span className="htx-map-route-line" />
          <span className="htx-map-pin htx-map-pin-start" />
          <span className="htx-map-pin htx-map-pin-end" />
          <span className="htx-map-placeholder-copy">
            Route map appears with shipment details
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="htx-tracking-map htx-live-map"
      aria-label={`Route map for shipment ${shipment.tracking}`}
      aria-live="polite"
    >
      {mapboxToken ? (
        <>
          <div ref={canvasRef} className="htx-live-map-canvas" />
          <p
            className="htx-live-map-note"
            data-kind={mapError ? 'error' : 'loading'}
            hidden={mapReady && !mapError}
          >
            {mapError || 'Loading the shipment route…'}
          </p>
        </>
      ) : (
        <div className="htx-map-placeholder">
          <span className="htx-map-route-line" />
          <span className="htx-map-pin htx-map-pin-start" title={fromPlace} />
          <span className="htx-map-pin htx-map-pin-end" title={toPlace} />
          <span className="htx-map-placeholder-copy">
            {fromPlace} — {toPlace}
          </span>
        </div>
      )}

      <div className="htx-live-legend">
        <div className="htx-live-legend-item" data-kind="origin">
          <span className="htx-live-legend-dot" />
          <strong>Origin</strong>
          <span>{fromPlace}</span>
        </div>
        {routeData?.stopover && (
          <div className="htx-live-legend-item" data-kind="stopover">
            <span className="htx-live-legend-dot" />
            <strong>Stopover</strong>
            <span>{routeData.stopover.label}</span>
          </div>
        )}
        {currentLegendText && (
          <div className="htx-live-legend-item" data-kind="current">
            <span className="htx-live-legend-dot" />
            <strong>Current</strong>
            <span>{currentLegendText}</span>
          </div>
        )}
        <div
          className="htx-live-legend-item"
          data-kind={delivered ? 'delivered' : 'destination'}
        >
          <span className="htx-live-legend-dot" />
          <strong>{delivered ? 'Delivered' : 'Destination'}</strong>
          <span>{toPlace}</span>
        </div>
      </div>
    </div>
  );
}
