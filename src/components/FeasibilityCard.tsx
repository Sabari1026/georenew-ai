// src/components/FeasibilityCard.tsx
import React from 'react';
import {
  AlertTriangle,
  XCircle,
  Sun,
  Wind,
  Layers,
  CheckCircle2,
  HelpCircle,
  Cpu
} from 'lucide-react';
import { DecisionEngineResult, GlobalRecommendation } from '../types';
import './FeasibilityCard.css';

interface FeasibilityCardProps {
  decision: DecisionEngineResult;
}

function getRecIcon(rec: GlobalRecommendation) {
  switch (rec) {
    case 'SOLAR':
      return <Sun size={20} className="rec-icon solar" />;
    case 'WIND':
      return <Wind size={20} className="rec-icon wind" />;
    case 'HYBRID':
      return <Layers size={20} className="rec-icon both" />;
    default:
      return <XCircle size={20} className="rec-icon neither" />;
  }
}

function getRecClass(rec: GlobalRecommendation): string {
  switch (rec) {
    case 'SOLAR':
      return 'rec-solar';
    case 'WIND':
      return 'rec-wind';
    case 'HYBRID':
      return 'rec-both';
    default:
      return 'rec-neither';
  }
}

export const FeasibilityCard: React.FC<FeasibilityCardProps> = ({ decision }) => {
  return (
    <div className="feasibility-card ui-card">
      <div className="card-top-tag">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <Cpu size={12} />
          RULE-BASED DECISION ENGINE
        </span>
        <span className="confidence-pill">{decision.confidence} Confidence</span>
      </div>

      <div className={`recommendation-banner ${getRecClass(decision.recommendation)}`}>
        <div className="rec-icon-wrapper">{getRecIcon(decision.recommendation)}</div>
        <div className="rec-content">
          <span className="decision-title">Recommended Strategy</span>
          <h3 className="rec-text">{decision.recommendation}</h3>
        </div>
      </div>

      <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.45, marginBottom: 12 }}>
        {decision.whyRecommended}
      </p>

      {/* Weighted Score Breakdown */}
      <div className="tech-matrix-grid">
        <div className="matrix-col">
          <div className="matrix-header">
            <Sun size={13} className="matrix-icon solar-c" />
            <span>Solar Composite</span>
          </div>
          <div className="matrix-status">
            <span
              className={`status-pill ${
                decision.solarWeightedScore >= 60
                  ? 'pill-green'
                  : decision.solarWeightedScore >= 45
                  ? 'pill-amber'
                  : 'pill-red'
              }`}
            >
              {decision.solarWeightedScore} / 100
            </span>
          </div>
        </div>

        <div className="matrix-col">
          <div className="matrix-header">
            <Wind size={13} className="matrix-icon wind-c" />
            <span>Wind Composite</span>
          </div>
          <div className="matrix-status">
            <span
              className={`status-pill ${
                decision.windWeightedScore >= 58
                  ? 'pill-green'
                  : decision.windWeightedScore >= 44
                  ? 'pill-amber'
                  : 'pill-red'
              }`}
            >
              {decision.windWeightedScore} / 100
            </span>
          </div>
        </div>
      </div>

      {decision.positiveIndicators.length > 0 && (
        <div className="reasons-section">
          <div className="section-title">Positive Indicators</div>
          <ul className="reasons-list">
            {decision.positiveIndicators.slice(0, 4).map((reason, idx) => (
              <li key={idx} className="reason-item positive">
                <CheckCircle2 size={13} className="bullet-icon check" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {decision.negativeIndicators.length > 0 && (
        <div className="limitations-section">
          <div className="section-title">Negative Indicators &amp; Limitations</div>
          <ul className="reasons-list">
            {[...decision.environmentalLimitations, ...decision.negativeIndicators]
              .slice(0, 4)
              .map((limit, idx) => (
                <li key={idx} className="reason-item caution">
                  <AlertTriangle size={13} className="bullet-icon alert" />
                  <span>{limit}</span>
                </li>
              ))}
          </ul>
        </div>
      )}

      {decision.missingInformation.length > 0 && (
        <div className="limitations-section" style={{ marginTop: 10 }}>
          <div className="section-title">Missing Information &amp; Alternatives</div>
          <ul className="reasons-list">
            {decision.missingInformation.slice(0, 2).map((m, i) => (
              <li key={`m-${i}`} className="reason-item">
                <HelpCircle size={13} className="bullet-icon" />
                <span>{m}</span>
              </li>
            ))}
            {decision.alternatives.slice(0, 2).map((alt, i) => (
              <li key={`a-${i}`} className="reason-item">
                <Layers size={13} className="bullet-icon" />
                <span>Alternative: {alt}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ marginTop: 10, fontSize: 10, color: 'var(--text-subtle)' }}>
        Engine: {decision.engineTypeLabel} (Deterministic rule scoring — no ML model executed)
      </div>
    </div>
  );
};
