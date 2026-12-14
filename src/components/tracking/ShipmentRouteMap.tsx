import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  formatDestinationLine,
  formatOriginLine,
  getTrackingStage,
  type Shipment,
  type TrackingUpdate,
} from '../../data/shipmentRepository';
import {
  buildMapboxRouteArc,
  geocodeLocation,
  getMapboxToken,
  matchKnownHubCoords,
} from '../../utils/geoLookup';

interface ResolvedStop {
  kind: 'origin' | 'checkpoint' | 'current' | 'destination';
  label: string;
  sublabel?: string;
  coords: [number, number]; // [lat, lng]
}

interface ShipmentRouteMapProps {
  shipment: Shipment | null;
  updates: TrackingUpdate[];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] || ch;
  });
}

function formatCheckpointDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const SOURCE_CORRIDOR = 'haultrex-route-corridor';
const LAYER_CORRIDOR = 'haultrex-route-corridor-line';

function buildOriginPinElement(): HTMLDivElement {
  const outer = document.createElement('div');
  outer.className = 'trk-mb-badge trk-mb-badge-origin';
  outer.innerHTML = `<span class="trk-mb-badge-inner is-origin"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg></span>`;
  return outer;
}

function buildDestinationPinElement(delivered: boolean): HTMLDivElement {
  const outer = document.createElement('div');
  outer.className = 'trk-mb-badge trk-mb-badge-dest';
  outer.innerHTML = `<span class="trk-mb-badge-inner ${delivered ? 'is-delivered' : 'is-dest'}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg></span>`;
  return outer;
}

