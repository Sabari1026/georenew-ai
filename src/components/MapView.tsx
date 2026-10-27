// src/components/MapView.tsx
import React, { useEffect, useRef, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents,
  CircleMarker
} from 'react-leaflet';
import L from 'leaflet';
import { SiteAssessment } from '../types';
import { getAllSites } from '../services/siteAssessmentService';
import { MapControls } from './MapControls';
import { StatusLegend } from './StatusLegend';
import { reverseGeocodeIndia } from '../services/geocodingService';
import {
  generateIndicativeAssessmentForCoordinate,
  isWithinIndiaBounds
} from '../data/assessmentEngine';
import './MapView.css';

interface MapViewProps {
  currentSite: SiteAssessment;
  onSelectSite: (site: SiteAssessment) => void;
  isMapExpanded: boolean;
  onToggleExpand: () => void;
}

// India Geographic Center and Bounding Box
const INDIA_CENTER: [number, number] = [22.8, 79.2];
const INDIA_INITIAL_ZOOM = 5;
const INDIA_BOUNDS: L.LatLngBoundsExpression = [
  [6.0, 68.0],
  [37.5, 97.5]
];

// Helper component to handle programmatic map center/zoom updates
function MapController({
  center,
  zoom
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.2 });
  }, [center, zoom, map]);
  return null;
}

// Helper component to capture map clicks anywhere within India
function MapClickHandler({
  onMapClick
}: {
  onMapClick: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    }
  });
  return null;
}

