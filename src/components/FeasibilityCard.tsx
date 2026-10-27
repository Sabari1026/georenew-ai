// src/components/FeasibilityCard.tsx
import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Sun,
  Wind,
  Layers,
  ArrowRight
} from 'lucide-react';
import { SiteAssessment } from '../types';
import './FeasibilityCard.css';

interface FeasibilityCardProps {
  site: SiteAssessment;
}

export const FeasibilityCard: React.FC<FeasibilityCardProps> = ({ site }) => {
  const getRecommendationIcon = (rec: string) => {
    if (rec.includes('Solar recommended')) return <Sun size={20} className="rec-icon solar" />;
    if (rec.includes('Wind recommended')) return <Wind size={20} className="rec-icon wind" />;
    if (rec.includes('Both technologies')) return <Layers size={20} className="rec-icon both" />;
    if (rec.includes('Limited suitability')) return <AlertTriangle size={20} className="rec-icon limited" />;
    if (rec.includes('Neither recommended')) return <XCircle size={20} className="rec-icon neither" />;
    return <HelpCircle size={20} className="rec-icon insufficient" />;
  };

  const getRecClass = (rec: string) => {
    if (rec.includes('Solar recommended')) return 'rec-solar';
    if (rec.includes('Wind recommended')) return 'rec-wind';
    if (rec.includes('Both technologies')) return 'rec-both';
    if (rec.includes('Limited suitability')) return 'rec-limited';
    if (rec.includes('Neither recommended')) return 'rec-neither';
    return 'rec-insufficient';
  };

  return (
    <div className="feasibility-card ui-card">
      <div className="card-top-tag">
        <span>PRIMARY FEASIBILITY ASSESSMENT</span>
        <span className="confidence-pill">{site.dataConfidence} Confidence</span>
      </div>

      <div className={`recommendation-banner ${getRecClass(site.overallRecommendation)}`}>
        <div className="rec-icon-wrapper">{getRecommendationIcon(site.overallRecommendation)}</div>
        <div className="rec-content">
          <span className="decision-title">Recommended Strategy</span>
          <h3 className="rec-text">{site.overallRecommendation}</h3>
        </div>
      </div>

      {/* Tech Feasibility Breakdown Grid */}
      <div className="tech-matrix-grid">
        <div className="matrix-col">
          <div className="matrix-header">
            <Sun size={13} className="matrix-icon solar-c" />
            <span>Solar Feasibility</span>
          </div>
          <div className="matrix-status">
            <span className={`status-pill ${site.solarSuitabilityScore >= 65 ? 'pill-green' : site.solarSuitabilityScore >= 50 ? 'pill-amber' : 'pill-red'}`}>
              {site.solarRecommendation} ({site.solarSuitabilityScore}/100)
            </span>
          </div>
        </div>

        <div className="matrix-col">
          <div className="matrix-header">
            <Wind size={13} className="matrix-icon wind-c" />
            <span>Wind Feasibility</span>
          </div>
          <div className="matrix-status">
            <span className={`status-pill ${site.windSuitabilityScore >= 65 ? 'pill-green' : site.windSuitabilityScore >= 50 ? 'pill-amber' : 'pill-red'}`}>
              {site.windRecommendation} ({site.windSuitabilityScore}/100)
            </span>
          </div>
        </div>
      </div>

      {/* Suitability Reasons */}
      <div className="reasons-section">
        <div className="section-title">Key Suitability Factors</div>
        <ul className="reasons-list">
          {site.suitabilityReasons.map((reason, idx) => (
            <li key={idx} className="reason-item positive">
              <CheckCircle2 size={13} className="bullet-icon check" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Limitations & Constraints */}
      {site.limitations && site.limitations.length > 0 && (
        <div className="limitations-section">
          <div className="section-title">Site Limitations & Regulatory Constraints</div>
          <ul className="reasons-list">
            {site.limitations.map((limit, idx) => (
              <li key={idx} className="reason-item caution">
                <AlertTriangle size={13} className="bullet-icon alert" />
                <span>{limit}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
