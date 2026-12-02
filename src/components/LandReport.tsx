// src/components/LandReport.tsx
import React from 'react';
import {
  ShieldAlert,
  Mountain,
  Trees,
  Zap,
  Compass,
  AlertCircle,
  FileText,
  Route
} from 'lucide-react';
import { GlobalEnvironmentalBundle, LandSuitabilityResult } from '../types';
import { DataStatusBadge } from './DataStatusBadge';
import './LandReport.css';

interface LandReportProps {
  bundle: GlobalEnvironmentalBundle;
  land: LandSuitabilityResult;
}

export const LandReport: React.FC<LandReportProps> = ({ bundle, land }) => {
  const { elevation, landCover, infrastructure } = bundle;

  return (
    <div className="land-report-card ui-card">
      <div className="card-header-row">
        <div className="header-title-group">
          <Mountain size={16} className="section-icon" />
          <h4>Land Suitability &amp; Terrain</h4>
        </div>
        <DataStatusBadge provenance={land.provenance} compact />
      </div>

      <div className="land-primary-metrics">
        <div className="land-area-box">
          <span className="box-lbl">Solar / Wind Land Scores</span>
          <div className="area-number">
            <span className="num">{land.solarLandScore}</span>
            <span className="unit">/ {land.windLandScore} (of 100)</span>
          </div>
        </div>

        <div className="land-score-box">
          <span className="box-lbl">Overall Land Score</span>
          <div className="score-val-row">
            <span className="score-num">{land.overallLandScore}</span>
            <span className="score-max">/100</span>
          </div>
        </div>
      </div>

      <div className="land-attributes-list">
        <div className="attr-row">
          <div className="attr-name">
            <Compass size={13} />
            <span>Elevation &amp; Slope (DEM)</span>
          </div>
          <strong className="attr-val">
            {elevation.elevationM !== null ? `${elevation.elevationM} m` : 'Unavailable'} •{' '}
            {elevation.slopeDegrees !== null
              ? `${elevation.slopeDegrees}° (${elevation.aspectLabel})`
              : 'Slope Unavailable'}
          </strong>
        </div>

        <div className="attr-row">
          <div className="attr-name">
            <Trees size={13} />
            <span>Land Cover (ESA / Screening)</span>
          </div>
          <strong className="attr-val">{landCover.primaryClass}</strong>
        </div>

        <div className="attr-row">
          <div className="attr-name">
            <Zap size={13} />
            <span>Mapped Power Infra (OSM)</span>
          </div>
          <strong className="attr-val">
            {infrastructure.nearestPowerInfraKm !== null
              ? `~${infrastructure.nearestPowerInfraKm} km (${infrastructure.powerFeatureCount} features)`
              : infrastructure.provenance.status === 'UNAVAILABLE'
              ? 'Unavailable'
              : 'None mapped <= 15 km'}
          </strong>
        </div>

        <div className="attr-row">
          <div className="attr-name">
            <Route size={13} />
            <span>Nearest Road / Settlement</span>
          </div>
          <strong className="attr-val">
            {infrastructure.nearestRoadKm !== null ? `Road ~${infrastructure.nearestRoadKm} km` : 'Road N/A'} •{' '}
            {infrastructure.nearestSettlementKm !== null ? `Town ~${infrastructure.nearestSettlementKm} km` : 'Town N/A'}
          </strong>
        </div>
      </div>

      {land.excluded && land.exclusionReasons.length > 0 && (
        <div className="land-disclaimer-banner" style={{ borderColor: 'var(--status-danger)', background: 'var(--status-danger-bg)' }}>
          <ShieldAlert size={14} className="disclaimer-icon" style={{ color: 'var(--status-danger)' }} />
          <div className="disclaimer-text">
            <strong style={{ color: 'var(--status-danger)' }}>Hard Exclusion Triggered</strong>
            <p>{land.exclusionReasons.join(' ')}</p>
          </div>
        </div>
      )}

      <div className="land-disclaimer-banner">
        <AlertCircle size={14} className="disclaimer-icon" />
        <div className="disclaimer-text">
          <strong>Regional Screening Notice</strong>
          <p>{land.screeningNotice} {landCover.precisionNote}</p>
        </div>
      </div>

      <div className="land-card-footer">
        <div className="provenance-tag">
          <FileText size={11} />
          <span>{elevation.provenance.status}</span>
        </div>
        <span className="source-label">{landCover.provenance.source}</span>
      </div>
    </div>
  );
};
