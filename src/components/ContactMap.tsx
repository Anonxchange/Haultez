import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { getMapboxToken } from '../utils/geoLookup';

// Haultrex Logistics Seattle HQ
const HQ_LNG_LAT: [number, number] = [-122.3321, 47.6062];

export function ContactMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapboxToken = getMapboxToken();

  useEffect(() => {
    if (!mapboxToken || !containerRef.current) return;

    mapboxgl.accessToken = mapboxToken;
    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: HQ_LNG_LAT,
      zoom: 13.5,
      scrollZoom: false,
      attributionControl: true,
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');

    const el = document.createElement('div');
    el.className = 'trk-mapbox-beacon';
    const ring = document.createElement('span');
    ring.className = 'trk-mapbox-beacon-ring';
    const core = document.createElement('span');
    core.className = 'trk-mapbox-beacon-core';
    el.append(ring, core);

    const popup = new mapboxgl.Popup({ offset: 16 }).setHTML(
      '<div style="font-family:inherit;font-size:12px;line-height:1.45;color:#191919;"><strong>Haultrex Logistics HQ</strong><br/>427 Harborview Ave<br/>Seattle, WA 98101</div>'
    );

    new mapboxgl.Marker({ element: el }).setLngLat(HQ_LNG_LAT).setPopup(popup).addTo(map);

    return () => {
      map.remove();
    };
  }, [mapboxToken]);

  if (!mapboxToken) {
    return (
      <div
        style={{
          width: '100%',
          height: '638px',
          background:
            'radial-gradient(circle at 30% 35%, rgba(239, 59, 36, 0.16), transparent 45%), linear-gradient(135deg, #181818 0%, #101010 100%)',
          color: '#f3f1ec',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '2rem',
          gap: '0.75rem',
        }}
      >
        <div style={{ fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#ef3b24', fontWeight: 600 }}>
          Head Office · Mapbox
        </div>
        <div style={{ fontSize: '1.35rem', fontWeight: 600 }}>
          427 Harborview Ave, Seattle, WA 98101
        </div>
        <div style={{ fontSize: '0.9rem', color: 'rgba(243,241,236,0.72)', maxWidth: '30rem' }}>
          Add <code style={{ fontFamily: 'monospace' }}>VITE_MAPBOX_ACCESS_TOKEN</code> in Settings → Secrets to display the interactive Mapbox headquarters map.
        </div>
      </div>
    );
  }

  return <div ref={containerRef} style={{ width: '100%', height: '638px' }} />;
}
