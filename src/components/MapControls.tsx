// src/components/MapControls.tsx
import React, { useState } from 'react';
import {
  Compass,
  Crosshair,
  Layers,
  Sun,
  Wind,
  Maximize2,
  Minimize2,
  HelpCircle,
  Map as MapIcon,
  ShieldAlert
} from 'lucide-react';
import './MapControls.css';

interface MapControlsProps {
  onResetToIndia: () => void;
  onLocateSelected: () => void;
  activeLayer: 'standard' | 'solar' | 'wind' | 'combined' | 'land';
  onChangeLayer: (layer: 'standard' | 'solar' | 'wind' | 'combined' | 'land') => void;
  showLegend: boolean;
  onToggleLegend: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export const MapControls: React.FC<MapControlsProps> = ({
  onResetToIndia,
  onLocateSelected,
  activeLayer,
  onChangeLayer,
  showLegend,
  onToggleLegend,
  isExpanded,
  onToggleExpand
}) => {
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  return (
    <div className="map-floating-controls no-print">
      {/* Layer selector button */}
      <div className="control-button-group">
        <button
          className={`map-ctrl-btn ${showLayerMenu ? 'active' : ''}`}
          onClick={() => setShowLayerMenu(!showLayerMenu)}
          title="Switch Map Layers (Solar, Wind, Land, Combined)"
        >
          <Layers size={18} />
          <span className="ctrl-badge">{activeLayer.slice(0, 3).toUpperCase()}</span>
        </button>

        {showLayerMenu && (
          <div className="layer-flyout-menu">
            <div className="flyout-header">Select Map Suitability Layer</div>

            <button
              className={`layer-option ${activeLayer === 'standard' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('standard');
                setShowLayerMenu(false);
              }}
            >
              <MapIcon size={16} />
              <div>
                <strong>Standard Geographic</strong>
                <span>OpenStreetMap standard tiles & all 200 sites</span>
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
                <strong>Solar Resource Suitability</strong>
                <span>Color-coded by daily solar GHI (kWh/m²/day)</span>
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
                <strong>Wind Resource Suitability</strong>
                <span>Color-coded by 100m hub-height wind speed</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'combined' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('combined');
                setShowLayerMenu(false);
              }}
            >
              <Compass size={16} />
              <div>
                <strong>Combined Solar-Wind Feasibility</strong>
                <span>Highlights co-located hybrid renewable clusters</span>
              </div>
            </button>

            <button
              className={`layer-option ${activeLayer === 'land' ? 'selected' : ''}`}
              onClick={() => {
                onChangeLayer('land');
                setShowLayerMenu(false);
              }}
            >
              <ShieldAlert size={16} />
              <div>
                <strong>Land Availability & Terrain</strong>
                <span>Hectares available, slope gradient, setbacks</span>
              </div>
            </button>
          </div>
        )}
      </div>

      {/* Recenter on Selected Site */}
      <button
        className="map-ctrl-btn"
        onClick={onLocateSelected}
        title="Recenter on Selected Location"
      >
        <Crosshair size={18} />
      </button>

      {/* Reset view to entire India */}
      <button
        className="map-ctrl-btn"
        onClick={onResetToIndia}
        title="Reset Map to Pan-India Overview"
      >
        <Compass size={18} />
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
