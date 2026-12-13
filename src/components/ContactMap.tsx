import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Haultrex Logistics Seattle HQ
const HQ_LAT_LNG: [number, number] = [47.6062, -122.3321];

export function ContactMap() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: HQ_LAT_LNG,
      zoom: 14,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const beaconIcon = L.divIcon({
      className: 'trk-mapbox-beacon',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -14],
      html: '<span class="trk-mapbox-beacon-ring"></span><span class="trk-mapbox-beacon-core"></span>',
    });

    L.marker(HQ_LAT_LNG, { icon: beaconIcon })
      .addTo(map)
      .bindPopup(
        '<div style="font-family:inherit;font-size:12px;line-height:1.45;color:#191919;"><strong>Haultrex Logistics HQ</strong><br/>427 Harborview Ave<br/>Seattle, WA 98101</div>'
      );

    return () => {
      map.remove();
    };
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '638px', zIndex: 1 }} />;
}
