// src/components/StatusLegend.tsx
import React from 'react';
import { Layers, ShieldCheck, Sun, Wind, CheckCircle2, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';
import './StatusLegend.css';

interface StatusLegendProps {
  activeLayer: 'standard' | 'solar' | 'wind' | 'combined' | 'land';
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
              <span>3.5 (Limited)</span>
              <span>5.0 (Moderate)</span>
              <span>6.5+ (Prime)</span>
            </div>
          </div>
        )}

        {activeLayer === 'wind' && (
          <div className="legend-scale-section">
            <div className="scale-title">100m Hub-Height Wind Speed (m/s)</div>
            <div className="gradient-bar wind-gradient"></div>
            <div className="scale-labels">
              <span>&lt; 4.5 (Sub-economic)</span>
              <span>6.5 (Viable)</span>
              <span>8.5+ (High-yield)</span>
            </div>
          </div>
        )}

        <div className="legend-category-row">
          <span className="dot dot-solar"></span>
          <span className="label">Solar Recommended</span>
        </div>
        <div className="legend-category-row">
          <span className="dot dot-wind"></span>
          <span className="label">Wind Recommended</span>
        </div>
        <div className="legend-category-row">
          <span className="dot dot-both"></span>
          <span className="label">Solar & Wind Combined</span>
        </div>
        <div className="legend-category-row">
          <span className="dot dot-limited"></span>
          <span className="label">Limited Suitability / Terrain</span>
        </div>
        <div className="legend-category-row">
          <span className="dot dot-neither"></span>
          <span className="label">Neither Recommended</span>
        </div>
        <div className="legend-category-row">
          <span className="dot dot-insufficient"></span>
          <span className="label">Insufficient Data</span>
        </div>
      </div>

      <div className="legend-footer-note">
        <ShieldCheck size={12} />
        <span>200 Verified Indian Benchmarks</span>
      </div>
    </div>
  );
};