// Generate styled Leaflet DivIcons based on recommendation and active layer
function createMarkerIcon(
  site: SiteAssessment,
  isSelected: boolean,
  activeLayer: 'standard' | 'solar' | 'wind' | 'combined' | 'land'
): L.DivIcon {
  let bgColor = '#10b981'; // default emerald

  if (activeLayer === 'solar') {
    if (site.solarGhiKwhM2Day >= 5.8) bgColor = '#b45309'; // dark amber
    else if (site.solarGhiKwhM2Day >= 5.2) bgColor = '#f59e0b'; // amber
    else bgColor = '#fef08a'; // pale yellow
  } else if (activeLayer === 'wind') {
    if (site.windSpeed100mMps >= 7.5) bgColor = '#1e3a8a'; // deep blue
    else if (site.windSpeed100mMps >= 6.0) bgColor = '#0284c7'; // cyan blue
    else bgColor = '#bae6fd'; // pale blue
  } else {
    // Recommendation-driven color
    switch (site.overallRecommendation) {
      case 'Solar recommended':
        bgColor = '#eab308';
        break;
      case 'Wind recommended':
        bgColor = '#0284c7';
        break;
      case 'Both technologies recommended for further assessment':
        bgColor = '#059669';
        break;
      case 'Limited suitability':
        bgColor = '#f97316';
        break;
      case 'Neither recommended under current assumptions':
        bgColor = '#ef4444';
        break;
      case 'Insufficient data':
        bgColor = '#64748b';
        break;
    }
  }

  const pulseHtml = isSelected
    ? `<div class="marker-pulse-ring" style="border-color: ${bgColor};"></div>`
    : '';

  const isCustomPoint = site.id.startsWith('IN-CUSTOM');
  const innerSymbol = isCustomPoint ? '📍' : isSelected ? '★' : '';

  const html = `
    <div class="custom-map-marker ${isSelected ? 'marker-selected' : ''}" style="background-color: ${bgColor};">
      ${pulseHtml}
      <span class="marker-symbol">${innerSymbol}</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'leaflet-custom-marker-wrapper',
    iconSize: isSelected ? [32, 32] : [24, 24],
    iconAnchor: isSelected ? [16, 16] : [12, 12],
    popupAnchor: [0, -14]
  });
}

export const MapView: React.FC<MapViewProps> = ({
  currentSite,
  onSelectSite,
  isMapExpanded,
  onToggleExpand
}) => {
  const [activeLayer, setActiveLayer] = useState<'standard' | 'solar' | 'wind' | 'combined' | 'land'>('standard');
  const [showLegend, setShowLegend] = useState(true);
  const [mapCenter, setMapCenter] = useState<[number, number]>([currentSite.latitude, currentSite.longitude]);
  const [mapZoom, setMapZoom] = useState(7);
  const [clickAlert, setClickAlert] = useState<string | null>(null);

  const allSites = getAllSites();

  // Sync map center when selected site changes from outside (e.g. search)
  useEffect(() => {
    setMapCenter([currentSite.latitude, currentSite.longitude]);
  }, [currentSite]);

  // Handle direct clicks on arbitrary map coordinates
  const handleMapClick = async (lat: number, lng: number) => {
    if (!isWithinIndiaBounds(lat, lng)) {
      setClickAlert(`Coordinates (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E) fall outside India. GeoRenew AI is restricted to India.`);
      setTimeout(() => setClickAlert(null), 5000);
      return;
    }

    setClickAlert(`Evaluating clicked coordinate: ${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E...`);

    // Reverse geocode to get a human-readable name or nearest locality
    const placeName = await reverseGeocodeIndia(lat, lng);
    const newAssessment = generateIndicativeAssessmentForCoordinate(lat, lng, placeName);

    onSelectSite(newAssessment);
    setMapCenter([lat, lng]);
    setMapZoom(9);

    setTimeout(() => setClickAlert(null), 3000);
  };

  const resetToIndia = () => {
    setMapCenter(INDIA_CENTER);
    setMapZoom(INDIA_INITIAL_ZOOM);
  };

  const locateSelected = () => {
    setMapCenter([currentSite.latitude, currentSite.longitude]);
    setMapZoom(9);
  };

  return (
    <div className={`map-view-wrapper ${isMapExpanded ? 'expanded' : ''}`}>
      {clickAlert && (
        <div className="map-alert-banner no-print">
          <span>{clickAlert}</span>
        </div>
      )}

      <MapControls
        onResetToIndia={resetToIndia}
        onLocateSelected={locateSelected}
        activeLayer={activeLayer}
        onChangeLayer={setActiveLayer}
        showLegend={showLegend}
        onToggleLegend={() => setShowLegend(!showLegend)}
        isExpanded={isMapExpanded}
        onToggleExpand={onToggleExpand}
      />

      {showLegend && (
        <StatusLegend activeLayer={activeLayer} onClose={() => setShowLegend(false)} />
      )}

      {/* Lat/Long indicator for selected point */}
      <div className="map-coordinate-pill no-print">
        <span>Selected: {currentSite.latitude.toFixed(4)}°N, {currentSite.longitude.toFixed(4)}°E</span>
        <span className="coord-state">{currentSite.state}</span>
      </div>

      <MapContainer
        center={INDIA_CENTER}
        zoom={INDIA_INITIAL_ZOOM}
        minZoom={4}
        maxZoom={14}
        maxBounds={INDIA_BOUNDS}
        maxBoundsViscosity={0.8}
        zoomControl={false}
        scrollWheelZoom={true}
        className="leaflet-map-canvas"
      >
        <MapController center={mapCenter} zoom={mapZoom} />
        <MapClickHandler onMapClick={handleMapClick} />

        {/* Real OpenStreetMap Tiles */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {/* Render 200 Preloaded Indian Site Markers */}
        {allSites.map((site) => {
          const isSelected = site.id === currentSite.id;
          return (
            <Marker
              key={site.id}
              position={[site.latitude, site.longitude]}
              icon={createMarkerIcon(site, isSelected, activeLayer)}
              eventHandlers={{
                click: () => onSelectSite(site)
              }}
              zIndexOffset={isSelected ? 1000 : 1}
            >
              <Popup>
                <div className="site-popup-card">
                  <div className="popup-site-name">{site.name}</div>
                  <div className="popup-location-sub">
                    {site.district}, {site.state}
                  </div>

                  <div className={`badge badge-rec rec-${getRecClassKey(site.overallRecommendation)}`}>
                    {site.overallRecommendation}
                  </div>

                  <div className="popup-metrics-grid">
                    <div className="popup-metric">
                      <span className="metric-lbl">Solar GHI</span>
                      <strong className="metric-val">{site.solarGhiKwhM2Day} kWh/m²</strong>
                    </div>
                    <div className="popup-metric">
                      <span className="metric-lbl">Wind (100m)</span>
                      <strong className="metric-val">{site.windSpeed100mMps} m/s</strong>
                    </div>
                    <div className="popup-metric">
                      <span className="metric-lbl">Plot Area</span>
                      <strong className="metric-val">{site.landAreaHectares} ha</strong>
                    </div>
                    <div className="popup-metric">
                      <span className="metric-lbl">Confidence</span>
                      <strong className="metric-val">{site.dataConfidence}</strong>
                    </div>
                  </div>

                  <button
                    className="btn btn-primary btn-sm popup-action-btn"
                    onClick={() => onSelectSite(site)}
                  >
                    View Feasibility & Economics →
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* If user clicked an arbitrary coordinate that is not in the 200 preloaded set, render selected point */}
        {currentSite.id.startsWith('IN-CUSTOM') && (
          <Marker
            position={[currentSite.latitude, currentSite.longitude]}
            icon={createMarkerIcon(currentSite, true, activeLayer)}
            zIndexOffset={2000}
          >
            <Popup>
              <div className="site-popup-card">
                <div className="popup-site-name">{currentSite.name}</div>
                <div className="popup-location-sub">{currentSite.district}</div>
                <div className="badge badge-estimated">Indicative Coordinate Assessment</div>
                <div className="popup-metrics-grid">
                  <div className="popup-metric">
                    <span className="metric-lbl">Solar Potential</span>
                    <strong className="metric-val">{currentSite.solarGhiKwhM2Day} kWh/m²</strong>
                  </div>
                  <div className="popup-metric">
                    <span className="metric-lbl">Wind (100m)</span>
                    <strong className="metric-val">{currentSite.windSpeed100mMps} m/s</strong>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

function getRecClassKey(rec: string): string {
  if (rec.includes('Solar recommended')) return 'solar';
  if (rec.includes('Wind recommended')) return 'wind';
  if (rec.includes('Both technologies')) return 'both';
  if (rec.includes('Limited suitability')) return 'limited';
  if (rec.includes('Neither recommended')) return 'neither';
  return 'insufficient';
}
