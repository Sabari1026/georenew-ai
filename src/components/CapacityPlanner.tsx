// src/components/CapacityPlanner.tsx
import React, { useState } from 'react';
import {
  Sliders,
  Sun,
  Wind,
  Layers,
  AlertTriangle,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import {
  UserPlanningConfig,
  GlobalSiteAnalysis,
  GlobalLocation,
  CurrencyCode
} from '../types';
import { buildDefaultPlanningConfig } from '../engines/globalAnalysisCoordinator';
import { CURRENCY_METADATA } from '../utils/unitConversions';
import './CapacityPlanner.css';

interface CapacityPlannerProps {
  location: GlobalLocation;
  config: UserPlanningConfig;
  analysis: GlobalSiteAnalysis;
  onChangeConfig: (newConfig: UserPlanningConfig) => void;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'INR', 'GBP', 'AED', 'JPY', 'AUD'];

export const CapacityPlanner: React.FC<CapacityPlannerProps> = ({
  location,
  config,
  analysis,
  onChangeConfig
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const { solar, wind, profitability } = analysis;

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    const meta = CURRENCY_METADATA[nextCurrency];
    onChangeConfig({
      ...config,
      currency: nextCurrency,
      electricityTariffPerKwh: meta.illustrativeTariffPerKwh,
      electricityTariffInrPerKwh: meta.illustrativeTariffPerKwh,
      isTariffUserEdited: false
    });
  };

  return (
    <div className="capacity-planner-card ui-card">
      <div className="planner-header">
        <div className="title-group">
          <Sliders size={16} className="planner-icon" />
          <h4>System &amp; Capacity Planner</h4>
        </div>
        <button
          className="reset-btn"
          onClick={() => onChangeConfig(buildDefaultPlanningConfig(location))}
          title="Reset to regional defaults"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      </div>

      {/* Technology Mode Selector */}
      <div className="tech-selector-buttons">
        <button
          className={`tech-btn ${config.technology === 'solar-only' ? 'active' : ''}`}
          onClick={() => onChangeConfig({ ...config, technology: 'solar-only' })}
        >
          <Sun size={14} />
          <span>Solar Only</span>
        </button>

        <button
          className={`tech-btn ${config.technology === 'wind-only' ? 'active' : ''}`}
          onClick={() => onChangeConfig({ ...config, technology: 'wind-only' })}
        >
          <Wind size={14} />
          <span>Wind Only</span>
        </button>

        <button
          className={`tech-btn ${config.technology === 'solar-wind-combined' ? 'active' : ''}`}
          onClick={() => onChangeConfig({ ...config, technology: 'solar-wind-combined' })}
        >
          <Layers size={14} />
          <span>Hybrid</span>
        </button>
      </div>

      {/* Solar PV Parameters */}
      {(config.technology === 'solar-only' || config.technology === 'solar-wind-combined') && (
        <div className="config-sub-section">
          <div className="section-label-row">
            <span className="sub-title">Solar PV Array Parameters</span>
            <span className="cap-tag">{solar.installedCapacityKwp} kWp</span>
          </div>

          <div className="preset-pill-row">
            <span className="preset-label">Presets:</span>
            {[500, 1000, 5000].map((num) => (
              <button
                key={num}
                className={`preset-btn ${config.solarPanelCount === num ? 'active' : ''}`}
                onClick={() => onChangeConfig({ ...config, solarPanelCount: num })}
              >
                {num.toLocaleString()} Panels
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
                    solarPanelCount: Math.max(1, parseInt(e.target.value, 10) || 1)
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
                    solarPanelWattageW: Math.max(100, parseInt(e.target.value, 10) || 550)
                  })
                }
              />
            </div>

            <div className="input-field">
              <label>Tilt (°) / Azimuth (°)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="number"
                  min="0"
                  max="80"
                  value={config.solarTiltDeg}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      solarTiltDeg: Math.max(0, Math.min(80, parseInt(e.target.value, 10) || 0))
                    })
                  }
                />
                <input
                  type="number"
                  min="0"
                  max="360"
                  value={config.solarAzimuthDeg}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      solarAzimuthDeg: Math.max(0, Math.min(360, parseInt(e.target.value, 10) || 0))
                    })
                  }
                />
              </div>
            </div>

            <div className="input-field">
              <label>PR (0.5–0.92) / Losses %</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="number"
                  min="0.5"
                  max="0.92"
                  step="0.01"
                  value={config.solarPerformanceRatio}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      solarPerformanceRatio: Math.max(0.5, Math.min(0.92, parseFloat(e.target.value) || 0.79))
                    })
                  }
                />
                <input
                  type="number"
                  min="5"
                  max="35"
                  value={config.solarSystemLossesPercent}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      solarSystemLossesPercent: Math.max(5, Math.min(35, parseInt(e.target.value, 10) || 14))
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Wind Turbine Parameters */}
      {(config.technology === 'wind-only' || config.technology === 'solar-wind-combined') && (
        <div className="config-sub-section">
          <div className="section-label-row">
            <span className="sub-title">Wind Turbine Parameters</span>
            <span className="cap-tag">{wind.installedCapacityKw.toLocaleString()} kW</span>
          </div>

          <div className="preset-pill-row">
            <span className="preset-label">Presets:</span>
            {[5, 10, 20].map((num) => (
              <button
                key={num}
                className={`preset-btn ${config.windTurbineCount === num ? 'active' : ''}`}
                onClick={() => onChangeConfig({ ...config, windTurbineCount: num })}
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
                    windTurbineCount: Math.max(1, parseInt(e.target.value, 10) || 1)
                  })
                }
              />
            </div>

            <div className="input-field">
              <label>Rated Unit (kW)</label>
              <input
                type="number"
                min="500"
                max="15000"
                step="250"
                value={config.windTurbineRatedKw}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    windTurbineRatedKw: Math.max(500, parseInt(e.target.value, 10) || 3000)
                  })
                }
              />
            </div>

            <div className="input-field">
              <label>Hub Height (m)</label>
              <input
                type="number"
                min="40"
                max="180"
                step="10"
                value={config.windHubHeightM}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    windHubHeightM: Math.max(40, Math.min(180, parseInt(e.target.value, 10) || 100))
                  })
                }
              />
            </div>

            <div className="input-field">
              <label>Cut-In / Rated (m/s)</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="number"
                  min="2"
                  max="6"
                  step="0.5"
                  value={config.windCutInSpeedMps}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      windCutInSpeedMps: parseFloat(e.target.value) || 3.0
                    })
                  }
                />
                <input
                  type="number"
                  min="8"
                  max="16"
                  step="0.5"
                  value={config.windRatedSpeedMps}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      windRatedSpeedMps: parseFloat(e.target.value) || 12.0
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Land Footprint Check */}
      <div className={`land-verification-box ${profitability.fitsLand ? 'fits' : 'exceeds'}`}>
        <div className="verif-header">
          {profitability.fitsLand ? (
            <CheckCircle2 size={15} className="verif-icon check" />
          ) : (
            <AlertTriangle size={15} className="verif-icon alert" />
          )}
          <strong>
            {profitability.fitsLand ? 'Configuration Fits Plot Area' : 'Land Area Exceeded'}
          </strong>
        </div>

        <div className="verif-numbers-row">
          <div>
            <span>Required:</span>
            <strong>{profitability.requiredLandHa} ha</strong>
          </div>
          <div>
            <span>Available:</span>
            <strong>{profitability.availableLandHa} ha</strong>
          </div>
          <div>
            <span>{profitability.fitsLand ? 'Surplus:' : 'Shortage:'}</span>
            <strong className={profitability.fitsLand ? 'text-green' : 'text-red'}>
              {Math.abs(profitability.landSurplusOrShortageHa)} ha
            </strong>
          </div>
        </div>
      </div>

      {/* Currency & Economic Controls */}
      <div className="advanced-toggle-row">
        <button className="advanced-btn" onClick={() => setShowAdvanced(!showAdvanced)}>
          <span>
            {showAdvanced
              ? 'Hide Financial & Land Parameters'
              : `Configure Currency (${config.currency}), Tariff & Financing`}
          </span>
        </button>
      </div>

      {showAdvanced && (
        <div className="advanced-settings-box">
          <div className="input-field">
            <label>Currency</label>
            <select
              value={config.currency}
              onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c} ({CURRENCY_METADATA[c].symbol}) — {CURRENCY_METADATA[c].name}
                </option>
              ))}
            </select>
          </div>

          <div className="input-field">
            <label>Electricity Price ({config.currency}/kWh)</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={config.electricityTariffPerKwh}
              onChange={(e) => {
                const v = parseFloat(e.target.value) || 0.05;
                onChangeConfig({
                  ...config,
                  electricityTariffPerKwh: v,
                  electricityTariffInrPerKwh: v,
                  isTariffUserEdited: true
                });
              }}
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
            <label>Project Lifetime (Years)</label>
            <input
              type="number"
              min="10"
              max="35"
              value={config.projectLifetimeYears}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  projectLifetimeYears: Math.max(10, Math.min(35, parseInt(e.target.value, 10) || 25))
                })
              }
            />
          </div>

          <div className="input-field">
            <label>Annual O&amp;M (% of CAPEX)</label>
            <input
              type="number"
              min="0.5"
              max="5"
              step="0.1"
              value={config.annualOmPercent}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  annualOmPercent: Math.max(0.5, parseFloat(e.target.value) || 1.5)
                })
              }
            />
          </div>

          <div className="input-field">
            <label>Debt Share (%) / Interest (%)</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="number"
                min="0"
                max="85"
                step="5"
                value={config.debtSharePercent}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    debtSharePercent: Math.max(0, Math.min(85, parseInt(e.target.value, 10) || 0))
                  })
                }
              />
              <input
                type="number"
                min="1"
                max="20"
                step="0.5"
                value={config.interestRatePercent}
                onChange={(e) =>
                  onChangeConfig({
                    ...config,
                    interestRatePercent: Math.max(1, parseFloat(e.target.value) || 7.5)
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
