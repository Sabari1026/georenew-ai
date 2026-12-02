// src/components/MapView.tsx
import React, { useEffect, useState } from 'react';
import {
  MapContainer,
  TileLayer,
  WMSTileLayer,
  Marker,
  Popup,
  Circle,
  useMap,
  useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import { Loader2 } from 'lucide-react';
import {
  GlobalLocation,
  GlobalSiteAnalysis,
  SiteAssessment
} from '../types';
import { getAllSites, siteToGlobalLocation } from '../services/siteAssessmentService';
import { reverseGeocodeGlobal } from '../services/geocodingService';
import { MapControls, BasemapMode, MapOverlayMode } from './MapControls';
import { StatusLegend } from './StatusLegend';
import { formatCoordinateDisplay, normalizeLongitude } from '../utils/dataValidation';
import './MapView.css';

interface MapViewProps {
  currentLocation: GlobalLocation;
  analysis: GlobalSiteAnalysis | null;
  isAnalyzing: boolean;
  onSelectLocation: (location: GlobalLocation) => void;
  isMapExpanded: boolean;
  onToggleExpand: () => void;
}

const WORLD_CENTER: [number, number] = [20.0, 10.0];
const WORLD_OVERVIEW_ZOOM = 2;

function MapController({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, zoom, { duration: 1.0 });
  }, [center, zoom, map]);
  return null;
}

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, normalizeLongitude(e.latlng.lng));
    }
  });
  return null;
}

function getRecommendationColor(rec?: string): string {
  if (!rec) return '#059669';
  const upper = rec.toUpperCase();
  if (upper === 'SOLAR' || upper.includes('SOLAR RECOMMENDED')) return '#eab308';
  if (upper === 'WIND' || upper.includes('WIND RECOMMENDED')) return '#0284c7';
  if (upper === 'HYBRID' || upper.includes('BOTH TECHNOLOGIES')) return '#059669';
  if (upper === 'UNSUITABLE' || upper.includes('NEITHER')) return '#ef4444';
  if (upper.includes('LIMITED')) return '#f97316';
  return '#64748b';
}

function createBenchmarkMarkerIcon(site: SiteAssessment, activeLayer: MapOverlayMode): L.DivIcon {
  let bgColor = getRecommendationColor(site.overallRecommendation);
  if (activeLayer === 'solar') {
    bgColor = site.solarGhiKwhM2Day >= 5.8 ? '#b45309' : site.solarGhiKwhM2Day >= 5.0 ? '#f59e0b' : '#fef08a';
  } else if (activeLayer === 'wind') {
    bgColor = site.windSpeed100mMps >= 7.5 ? '#1e3a8a' : site.windSpeed100mMps >= 6.0 ? '#0284c7' : '#bae6fd';
  } else if (activeLayer === 'hybrid') {
    bgColor =
      site.solarSuitabilityScore >= 65 && site.windSuitabilityScore >= 65
        ? '#059669'
        : '#94a3b8';
  }

  const html = `
    <div class="custom-map-marker benchmark-marker" style="background-color: ${bgColor}; width: 16px; height: 16px;">
    </div>
  `;

  return L.divIcon({
    html,
    className: 'leaflet-custom-marker-wrapper',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10]
  });
}

