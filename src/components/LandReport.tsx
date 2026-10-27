// src/components/LandReport.tsx
import React from 'react';
import { ShieldAlert, Mountain, Layers, Trees, Zap, Compass, AlertCircle, FileText } from 'lucide-react';
import { SiteAssessment } from '../types';
import { getLandAssessment } from '../services/landAssessmentService';
import './LandReport.css';

interface LandReportProps {
  site: SiteAssessment;
}

export const LandReport: React.FC<LandReportProps> = ({ site }) => {
  const land = getLandAssessment(site);

  return (
    <div className="land-report-card ui-card">
      <div className="card-header-row">
        <div className="header-title-group">
          <Mountain size={16} className="section-icon" />
          <h4>Land Intelligence & Terrain</h4>
        </div>
        <span className={`badge ${getConfidenceClass(land.confidence)}`}>
          {land.confidence} Confidence
        </span>
      </div>

      <div className="land-primary-metrics">
        <div className="land-area-box">
          <span className="box-lbl">Indicative Plot Area</span>
          <div className="area-number">
            <span className="num">{site.landAreaHectares}</span>
            <span className="unit">Hectares (~{Math.round(site.landAreaHectares * 2.471)} Acres)</span>
          </div>
        </div>

        <div className="land-score-box">
          <span className="box-lbl">Land Suitability Score</span>
          <div className="score-val-row">
            <span className="score-num">{site.landSuitabilityScore}</span>
            <span className="score-max">/100</span>
          </div>
        </div>
      </div>

      <div className="land-attributes-list">
        <div className="attr-row">
          <div className="attr-name">
            <Compass size={13} />
            <span>Topography & Slope</span>
          </div>
          <strong className="attr-val">{land.slopeDegreesEstimated}</strong>
        </div>

        <div className="attr-row">
          <div className="attr-name">
            <Trees size={13} />
            <span>Land-Cover Class</span>
          </div>
          <strong className="attr-val">{land.landCoverClass}</strong>
        </div>

        <div className="attr-row">
          <div className="attr-name">
            <Zap size={13} />
            <span>Grid Substation Proximity</span>
          </div>
          <strong className="attr-val">~{site.gridDistanceKm} km</strong>
        </div>

        <div className="attr-row">
          <div className="attr-name">
            <ShieldAlert size={13} />
            <span>Eco-Sensitive Buffer</span>
          </div>
          <strong className="attr-val">{site.protectedAreaBufferKm} km clearance</strong>
        </div>
      </div>

      {/* Mandatory Field Verification & Provenance Alert */}
      <div className="land-disclaimer-banner">
        <AlertCircle size={14} className="disclaimer-icon" />
        <div className="disclaimer-text">
          <strong>Field Verification Strictly Required</strong>
          <p>{land.disclaimer}</p>
        </div>
      </div>

      <div className="land-card-footer">
        <div className="provenance-tag">
          <FileText size={11} />
          <span>Cadastral Model: Simulated Parcel Profile</span>
        </div>
        <span className="source-label">{site.sourceType}</span>
      </div>
    </div>
  );
};

function getConfidenceClass(conf: string): string {
  switch (conf) {
    case 'High':
      return 'badge-live';
    case 'Moderate':
      return 'badge-cached';
    case 'Preliminary':
      return 'badge-demo';
    default:
      return 'badge-unavailable';
  }
}
