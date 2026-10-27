// src/components/CapacityPlanner.tsx
import React, { useState } from 'react';
import {
  Sliders,
  Sun,
  Wind,
  Layers,
  AlertTriangle,
  CheckCircle2,
  Maximize2,
  RotateCcw,
  Info
} from 'lucide-react';
import { UserPlanningConfig, CalculationResult, SiteAssessment } from '../types';
import './CapacityPlanner.css';

interface CapacityPlannerProps {
  site: SiteAssessment;
  config: UserPlanningConfig;
  calculation: CalculationResult;
  onChangeConfig: (newConfig: UserPlanningConfig) => void;
}

export const CapacityPlanner: React.FC<CapacityPlannerProps> = ({
  site,
  config,
  calculation,
  onChangeConfig
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleTechChange = (tech: 'solar-only' | 'wind-only' | 'solar-wind-combined') => {
    onChangeConfig({
      ...config,
      technology: tech
    });
  };

  const handleSolarPreset = (count: number) => {
    onChangeConfig({
      ...config,
      solarPanelCount: count
    });
  };

  const handleWindPreset = (count: number) => {
    onChangeConfig({
      ...config,
      windTurbineCount: count
    });
  };

  const resetToSiteDefaults = () => {
    onChangeConfig({
      technology:
        site.primaryTechnology === 'Wind'
          ? 'wind-only'
          : site.primaryTechnology === 'Both'
          ? 'solar-wind-combined'
          : 'solar-only',
      solarPanelCount: 25,
      solarPanelWattageW: 550,
      solarSpecificYieldKwhPerKwp: Math.round(site.solarGhiKwhM2Day * 365 * 0.78),
      solarLandRequirementHaPerMw: 1.6,
      windTurbineCount: 20,
      windTurbineRatedKw: 2000,
      windCapacityFactorPercent: Math.round(
        Math.max(20, Math.min(42, ((site.windSpeed100mMps - 3.5) / 5.5) * 22 + 20))
      ),
      windLandRequirementHaPerTurbine: 3.5,
      userAvailableLandHa: site.landAreaHectares,
      electricityTariffInrPerKwh: site.assumedTariffInrPerKwh,
      projectLifetimeYears: 25
    });
  };

  return (
    <div className="capacity-planner-card ui-card">
      <div className="planner-header">
        <div className="title-group">
          <Sliders size={16} className="planner-icon" />
          <h4>Interactive Capacity Planner</h4>
        </div>
        <button
          className="reset-btn"
          onClick={resetToSiteDefaults}
          title="Reset to benchmark defaults"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      </div>

      {/* Technology Selector */}
      <div className="tech-selector-buttons">
        <button
          className={`tech-btn ${config.technology === 'solar-only' ? 'active' : ''}`}
          onClick={() => handleTechChange('solar-only')}
        >
          <Sun size={14} />
          <span>Solar Only</span>
        </button>

        <button
          className={`tech-btn ${config.technology === 'wind-only' ? 'active' : ''}`}
          onClick={() => handleTechChange('wind-only')}
        >
          <Wind size={14} />
          <span>Wind Only</span>
        </button>

        <button
          className={`tech-btn ${config.technology === 'solar-wind-combined' ? 'active' : ''}`}
          onClick={() => handleTechChange('solar-wind-combined')}
        >
          <Layers size={14} />
          <span>Solar + Wind</span>
        </button>
      </div>

      {/* Solar Configuration Section */}
      {(config.technology === 'solar-only' || config.technology === 'solar-wind-combined') && (
        <div className="config-sub-section">
          <div className="section-label-row">
            <span className="sub-title">Solar PV Capacity Scenarios</span>
            <span className="cap-tag">{calculation.installedSolarCapacityKw} kWp</span>
          </div>

          <div className="preset-pill-row">
            <span className="preset-label">Presets:</span>
            {[20, 25, 30].map((num) => (
              <button
                key={num}
                className={`preset-btn ${config.solarPanelCount === num ? 'active' : ''}`}
                onClick={() => handleSolarPreset(num)}
              >
                {num} Panels
              </button>
            ))}
          </div>

          <div className="input-field-grid">
            <div className="input-field">
              <label>Panel Count</label>
              <input
                type="number"
                min="1"
                max="500000"
                value={config.solarPanelCount}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    solarPanelCount: Math.max(1, parseInt(e.target.value) || 1)
                  })
                }
              />
            </div>

            <div className="input-field">
              <label>Module Rating (W)</label>
              <input
                type="number"
                min="100"
                max="800"
                step="25"
                value={config.solarPanelWattageW}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    solarPanelWattageW: Math.max(100, parseInt(e.target.value) || 550)
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Wind Configuration Section */}
      {(config.technology === 'wind-only' || config.technology === 'solar-wind-combined') && (
        <div className="config-sub-section">
          <div className="section-label-row">
            <span className="sub-title">Wind Turbine Scenarios</span>
            <span className="cap-tag">{calculation.installedWindCapacityKw} kW</span>
          </div>

          <div className="preset-pill-row">
            <span className="preset-label">Presets:</span>
            {[20, 25, 30].map((num) => (
              <button
                key={num}
                className={`preset-btn ${config.windTurbineCount === num ? 'active' : ''}`}
                onClick={() => handleWindPreset(num)}
              >
                {num} Turbines
              </button>
            ))}
          </div>

          <div className="input-field-grid">
            <div className="input-field">
              <label>Turbine Count</label>
              <input
                type="number"
                min="1"
                max="500"
                value={config.windTurbineCount}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    windTurbineCount: Math.max(1, parseInt(e.target.value) || 1)
                  })
                }
              />
            </div>

            <div className="input-field">
              <label>Rated Unit (kW)</label>
              <input
                type="number"
                min="500"
                max="6000"
                step="250"
                value={config.windTurbineRatedKw}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    windTurbineRatedKw: Math.max(500, parseInt(e.target.value) || 2000)
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Land Footprint Verification Card */}
      <div className={`land-verification-box ${calculation.fitsLand ? 'fits' : 'exceeds'}`}>
        <div className="verif-header">
          {calculation.fitsLand ? (
            <CheckCircle2 size={15} className="verif-icon check" />
          ) : (
            <AlertTriangle size={15} className="verif-icon alert" />
          )}
          <strong>
            {calculation.fitsLand ? 'Configuration Fits Site Area' : 'Land Shortage Detected!'}
          </strong>
        </div>

        <div className="verif-numbers-row">
          <div>
            <span>Required Land:</span>
            <strong>{calculation.requiredLandHa} ha</strong>
          </div>
          <div>
            <span>Available Plot:</span>
            <strong>{calculation.availableLandHa} ha</strong>
          </div>
          <div>
            <span>{calculation.fitsLand ? 'Surplus:' : 'Shortage:'}</span>
            <strong className={calculation.fitsLand ? 'text-green' : 'text-red'}>
              {Math.abs(calculation.landSurplusOrShortageHa)} ha
            </strong>
          </div>
        </div>

        {!calculation.fitsLand && (
          <div className="shortage-guidance">
            <span>
              Exceeds plot boundaries! Maximum recommended scenario for this plot is{' '}
              <strong>
                {config.technology.includes('wind')
                  ? `${calculation.maxFeasibleWindTurbines} turbines`
                  : `${calculation.maxFeasibleSolarPanels.toLocaleString()} panels`}
              </strong>
              .
            </span>
          </div>
        )}
      </div>

      {/* Advanced Settings Toggle */}
      <div className="advanced-toggle-row">
        <button
          className="advanced-btn"
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          <span>{showAdvanced ? 'Hide Advanced Assumptions' : 'Adjust Economic & Yield Assumptions'}</span>
        </button>
      </div>

      {showAdvanced && (
        <div className="advanced-settings-box">
          <div className="input-field">
            <label>Realized Tariff (₹/kWh)</label>
            <input
              type="number"
              step="0.05"
              min="1.5"
              max="10.0"
              value={config.electricityTariffInrPerKwh}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  electricityTariffInrPerKwh: parseFloat(e.target.value) || 3.35
                })
              }
            />
          </div>

          <div className="input-field">
            <label>Available Land (Hectares)</label>
            <input
              type="number"
              min="1"
              value={config.userAvailableLandHa}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  userAvailableLandHa: Math.max(1, parseFloat(e.target.value) || 10)
                })
              }
            />
          </div>

          <div className="input-field">
            <label>Solar Specific Yield (kWh/kWp/yr)</label>
            <input
              type="number"
              min="800"
              max="2500"
              step="25"
              value={config.solarSpecificYieldKwhPerKwp}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  solarSpecificYieldKwhPerKwp: parseInt(e.target.value) || 1550
                })
              }
            />
          </div>

          <div className="input-field">
            <label>Wind Capacity Factor (%)</label>
            <input
              type="number"
              min="10"
              max="55"
              value={config.windCapacityFactorPercent}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  windCapacityFactorPercent: parseInt(e.target.value) || 28
                })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
};
