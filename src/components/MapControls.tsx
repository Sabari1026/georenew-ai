// src/components/MapControls.tsx
import React, { useState } from 'react';
import {
  Globe,
  Crosshair,
  Layers,
  Sun,
  Wind,
  Maximize2,
  Minimize2,
  HelpCircle,
  Map as MapIcon,
  Mountain,
  Trees,
  Satellite,
  BookmarkCheck
} from 'lucide-react';
import './MapControls.css';

export type BasemapMode = 'street' | 'satellite' | 'terrain';
export type MapOverlayMode = 'standard' | 'solar' | 'wind' | 'hybrid' | 'landcover' | 'terrain';

interface MapControlsProps {
  onResetToWorld: () => void;
  onLocateSelected: () => void;
  basemap: BasemapMode;
  onChangeBasemap: (basemap: BasemapMode) => void;
  activeLayer: MapOverlayMode;
  onChangeLayer: (layer: MapOverlayMode) => void;
  showBenchmarks: boolean;
  onToggleBenchmarks: () => void;
  showLegend: boolean;
  onToggleLegend: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onResetToWorld,
  onLocateSelected,
  basemap,
  onChangeBasemap,
  activeLayer,
  onChangeLayer,
  showBenchmarks,
  onToggleBenchmarks,
  showLegend,
  onToggleLegend,
  isExpanded,
  onToggleExpand
}) => {
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  return (
    <div className="map-floating-controls no-print">
      {/* Layer & Basemap selector button */}
      <div className="control-button-group">
        <button
          className={`map-ctrl-btn ${showLayerMenu ? 'active' : ''}`}
          onClick={() => setShowLayerMenu(!showLayerMenu)}
          title="Switch Basemap & Suitability Overlays"
        >
          <Layers size={18} />
          <span className="ctrl-badge">{activeLayer.slice(0, 3).toUpperCase()}</span>
        </button>

        {showLayerMenu && (
          <div className="layer-flyout-menu">
            <div className="flyout-header">Basemap Style</div>
            <div className="basemap-pill-row">
              <button
                className={`basemap-pill ${basemap === 'street' ? 'selected' : ''}`}
                onClick={() => onChangeBasemap('street')}
              >
                <MapIcon size={12} />
                <span>Street</span>
              </button>
              <button
                className={`basemap-pill ${basemap === 'satellite' ? 'selected' : ''}`}
                onClick={() => onChangeBasemap('satellite')}
              >
                <Satellite size={12} />
                <span>Satellite</span>
              </button>
              <button
                className={`basemap-pill ${basemap === 'terrain' ? 'selected' : ''}`}
                onClick={() => onChangeBasemap('terrain')}
              >
                <Mountain size={12} />
                <span>Terrain</span>
              </button>
            </div>

            <div className="flyout-header" style={{ marginTop: 6 }}>
              Intelligence Overlay
            </div>

            <button
              className={`layer-option ${activeLayer === 'standard' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('standard');
                setShowLayerMenu(false);
              }}
            >
              <Globe size={16} />
              <div>
                <strong>Global Decision View</strong>
                <span>Recommendation colors &amp; selected site focus</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'solar' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('solar');
                setShowLayerMenu(false);
              }}
            >
              <Sun size={16} />
              <div>
                <strong>Solar Suitability Overlay</strong>
                <span>Solar GHI scale &amp; irradiation screening ring</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'wind' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('wind');
                setShowLayerMenu(false);
              }}
            >
              <Wind size={16} />
              <div>
                <strong>Wind Suitability Overlay</strong>
                <span>100m hub-height wind speed scale &amp; footprint</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'hybrid' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('hybrid');
                setShowLayerMenu(false);
              }}
            >
              <Layers size={16} />
              <div>
                <strong>Hybrid Feasibility Overlay</strong>
                <span>Combined solar + wind suitability highlights</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'landcover' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('landcover');
                setShowLayerMenu(false);
              }}
            >
              <Trees size={16} />
              <div>
                <strong>ESA WorldCover Land Cover</strong>
                <span>Global 10m sentinel land-cover WMS overlay</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'terrain' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('terrain');
                onChangeBasemap('terrain');
                setShowLayerMenu(false);
              }}
            >
              <Mountain size={16} />
              <div>
                <strong>Terrain &amp; Topographic View</strong>
                <span>Contour relief &amp; slope screening context</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Toggle 200 reference benchmark markers */}
      <button
        className={`map-ctrl-btn ${showBenchmarks ? 'active' : ''}`}
        onClick={onToggleBenchmarks}
        title={showBenchmarks ? 'Hide Curated Reference Markers' : 'Show Curated Reference Markers'}
      >
        <BookmarkCheck size={17} />
        <span className="ctrl-badge">REF</span>
      </button>

      {/* Recenter on Selected Location */}
      <button
        className="map-ctrl-btn"
        onClick={onLocateSelected}
        title="Recenter on Selected Location"
      >
        <Crosshair size={18} />
      </button>

      {/* Reset view to Global Overview */}
      <button
        className="map-ctrl-btn"
        onClick={onResetToWorld}
        title="Reset Map to Global Overview"
      >
        <Globe size={18} />
      </button>

      {/* Toggle Legend */}
      <button
        className={`map-ctrl-btn ${showLegend ? 'active' : ''}`}
        onClick={onToggleLegend}
        title="Toggle Map Legend"
      >
        <HelpCircle size={18} />
      </button>

      {/* Expand/Collapse Map View */}
      <button
        className={`map-ctrl-btn ${isExpanded ? 'active' : ''}`}
        onClick={onToggleExpand}
        title={isExpanded ? 'Collapse Map' : 'Maximize Map Canvas'}
      >
        {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
      </button>
    </div>
  );
};
