import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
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

const SOURCE_REMAINING = 'haultrex-route-remaining';
const LAYER_REMAINING = 'haultrex-route-remaining-line';
const SOURCE_COMPLETED = 'haultrex-route-completed';
const LAYER_COMPLETED = 'haultrex-route-completed-line';

export function ShipmentRouteMap({ shipment, updates }: ShipmentRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [resolvedStops, setResolvedStops] = useState<ResolvedStop[]>([]);

  const mapboxToken = getMapboxToken();
  const fromPlace = shipment ? formatOriginLine(shipment) : '';
  const toPlace = shipment ? formatDestinationLine(shipment) : '';
  const latestUpdate = updates[0] ?? null;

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

      const fastOrigin = matchKnownHubCoords(originQuery) || [39.8283, -98.5795];
      const fastDest = matchKnownHubCoords(destQuery) || [51.5074, -0.1278];

      const buildStops = (
        originCoords: [number, number],
        destCoords: [number, number],
        checkpointCoords: Array<[number, number] | null>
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

        chronologicalUpdates.forEach((upd, idx) => {
          const isLatest = idx === total - 1;
          const exact = checkpointCoords[idx];
          const jitterLat = exact ? (idx % 2 === 0 ? 0.012 : -0.012) * Math.floor(idx / 2) : 0;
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

        if (total === 0 && shipment.status !== 'Delivered') {
          const t = Math.max(0.15, Math.min(0.85, stage.pct / 100));
          stops.push({
            kind: 'current',
            label: `${shipment.status}`,
            sublabel: 'Estimated corridor position',
            coords: [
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
        setResolvedStops(buildStops(fastOrigin, fastDest, fastCheckpointCoords));
      }

      const [geoOrigin, geoDest, ...geoCheckpoints] = await Promise.all([
        geocodeLocation(originQuery),
        geocodeLocation(destQuery),
        ...chronologicalUpdates.map((u) => geocodeLocation(u.location)),
      ]);

      if (cancelled) return;
      setResolvedStops(
        buildStops(geoOrigin || fastOrigin, geoDest || fastDest, geoCheckpoints)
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
        style: 'mapbox://styles/mapbox/light-v11',
        center: [-40, 35],
        zoom: 1.8,
        scrollZoom: false,
        attributionControl: true,
      });

      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');

      map.on('load', () => {
        if (!map.getSource(SOURCE_REMAINING)) {
          map.addSource(SOURCE_REMAINING, {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          });
          map.addLayer({
            id: LAYER_REMAINING,
            type: 'line',
            source: SOURCE_REMAINING,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#191919',
              'line-width': 2.5,
              'line-opacity': 0.45,
              'line-dasharray': [2, 2.5],
            },
          });
        }

        if (!map.getSource(SOURCE_COMPLETED)) {
          map.addSource(SOURCE_COMPLETED, {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] },
          });
          map.addLayer({
            id: LAYER_COMPLETED,
            type: 'line',
            source: SOURCE_COMPLETED,
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#ef3b24',
              'line-width': 3.5,
              'line-opacity': 0.95,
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

    const originStop = resolvedStops[0];
    const currentIndex = resolvedStops.findIndex((s) => s.kind === 'current');

    const completedPoints =
      shipment.status === 'Delivered'
        ? resolvedStops.map((s) => s.coords)
        : currentIndex >= 0
          ? resolvedStops.slice(0, currentIndex + 1).map((s) => s.coords)
          : [originStop.coords];

    const remainingPoints =
      shipment.status === 'Delivered'
        ? []
        : currentIndex >= 0
          ? resolvedStops.slice(currentIndex).map((s) => s.coords)
          : resolvedStops.map((s) => s.coords);

    const remainingSource = map.getSource(SOURCE_REMAINING) as mapboxgl.GeoJSONSource | undefined;
    if (remainingSource) {
      remainingSource.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: remainingPoints.length >= 2 ? buildMapboxRouteArc(remainingPoints) : [],
        },
      });
    }

    const completedSource = map.getSource(SOURCE_COMPLETED) as mapboxgl.GeoJSONSource | undefined;
    if (completedSource) {
      completedSource.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: completedPoints.length >= 2 ? buildMapboxRouteArc(completedPoints) : [],
        },
      });
    }

    const bounds = new mapboxgl.LngLatBounds();

    resolvedStops.forEach((stop) => {
      const lngLat: [number, number] = [stop.coords[1], stop.coords[0]];
      bounds.extend(lngLat);

      const el = document.createElement('div');
      let title = 'Checkpoint';

      if (stop.kind === 'origin') {
        el.className = 'trk-mapbox-pin is-origin';
        title = 'Origin';
      } else if (stop.kind === 'destination') {
        el.className = `trk-mapbox-pin is-dest${
          shipment.status === 'Delivered' ? ' is-delivered' : ''
        }`;
        title = 'Destination';
      } else if (stop.kind === 'current') {
        el.className = 'trk-mapbox-beacon';
        const ring = document.createElement('span');
        ring.className = 'trk-mapbox-beacon-ring';
        const core = document.createElement('span');
        core.className = 'trk-mapbox-beacon-core';
        el.append(ring, core);
        title = 'Current checkpoint';
      } else {
        el.className = 'trk-mapbox-pin is-checkpoint';
        title = 'Checkpoint';
      }

      const popup = new mapboxgl.Popup({ offset: 14, closeButton: false }).setHTML(
        `<div style="font-family:inherit;font-size:12px;line-height:1.45;color:#191919;"><strong>${escapeHtml(
          title
        )}</strong><br/>${escapeHtml(stop.label)}${
          stop.sublabel
            ? `<br/><span style="color:#616161;">${escapeHtml(stop.sublabel)}</span>`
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
      map.fitBounds(bounds, { padding: 48, maxZoom: 6.5, duration: 0 });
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

  const mapQuery = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
    fromPlace
  )}&destination=${encodeURIComponent(toPlace)}`;
  const activeLocation = latestUpdate?.location || fromPlace;

  return (
    <div
      className={`trk-map-box${mapboxToken ? ' is-active' : ''}`}
      aria-label={`Shipment route map from ${fromPlace} to ${toPlace}`}
      aria-live="polite"
    >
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
      <div className="trk-map-meta">
        <span>
          <strong>Latest:</strong> {activeLocation}
        </span>
        <a
          className="trk-map-ext"
          href={mapQuery}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open route in Google Maps <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
