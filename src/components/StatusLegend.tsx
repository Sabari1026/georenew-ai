// src/components/StatusLegend.tsx
import React from 'react';
import { Layers, Globe } from 'lucide-react';
import { MapOverlayMode } from './MapControls';
import './StatusLegend.css';

interface StatusLegendProps {
  activeLayer: MapOverlayMode;
  onClose?: () => void;
}

export const StatusLegend: React.FC<StatusLegendProps> = ({ activeLayer, onClose }) => {
  return (
    <div className="status-legend-card no-print">
      <div className="legend-header">
        <div className="legend-title">
          <Layers size={14} />
          <span>Layer Legend: {activeLayer.toUpperCase()}</span>
        </div>
        {onClose && (
          <button className="legend-close-btn" onClick={onClose} aria-label="Close legend">
            ×
          </button>
        )}
      </div>

      <div className="legend-items-list">
        {activeLayer === 'solar' && (
          <div className="legend-scale-section">
            <div className="scale-title">Daily Solar GHI (kWh/m²/day)</div>
            <div className="gradient-bar solar-gradient"></div>
            <div className="scale-labels">
              <span>&lt; 3.5 (Low)</span>
              <span>4.8 (Moderate)</span>
              <span>6.0+ (High)</span>
            </div>
          </div>
        )}

        {activeLayer === 'wind' && (
          <div className="legend-scale-section">
            <div className="scale-title">100m Hub-Height Wind Speed (m/s)</div>
            <div className="gradient-bar wind-gradient"></div>
            <div className="scale-labels">
              <span>&lt; 4.5 (Low)</span>
              <span>6.5 (Viable)</span>
              <span>8.5+ (Prime)</span>
            </div>
          </div>
        )}

        {activeLayer === 'landcover' && (
          <div className="legend-scale-section">
            <div className="scale-title">ESA WorldCover 2021 Classes</div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#006400' }}></span><span>Tree cover</span></div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#ffbb22' }}></span><span>Shrubland</span></div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#ffff4c' }}></span><span>Grassland</span></div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#f096ff' }}></span><span>Cropland</span></div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#fa0000' }}></span><span>Built-up</span></div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#b4b4b4' }}></span><span>Bare / sparse vegetation</span></div>
            <div className="legend-category-row"><span className="dot" style={{ background: '#0064c8' }}></span><span>Permanent water / Wetland</span></div>
          </div>
        )}

        {activeLayer !== 'landcover' && (
          <>
            <div className="legend-category-row">
              <span className="dot dot-solar"></span>
              <span className="label">SOLAR Recommended</span>
            </div>
            <div className="legend-category-row">
              <span className="dot dot-wind"></span>
              <span className="label">WIND Recommended</span>
            </div>
            <div className="legend-category-row">
              <span className="dot dot-both"></span>
              <span className="label">HYBRID (Solar + Wind)</span>
            </div>
            <div className="legend-category-row">
              <span className="dot dot-neither"></span>
              <span className="label">UNSUITABLE / Constrained</span>
            </div>
            <div className="legend-category-row">
              <span className="dot dot-insufficient"></span>
              <span className="label">Pending / Unavailable Data</span>
            </div>
          </>
        )}
      </div>

      <div className="legend-footer-note">
        <Globe size={12} />
        <span>Click anywhere globally to analyze</span>
      </div>
    </div>
  );
};