function createSelectedGlobalMarkerIcon(
  analysis: GlobalSiteAnalysis | null,
  activeLayer: MapOverlayMode
): L.DivIcon {
  let bgColor = '#059669';
  if (analysis) {
    if (activeLayer === 'solar') {
      const ghi = analysis.solar.ghiKwhM2Day ?? 0;
      bgColor = ghi >= 5.5 ? '#b45309' : ghi >= 4.0 ? '#f59e0b' : '#fde047';
    } else if (activeLayer === 'wind') {
      const ws = analysis.wind.hubHeightWindSpeedMps ?? 0;
      bgColor = ws >= 7.5 ? '#1e3a8a' : ws >= 5.5 ? '#0284c7' : '#7dd3fc';
    } else {
      bgColor = getRecommendationColor(analysis.decision.recommendation);
    }
  }

  const html = `
    <div class="custom-map-marker marker-selected" style="background-color: ${bgColor};">
      <div class="marker-pulse-ring" style="border-color: ${bgColor};"></div>
      <span class="marker-symbol">★</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'leaflet-custom-marker-wrapper',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16]
  });
}

export const MapView: React.FC<MapViewProps> = ({
  currentLocation,
  analysis,
  isAnalyzing,
  onSelectLocation,
  isMapExpanded,
  onToggleExpand
}) => {
  const [basemap, setBasemap] = useState<BasemapMode>('street');
  const [activeLayer, setActiveLayer] = useState<MapOverlayMode>('standard');
  const [showBenchmarks, setShowBenchmarks] = useState<boolean>(false);
  const [showLegend, setShowLegend] = useState<boolean>(true);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    currentLocation.latitude,
    currentLocation.longitude
  ]);
  const [mapZoom, setMapZoom] = useState<number>(8);
  const [clickStatusMsg, setClickStatusMsg] = useState<string | null>(null);

  const benchmarkSites = getAllSites();

  useEffect(() => {
    setMapCenter([currentLocation.latitude, currentLocation.longitude]);
    setMapZoom((prev) => (prev < 6 ? 8 : prev));
  }, [currentLocation.latitude, currentLocation.longitude]);

  const handleMapClick = async (lat: number, lng: number) => {
    const cleanLat = Number(lat.toFixed(5));
    const cleanLng = normalizeLongitude(lng);
    setClickStatusMsg(`Resolving ${formatCoordinateDisplay(cleanLat, cleanLng)}...`);

    try {
      const rev = await reverseGeocodeGlobal(cleanLat, cleanLng);
      onSelectLocation({
        id: `GLOBAL-${cleanLat.toFixed(4)}-${cleanLng.toFixed(4)}`,
        name: rev.name,
        displayName: rev.displayName,
        country: rev.country,
        countryCode: rev.countryCode,
        adminRegion: rev.adminRegion,
        district: rev.district,
        latitude: cleanLat,
        longitude: cleanLng,
        source: 'Global Map Click'
      });
    } finally {
      setTimeout(() => setClickStatusMsg(null), 1800);
    }
  };

  const resetToWorld = () => {
    setMapCenter(WORLD_CENTER);
    setMapZoom(WORLD_OVERVIEW_ZOOM);
  };

  const locateSelected = () => {
    setMapCenter([currentLocation.latitude, currentLocation.longitude]);
    setMapZoom(9);
  };

  const selectedColor = analysis
    ? getRecommendationColor(analysis.decision.recommendation)
    : '#059669';

  return (
    <div className={`map-view-wrapper ${isMapExpanded ? 'expanded' : ''}`}>
      {(clickStatusMsg || isAnalyzing) && (
        <div className="map-alert-banner no-print">
          <Loader2 size={14} className="loading-spinner" />
          <span>
            {clickStatusMsg || `Fetching environmental intelligence for ${currentLocation.name}...`}
          </span>
        </div>
      )}

      <MapControls
        onResetToWorld={resetToWorld}
        onLocateSelected={locateSelected}
        basemap={basemap}
        onChangeBasemap={setBasemap}
        activeLayer={activeLayer}
        onChangeLayer={setActiveLayer}
        showBenchmarks={showBenchmarks}
        onToggleBenchmarks={() => setShowBenchmarks((v) => !v)}
        showLegend={showLegend}
        onToggleLegend={() => setShowLegend((v) => !v)}
        isExpanded={isMapExpanded}
        onToggleExpand={onToggleExpand}
      />

      {showLegend && (
        <StatusLegend activeLayer={activeLayer} onClose={() => setShowLegend(false)} />
      )}

      {/* Selected Global Location & Coordinate Pill */}
      <div className="map-coordinate-pill no-print">
        <span>
          <strong>{currentLocation.name}</strong> •{' '}
          {formatCoordinateDisplay(currentLocation.latitude, currentLocation.longitude)}
        </span>
        <span className="coord-state">{currentLocation.country}</span>
      </div>

      <MapContainer
        center={[currentLocation.latitude, currentLocation.longitude]}
        zoom={8}
        minZoom={2}
        maxZoom={18}
        worldCopyJump={true}
        zoomControl={false}
        scrollWheelZoom={true}
        className="leaflet-map-canvas"
      >
        <MapController center={mapCenter} zoom={mapZoom} />
        <MapClickHandler onMapClick={handleMapClick} />

        {/* Basemap Tile Layers */}
        {basemap === 'street' && (
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
        )}

        {basemap === 'satellite' && (
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            maxZoom={18}
          />
        )}

        {basemap === 'terrain' && (
          <TileLayer
            attribution='Map data: &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>, SRTM | Style: &copy; <a href="https://opentopomap.org" target="_blank" rel="noreferrer">OpenTopoMap</a>'
            url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
            maxZoom={17}
          />
        )}

        {/* ESA WorldCover 2021 Global 10m WMS Overlay */}
        {activeLayer === 'landcover' && (
          <WMSTileLayer
            url="https://services.terrascope.be/wms/v2"
            layers="WORLDCOVER_2021_MAP"
            format="image/png"
            transparent={true}
            opacity={0.55}
            attribution="&copy; ESA WorldCover project 2021 / Copernicus Sentinel data"
          />
        )}

        {/* Regional Screening Overlay Ring around Selected Global Point */}
        {analysis && (activeLayer === 'solar' || activeLayer === 'wind' || activeLayer === 'hybrid') && (
          <Circle
            center={[currentLocation.latitude, currentLocation.longitude]}
            radius={8000}
            pathOptions={{
              color:
                activeLayer === 'solar'
                  ? '#f59e0b'
                  : activeLayer === 'wind'
                  ? '#0284c7'
                  : selectedColor,
              fillColor:
                activeLayer === 'solar'
                  ? '#fbbf24'
                  : activeLayer === 'wind'
                  ? '#38bdf8'
                  : selectedColor,
              fillOpacity: 0.22,
              weight: 2
            }}
          />
        )}

        {/* Selected Global Location Marker */}
        <Marker
          position={[currentLocation.latitude, currentLocation.longitude]}
          icon={createSelectedGlobalMarkerIcon(analysis, activeLayer)}
          zIndexOffset={1000}
        >
          <Popup>
            <div className="site-popup-card">
              <div className="popup-site-name">{currentLocation.name}</div>
              <div className="popup-location-sub">
                {[currentLocation.adminRegion, currentLocation.country].filter(Boolean).join(', ')}
              </div>

              {analysis ? (
                <>
                  <div className="badge badge-rec rec-both">
                    {analysis.decision.recommendation}
                  </div>
                  <div className="popup-metrics-grid">
                    <div className="popup-metric">
                      <span className="metric-lbl">Solar GHI</span>
                      <strong className="metric-val">
                        {analysis.solar.ghiKwhM2Day !== null
                          ? `${analysis.solar.ghiKwhM2Day.toFixed(2)} kWh/m²/d`
                          : 'Unavailable'}
                      </strong>
                    </div>
                    <div className="popup-metric">
                      <span className="metric-lbl">Wind (Hub)</span>
                      <strong className="metric-val">
                        {analysis.wind.hubHeightWindSpeedMps !== null
                          ? `${analysis.wind.hubHeightWindSpeedMps.toFixed(1)} m/s`
                          : 'Unavailable'}
                      </strong>
                    </div>
                    <div className="popup-metric">
                      <span className="metric-lbl">Solar / Wind</span>
                      <strong className="metric-val">
                        {analysis.solar.solarScore} / {analysis.wind.windScore}
                      </strong>
                    </div>
                    <div className="popup-metric">
                      <span className="metric-lbl">Elevation</span>
                      <strong className="metric-val">
                        {analysis.bundle.elevation.elevationM !== null
                          ? `${analysis.bundle.elevation.elevationM} m`
                          : 'N/A'}
                      </strong>
                    </div>
                  </div>
                </>
              ) : (
                <div className="popup-location-sub">Analyzing environmental telemetry...</div>
              )}
            </div>
          </Popup>
        </Marker>

        {/* Optional Reference Atlas Markers */}
        {showBenchmarks &&
          benchmarkSites.map((site) => (
            <Marker
              key={site.id}
              position={[site.latitude, site.longitude]}
              icon={createBenchmarkMarkerIcon(site, activeLayer)}
              eventHandlers={{
                click: () => onSelectLocation(siteToGlobalLocation(site))
              }}
            >
              <Popup>
                <div className="site-popup-card">
                  <div className="popup-site-name">{site.name}</div>
                  <div className="popup-location-sub">
                    {site.district}, {site.state} (Reference Atlas)
                  </div>
                  <button
                    className="btn btn-primary btn-sm popup-action-btn"
                    onClick={() => onSelectLocation(siteToGlobalLocation(site))}
                  >
                    Run Live Global Analysis
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
};
