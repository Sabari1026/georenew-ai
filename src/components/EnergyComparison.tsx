// src/components/EnergyComparison.tsx
import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Sun,
  Wind,
  Layers,
  ArrowRight,
  Info,
  Calendar
} from 'lucide-react';
import { CalculationResult, UserPlanningConfig } from '../types';
import './EnergyComparison.css';

interface EnergyComparisonProps {
  calculation: CalculationResult;
  config: UserPlanningConfig;
}

export const EnergyComparison: React.FC<EnergyComparisonProps> = ({
  calculation,
  config
}) => {
  const isSolarActive = config.technology === 'solar-only' || config.technology === 'solar-wind-combined';
  const isWindActive = config.technology === 'wind-only' || config.technology === 'solar-wind-combined';

  return (
    <div className="energy-comparison-card ui-card">
      <div className="comparison-header">
        <div className="title-group">
          <Calendar size={16} className="comp-icon" />
          <h4>Baseline vs Weather-Adjusted Generation</h4>
        </div>
      </div>

      <div className="period-definitions-bar">
        <div className="period-pill">
          <span className="dot dot-baseline"></span>
          <span><strong>Baseline:</strong> Long-term reference climatology</span>
        </div>
        <div className="period-pill">
          <span className="dot dot-adjusted"></span>
          <span><strong>Weather-Adjusted:</strong> Telemetry-scaled estimate</span>
        </div>
      </div>

      {/* Solar Comparison Card */}
      {isSolarActive && (
        <div className="comparison-row-box">
          <div className="box-title">
            <Sun size={14} className="solar-c" />
            <span>Solar Generation Output</span>
          </div>

          <div className="values-comparison-grid">
            <div className="val-col">
              <span className="col-label">Annual Baseline</span>
              <strong className="val-text">
                {(calculation.baselineAnnualSolarKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh
              </strong>
            </div>

            <div className="arrow-col">
              <ArrowRight size={14} />
            </div>

            <div className="val-col">
              <span className="col-label">Weather Adjusted</span>
              <strong className="val-text">
                {(calculation.currentAdjustedSolarKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh
              </strong>
            </div>

            <div className="delta-col">
              <div
                className={`delta-badge ${
                  calculation.solarDeltaPercent >= 0 ? 'delta-positive' : 'delta-negative'
                }`}
              >
                {calculation.solarDeltaPercent >= 0 ? (
                  <TrendingUp size={12} />
                ) : (
                  <TrendingDown size={12} />
                )}
                <span>
                  {calculation.solarDeltaPercent >= 0 ? '+' : ''}
                  {calculation.solarDeltaPercent}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wind Comparison Card */}
      {isWindActive && (
        <div className="comparison-row-box">
          <div className="box-title">
            <Wind size={14} className="wind-c" />
            <span>Wind Generation Output</span>
          </div>

          <div className="values-comparison-grid">
            <div className="val-col">
              <span className="col-label">Annual Baseline</span>
              <strong className="val-text">
                {(calculation.baselineAnnualWindKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh
              </strong>
            </div>

            <div className="arrow-col">
              <ArrowRight size={14} />
            </div>

            <div className="val-col">
              <span className="col-label">Weather Adjusted</span>
              <strong className="val-text">
                {(calculation.currentAdjustedWindKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh
              </strong>
            </div>

            <div className="delta-col">
              <div
                className={`delta-badge ${
                  calculation.windDeltaPercent >= 0 ? 'delta-positive' : 'delta-negative'
                }`}
              >
                {calculation.windDeltaPercent >= 0 ? (
                  <TrendingUp size={12} />
                ) : (
                  <TrendingDown size={12} />
                )}
                <span>
                  {calculation.windDeltaPercent >= 0 ? '+' : ''}
                  {calculation.windDeltaPercent}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Combined Output Total */}
      {config.technology === 'solar-wind-combined' && (
        <div className="total-generation-summary">
          <div className="summary-lbl">Combined Hybrid Annual Generation</div>
          <div className="summary-row">
            <div className="baseline-total">
              <span>Baseline:</span>
              <strong>{(calculation.baselineTotalAnnualKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh/yr</strong>
            </div>
            <div className="adjusted-total">
              <span>Adjusted:</span>
              <strong>{(calculation.currentAdjustedTotalKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh/yr</strong>
            </div>
          </div>
        </div>
      )}

      {/* Explanatory notes */}
      <div className="comparison-notes-section">
        {calculation.explanationNotes.map((note, idx) => (
          <div key={idx} className="note-item">
            <Info size={12} className="note-icon" />
            <span>{note}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
