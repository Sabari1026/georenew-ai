// src/components/EnergyComparison.tsx
import React from 'react';
import { Sun, Wind, Calendar, Info } from 'lucide-react';
import { GlobalSiteAnalysis, UserPlanningConfig } from '../types';
import { DataStatusBadge } from './DataStatusBadge';
import './EnergyComparison.css';

interface EnergyComparisonProps {
  analysis: GlobalSiteAnalysis;
  config: UserPlanningConfig;
}

export const EnergyComparison: React.FC<EnergyComparisonProps> = ({ analysis, config }) => {
  const { solar, wind, profitability } = analysis;
  const isSolarActive = config.technology === 'solar-only' || config.technology === 'solar-wind-combined';
  const isWindActive = config.technology === 'wind-only' || config.technology === 'solar-wind-combined';

  return (
    <div className="energy-comparison-card ui-card">
      <div className="comparison-header">
        <div className="title-group">
          <Calendar size={16} className="comp-icon" />
          <h4>Energy Generation Forecast</h4>
        </div>
        <DataStatusBadge status="MODELLED ESTIMATE" compact />
      </div>

      {isSolarActive && (
        <div className="comparison-row-box">
          <div className="box-title">
            <Sun size={14} className="solar-c" />
            <span>Solar PV Output ({solar.installedCapacityKwp} kWp)</span>
          </div>
          <div className="values-comparison-grid">
            <div className="val-col">
              <span className="col-label">Annual Yield</span>
              <strong className="val-text">
                {solar.estimatedAnnualEnergyKwh !== null
                  ? `${(solar.estimatedAnnualEnergyKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh/yr`
                  : 'Unavailable'}
              </strong>
            </div>
            <div className="val-col">
              <span className="col-label">Eq. Peak Sun Hrs</span>
              <strong className="val-text">
                {solar.annualEquivalentPeakSunHours !== null
                  ? `${solar.annualEquivalentPeakSunHours.toLocaleString()} h/yr`
                  : 'N/A'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {isWindActive && (
        <div className="comparison-row-box">
          <div className="box-title">
            <Wind size={14} className="wind-c" />
            <span>Wind Turbine Output ({wind.installedCapacityKw.toLocaleString()} kW)</span>
          </div>
          <div className="values-comparison-grid">
            <div className="val-col">
              <span className="col-label">Annual Yield</span>
              <strong className="val-text">
                {wind.estimatedAnnualEnergyKwh !== null
                  ? `${(wind.estimatedAnnualEnergyKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh/yr`
                  : 'Unavailable'}
              </strong>
            </div>
            <div className="val-col">
              <span className="col-label">Net Capacity Factor</span>
              <strong className="val-text">
                {wind.estimatedCapacityFactorPercent !== null
                  ? `${wind.estimatedCapacityFactorPercent}%`
                  : 'N/A'}
              </strong>
            </div>
          </div>
        </div>
      )}

      <div className="comparison-row-box" style={{ background: 'var(--color-primary-50)' }}>
        <div className="values-comparison-grid">
          <div className="val-col">
            <span className="col-label">Combined Annual</span>
            <strong className="val-text">
              {(profitability.totalAnnualGenerationKwh / 1000).toLocaleString(undefined, {
                maximumFractionDigits: 0
              })}{' '}
              MWh/yr
            </strong>
          </div>
          <div className="val-col">
            <span className="col-label">{config.projectLifetimeYears}-Yr Lifetime</span>
            <strong className="val-text">
              {(profitability.lifetimeGenerationKwh / 1000000).toFixed(1)} GWh
            </strong>
          </div>
        </div>
      </div>

      <div className="unit-clarity-notice" style={{ marginTop: 8 }}>
        <Info size={12} className="info-icon" />
        <span>
          Solar uses PSH × kWp × PR; Wind integrates turbine power curve over monthly wind distributions (0.45%/yr lifetime degradation).
        </span>
      </div>
    </div>
  );
};