export function ShipmentRouteMap({ shipment, updates }: ShipmentRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [resolvedStops, setResolvedStops] = useState<ResolvedStop[]>([]);

  const mapboxToken = getMapboxToken();
  const fromPlace = shipment ? formatOriginLine(shipment) : '';
  const toPlace = shipment ? formatDestinationLine(shipment) : '';

  const chronologicalUpdates = useMemo(() => {
    return [...updates].sort((a, b) =>
      String(a.timestamp || '').localeCompare(String(b.timestamp || ''))
    );
  }, [updates]);

  useEffect(() => {
    if (!shipment) {
      setResolvedStops([]);
      return;
    }

    let cancelled = false;

    const resolveAll = async () => {
      const originQuery =
        [shipment.originCity, shipment.originRegion, shipment.originCountry]
          .filter(Boolean)
          .join(', ') || fromPlace;
      const destQuery =
        [shipment.destinationCity, shipment.destinationRegion, shipment.destinationCountry]
          .filter(Boolean)
          .join(', ') || toPlace;
      const explicitCurrentLoc = (shipment.currentLocation || '').trim();

      const fastOrigin = matchKnownHubCoords(originQuery) || [39.8283, -98.5795];
      const fastDest = matchKnownHubCoords(destQuery) || [51.5074, -0.1278];
      const fastExplicitCurrent = explicitCurrentLoc
        ? matchKnownHubCoords(explicitCurrentLoc)
        : null;

      const buildStops = (
        originCoords: [number, number],
        destCoords: [number, number],
        checkpointCoords: Array<[number, number] | null>,
        explicitCurrentCoords: [number, number] | null
      ): ResolvedStop[] => {
        const stops: ResolvedStop[] = [
          {
            kind: 'origin',
            label: fromPlace || 'Origin',
            sublabel: 'Origin facility',
            coords: originCoords,
          },
        ];

        const stage = getTrackingStage(shipment.status);
        const total = chronologicalUpdates.length;
        const latestUpdateLoc =
          total > 0 ? (chronologicalUpdates[total - 1]?.location || '').trim() : '';
        const hasDifferentExplicitCurrent =
          Boolean(explicitCurrentLoc) &&
          explicitCurrentLoc.toLowerCase() !== latestUpdateLoc.toLowerCase();

        chronologicalUpdates.forEach((upd, idx) => {
          const isLatest = idx === total - 1 && !hasDifferentExplicitCurrent;
          const exact = checkpointCoords[idx];
          const jitterLat = exact ? (idx % 2 === 0 ? 0.01 : -0.01) * Math.floor(idx / 2) : 0;
          const coords: [number, number] = exact
            ? [exact[0] + jitterLat, exact[1]]
            : [
                originCoords[0] + ((destCoords[0] - originCoords[0]) * (idx + 1)) / (total + 1),
                originCoords[1] + ((destCoords[1] - originCoords[1]) * (idx + 1)) / (total + 1),
              ];

          stops.push({
            kind: isLatest && shipment.status !== 'Delivered' ? 'current' : 'checkpoint',
            label: upd.location || upd.status,
            sublabel: `${upd.status} · ${formatCheckpointDate(upd.timestamp)}`,
            coords,
          });
        });

        if (hasDifferentExplicitCurrent && shipment.status !== 'Delivered') {
          const t = Math.max(0.15, Math.min(0.85, stage.pct / 100));
          stops.push({
            kind: 'current',
            label: explicitCurrentLoc,
            sublabel: `${shipment.status} · Current location`,
            coords: explicitCurrentCoords || [
              originCoords[0] + (destCoords[0] - originCoords[0]) * t,
              originCoords[1] + (destCoords[1] - originCoords[1]) * t,
            ],
          });
        } else if (total === 0 && shipment.status !== 'Delivered') {
          const t = Math.max(0.15, Math.min(0.85, stage.pct / 100));
          stops.push({
            kind: 'current',
            label: explicitCurrentLoc || `${shipment.status}`,
            sublabel: explicitCurrentLoc ? `${shipment.status} · Current location` : 'Corridor checkpoint',
            coords: explicitCurrentCoords || [
              originCoords[0] + (destCoords[0] - originCoords[0]) * t,
              originCoords[1] + (destCoords[1] - originCoords[1]) * t,
            ],
          });
        }

        stops.push({
          kind: 'destination',
          label: toPlace || 'Destination',
          sublabel:
            shipment.status === 'Delivered' ? 'Delivered destination' : 'Scheduled destination',
          coords: destCoords,
        });

        return stops;
      };

      const fastCheckpointCoords = chronologicalUpdates.map((u) =>
        matchKnownHubCoords(u.location)
      );
      if (!cancelled) {
        setResolvedStops(
          buildStops(fastOrigin, fastDest, fastCheckpointCoords, fastExplicitCurrent)
        );
      }

      const [geoOrigin, geoDest, geoExplicitCurrent, ...geoCheckpoints] = await Promise.all([
        geocodeLocation(originQuery),
        geocodeLocation(destQuery),
        explicitCurrentLoc ? geocodeLocation(explicitCurrentLoc) : Promise.resolve(null),
        ...chronologicalUpdates.map((u) => geocodeLocation(u.location)),
      ]);

      if (cancelled) return;
      setResolvedStops(
        buildStops(
          geoOrigin || fastOrigin,
          geoDest || fastDest,
          geoCheckpoints,
          geoExplicitCurrent || fastExplicitCurrent
        )
      );
    };

    void resolveAll();

    return () => {
      cancelled = true;
    };
  }, [shipment, fromPlace, toPlace, chronologicalUpdates]);

  useEffect(() => {
    if (!shipment || !mapboxToken || !containerRef.current) {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      setMapReady(false);
      return;
    }

    if (!mapRef.current) {
      mapboxgl.accessToken = mapboxToken;
      const map = new mapboxgl.Map({
        container: containerRef.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: [12, 48],
        zoom: 2.2,
        scrollZoom: false,
        attributionControl: true,
      });

      map.addControl(
        new mapboxgl.NavigationControl({ showCompass: true, visualizePitch: false }),
        'top-right'
      );

      map.on('load', () => {
        if (!map.getSource(SOURCE_CORRIDOR)) {
          map.addSource(SOURCE_CORRIDOR, {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          });
          map.addLayer({
            id: LAYER_CORRIDOR,
            type: 'line',
            source: SOURCE_CORRIDOR,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#ef3b24',
              'line-width': 4,
              'line-opacity': 0.92,
              'line-dasharray': [2.6, 2.8],
            },
          });
        }

        setMapReady(true);
      });

      mapRef.current = map;
    }
  }, [shipment, mapboxToken]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !shipment || resolvedStops.length === 0) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const allCoords = resolvedStops.map((s) => s.coords);
    const corridorSource = map.getSource(SOURCE_CORRIDOR) as mapboxgl.GeoJSONSource | undefined;
    if (corridorSource) {
      corridorSource.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: allCoords.length >= 2 ? buildMapboxRouteArc(allCoords) : [],
        },
      });
    }

    const bounds = new mapboxgl.LngLatBounds();

    resolvedStops.forEach((stop) => {
      const lngLat: [number, number] = [stop.coords[1], stop.coords[0]];
      bounds.extend(lngLat);

      let el: HTMLElement;
      let title = 'Checkpoint';

      if (stop.kind === 'origin') {
        el = buildOriginPinElement();
        title = 'Origin';
      } else if (stop.kind === 'destination') {
        el = buildDestinationPinElement(shipment.status === 'Delivered');
        title = 'Destination';
      } else if (stop.kind === 'current') {
        const wrap = document.createElement('div');
        wrap.className = 'trk-mapbox-beacon';
        const ring = document.createElement('span');
        ring.className = 'trk-mapbox-beacon-ring';
        const core = document.createElement('span');
        core.className = 'trk-mapbox-beacon-core';
        wrap.append(ring, core);
        el = wrap;
        title = 'Current checkpoint';
      } else {
        const dot = document.createElement('div');
        dot.className = 'trk-mapbox-pin is-checkpoint';
        el = dot;
        title = 'Checkpoint';
      }

      const popup = new mapboxgl.Popup({ offset: 18, closeButton: false }).setHTML(
        `<div style="font-family:inherit;font-size:12px;line-height:1.45;color:#111827;"><strong>${escapeHtml(
          title
        )}</strong><br/>${escapeHtml(stop.label)}${
          stop.sublabel
            ? `<br/><span style="color:#6b7280;">${escapeHtml(stop.sublabel)}</span>`
            : ''
        }</div>`
      );

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat(lngLat)
        .setPopup(popup)
        .addTo(map);
      markersRef.current.push(marker);
    });

    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 64, maxZoom: 6.2, duration: 0 });
    }
    map.resize();
  }, [shipment, resolvedStops, mapReady]);

  useEffect(() => {
    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  if (!shipment) {
    return (
      <div
        className="trk-map-box"
        aria-label="Shipment route map will appear after a tracking reference is entered"
        aria-live="polite"
      >
        <div className="trk-map-placeholder" aria-hidden="true">
          <div className="trk-map-grid-bg" />
          <div className="trk-map-route-preview">
            <span className="trk-map-pin" />
            <span className="trk-map-pin end" />
          </div>
          <span className="trk-map-placeholder-copy">
            Route map appears with shipment details
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="trk-route-wrapper"
      aria-label={`Shipment route map from ${fromPlace} to ${toPlace}`}
      aria-live="polite"
    >
      <div className={`trk-map-box${mapboxToken ? ' is-active' : ''}`}>
        {mapboxToken ? (
          <div ref={containerRef} className="trk-map-canvas" />
        ) : (
          <div className="trk-map-placeholder">
            <div className="trk-map-grid-bg" />
            <div className="trk-map-route-preview">
              <span className="trk-map-pin" title={fromPlace} />
              <span className="trk-map-pin end" title={toPlace} />
            </div>
            <span
              className="trk-map-placeholder-copy"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {fromPlace} <ArrowRight size={14} strokeWidth={2} aria-hidden="true" /> {toPlace}
            </span>
          </div>
        )}
      </div>

      <div className="trk-route-endpoints">
        <div className="trk-endpoint-col">
          <div className="trk-endpoint-head">
            <span className="trk-endpoint-dot is-origin" aria-hidden="true" />
            <span className="trk-endpoint-label">Origin</span>
          </div>
          <div className="trk-endpoint-place is-upper">{fromPlace}</div>
        </div>
        <div className="trk-endpoint-col">
          <div className="trk-endpoint-head">
            <span className="trk-endpoint-dot is-dest" aria-hidden="true" />
            <span className="trk-endpoint-label">Destination</span>
          </div>
          <div className="trk-endpoint-place">{toPlace}</div>
        </div>
      </div>
    </div>
  );
}
