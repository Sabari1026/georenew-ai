// src/pages/LocationReport.tsx — Phase 9 Complete 12-Section Global Location Analysis Dashboard
import React from 'react';
import {
  MapPin,
  Sun,
  Wind,
  Mountain,
  ShieldAlert,
  Cpu,
  Zap,
  DollarSign,
  Database,
  FileCheck,
  Printer,
  Compass,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { GlobalSiteAnalysis, UserPlanningConfig } from '../types';
import { GlobalAnalysisCharts } from '../components/GlobalAnalysisCharts';
import { DataStatusBadge } from '../components/DataStatusBadge';
import { formatCoordinateDisplay } from '../utils/dataValidation';
import { formatCurrency, degToCompassLabel } from '../utils/unitConversions';

interface LocationReportProps {
  analysis: GlobalSiteAnalysis | null;
  config: UserPlanningConfig;
  isAnalyzing: boolean;
  onGoToMap: () => void;
  onOpenPrintReport: () => void;
}

export const LocationReport: React.FC<LocationReportProps> = ({
  analysis,
  config,
  isAnalyzing,
  onGoToMap,
  onOpenPrintReport
}) => {
  if (isAnalyzing && !analysis) {
    return (
      <div style={{ padding: 24, maxWidth: 1320, margin: '0 auto', width: '100%' }}>
        <div className="ui-card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="skeleton-pulse" style={{ height: 28, width: '45%' }} />
          <div className="skeleton-pulse" style={{ height: 120, width: '100%' }} />
          <div className="skeleton-pulse" style={{ height: 220, width: '100%' }} />
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div style={{ padding: 32, maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
        <div className="ui-card" style={{ padding: 32 }}>
          <h3>No Location Selected Yet</h3>
          <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
            Search any global location or click anywhere on the Map Studio to generate a 12-section feasibility report.
          </p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={onGoToMap}>
            Open Global Map Studio
          </button>
        </div>
      </div>
    );
  }

  const { location, bundle, solar, wind, land, decision, profitability } = analysis;
  const { weather, historical, elevation, landCover, infrastructure } = bundle;

  return (
    <div style={{ padding: '20px 24px 48px', maxWidth: 1380, margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Action Header */}
      <div className="ui-card" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <span className="badge badge-live" style={{ marginBottom: 6 }}>12-Section Global Feasibility Dashboard</span>
          <h2 style={{ fontSize: 22 }}>{location.displayName}</h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {formatCoordinateDisplay(location.latitude, location.longitude)} • Retrieved {new Date(bundle.fetchedAt).toLocaleString()}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={onGoToMap}>
            <Compass size={14} />
            <span>Back to Map</span>
          </button>
          <button className="btn btn-primary btn-sm" onClick={onOpenPrintReport}>
            <Printer size={14} />
            <span>Print / Export PDF Dossier</span>
          </button>
        </div>
      </div>

      {/* Interactive Time-Series & Financial Charts (All 6 Charts) */}
      <GlobalAnalysisCharts analysis={analysis} />

      {/* 12 Structured Report Sections */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16 }}>
        {/* 1. Location Overview */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><MapPin size={15} /> 1. Location Overview</h4>
            <DataStatusBadge status="LIVE DATA" compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Place:</strong> {location.name}</p>
          <p style={{ fontSize: 13 }}><strong>Region / Country:</strong> {[location.district, location.adminRegion, location.country].filter(Boolean).join(', ')}</p>
          <p style={{ fontSize: 13 }}><strong>Coordinates:</strong> {formatCoordinateDisplay(location.latitude, location.longitude)}</p>
          <p style={{ fontSize: 13 }}><strong>Resolution Source:</strong> {location.source}</p>
        </section>

        {/* 2. Environmental Conditions */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Sun size={15} /> 2. Environmental Conditions</h4>
            <DataStatusBadge status={weather.status === 'Unavailable' ? 'UNAVAILABLE' : 'LIVE DATA'} cached={weather.cached} compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Current Condition:</strong> {weather.weatherConditionText} ({weather.temperatureC ?? 'N/A'}°C)</p>
          <p style={{ fontSize: 13 }}><strong>Cloud Cover / Humidity:</strong> {weather.cloudCoverPercent ?? 'N/A'}% / {weather.relativeHumidityPercent ?? 'N/A'}%</p>
          <p style={{ fontSize: 13 }}><strong>12-Mo Mean Temp / Cloud:</strong> {historical.annualAvgTempC ?? 'N/A'}°C / {historical.annualAvgCloudCoverPercent ?? 'N/A'}%</p>
          <p style={{ fontSize: 13 }}><strong>Live Irradiance:</strong> {weather.shortwaveRadiationWm2 ?? 'N/A'} W/m² (instantaneous)</p>
        </section>

        {/* 3. Solar Intelligence */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Sun size={15} /> 3. Solar Intelligence</h4>
            <DataStatusBadge provenance={solar.provenance} compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Solar Score:</strong> {solar.solarScore}/100 ({solar.suitabilityGrade})</p>
          <p style={{ fontSize: 13 }}><strong>Daily / Annual GHI:</strong> {solar.ghiKwhM2Day ?? 'N/A'} kWh/m²/d ({solar.annualIrradiationKwhM2Yr ?? 'N/A'} kWh/m²/yr)</p>
          <p style={{ fontSize: 13 }}><strong>DNI / DHI:</strong> {solar.dniKwhM2Day ?? 'N/A'} / {solar.dhiKwhM2Day ?? 'N/A'} kWh/m²/d</p>
          <p style={{ fontSize: 13 }}><strong>Sunshine Duration:</strong> {solar.annualSunshineHours ?? 'N/A'} hrs/yr • Seasonal CV: {solar.seasonalVariabilityCvPercent ?? 'N/A'}%</p>
        </section>

        {/* 4. Wind Intelligence */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Wind size={15} /> 4. Wind Intelligence</h4>
            <DataStatusBadge provenance={wind.provenance} compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Wind Score:</strong> {wind.windScore}/100 ({wind.suitabilityGrade})</p>
          <p style={{ fontSize: 13 }}><strong>10m / 80m / 100m Wind:</strong> {wind.windSpeed10mMps ?? 'N/A'} / {wind.windSpeed80mMps ?? 'N/A'} / {wind.windSpeed100mMps ?? 'N/A'} m/s</p>
          <p style={{ fontSize: 13 }}><strong>Hub ({config.windHubHeightM}m):</strong> {wind.hubHeightWindSpeedMps ?? 'N/A'} m/s ({wind.hubHeightSourceType}) • Dir: {degToCompassLabel(wind.windDirectionDeg)}</p>
          <p style={{ fontSize: 13 }}><strong>Power-Curve CF / Consistency:</strong> {wind.estimatedCapacityFactorPercent ?? 'N/A'}% • {wind.windConsistencyPercent ?? 'N/A'}/100</p>
        </section>

        {/* 5. Land Suitability */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><ShieldAlert size={15} /> 5. Land Suitability</h4>
            <DataStatusBadge provenance={land.provenance} compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Solar / Wind Land Scores:</strong> {land.solarLandScore}/100 • {land.windLandScore}/100</p>
          <p style={{ fontSize: 13 }}><strong>Land Cover:</strong> {landCover.primaryClass}</p>
          <p style={{ fontSize: 13 }}><strong>OSM Infrastructure:</strong> {infrastructure.summaryText}</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{land.screeningNotice}</p>
        </section>

        {/* 6. Terrain Analysis */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Mountain size={15} /> 6. Terrain Analysis</h4>
            <DataStatusBadge provenance={elevation.provenance} compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Elevation (Copernicus DEM):</strong> {elevation.elevationM !== null ? `${elevation.elevationM} m MSL` : 'Unavailable'}</p>
          <p style={{ fontSize: 13 }}><strong>Slope Gradient:</strong> {elevation.slopeDegrees !== null ? `${elevation.slopeDegrees}° (${elevation.slopeCategory})` : 'Unavailable'}</p>
          <p style={{ fontSize: 13 }}><strong>Terrain Aspect:</strong> {elevation.aspectLabel ?? 'Unavailable'}</p>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{wind.terrainInfluenceNote}</p>
        </section>

        {/* 7. Renewable Energy Recommendation */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Cpu size={15} /> 7. Renewable Energy Recommendation</h4>
            <span className="badge badge-live">{decision.confidence} Confidence</span>
          </div>
          <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Decision: {decision.recommendation}</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{decision.whyRecommended}</p>
          <p style={{ fontSize: 11, color: 'var(--text-subtle)', marginTop: 6 }}>{decision.engineTypeLabel}</p>
        </section>

        {/* 8. Energy Generation Forecast */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Zap size={15} /> 8. Energy Generation Forecast</h4>
            <DataStatusBadge status="MODELLED ESTIMATE" compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Installed Capacity:</strong> {profitability.totalInstalledKw.toLocaleString()} kW ({profitability.installedSolarKw} kWp Solar + {profitability.installedWindKw} kW Wind)</p>
          <p style={{ fontSize: 13 }}><strong>Annual Generation:</strong> {(profitability.totalAnnualGenerationKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh/yr</p>
          <p style={{ fontSize: 13 }}><strong>{config.projectLifetimeYears}-Year Lifetime Output:</strong> {(profitability.lifetimeGenerationKwh / 1000000).toFixed(2)} GWh</p>
          <p style={{ fontSize: 13 }}><strong>Required / Available Land:</strong> {profitability.requiredLandHa} ha / {profitability.availableLandHa} ha ({profitability.fitsLand ? 'Fits' : 'Shortage'})</p>
        </section>

        {/* 9. Investment & Profitability */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><DollarSign size={15} /> 9. Investment &amp; Profitability ({profitability.currency})</h4>
            <DataStatusBadge provenance={profitability.provenance} compact />
          </div>
          <p style={{ fontSize: 13 }}><strong>Total CAPEX / Annual OPEX:</strong> {formatCurrency(profitability.totalCapex, profitability.currency)} / {formatCurrency(profitability.annualOpex, profitability.currency)}</p>
          <p style={{ fontSize: 13 }}><strong>Annual Revenue / Net Cash Flow:</strong> {formatCurrency(profitability.annualGrossRevenue, profitability.currency)} / {formatCurrency(profitability.netAnnualCashFlow, profitability.currency)}</p>
          <p style={{ fontSize: 13 }}><strong>Simple Payback / ROI / LCOE:</strong> {profitability.simplePaybackYears ?? 'N/A'} yrs • {profitability.estimatedRoiPercent}% • {profitability.lcoePerKwh ?? 'N/A'} {profitability.currency}/kWh</p>
        </section>

        {/* 10. Environmental Constraints */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={15} /> 10. Environmental Constraints</h4>
          </div>
          <ul style={{ paddingLeft: 18, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[...decision.environmentalLimitations, ...decision.negativeIndicators].length === 0 ? (
              <li>No major automated exclusions detected; ground survey still mandatory.</li>
            ) : (
              [...decision.environmentalLimitations, ...decision.negativeIndicators].map((item, idx) => (
                <li key={idx}>{item}</li>
              ))
            )}
          </ul>
        </section>

        {/* 11. Data Sources & Confidence */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Database size={15} /> 11. Data Sources &amp; Confidence</h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
            <div><strong>Forecast Telemetry:</strong> {weather.source} — <DataStatusBadge status={weather.status === 'Unavailable' ? 'UNAVAILABLE' : 'LIVE DATA'} cached={weather.cached} compact /></div>
            <div><strong>Historical Climate:</strong> {historical.provenance.source} — <DataStatusBadge provenance={historical.provenance} compact /></div>
            <div><strong>Terrain DEM:</strong> {elevation.provenance.source} — <DataStatusBadge provenance={elevation.provenance} compact /></div>
            <div><strong>Land Cover:</strong> {landCover.provenance.source} — <DataStatusBadge provenance={landCover.provenance} compact /></div>
            <div><strong>Infrastructure:</strong> {infrastructure.provenance.source} — <DataStatusBadge provenance={infrastructure.provenance} compact /></div>
          </div>
        </section>

        {/* 12. Final Feasibility Report */}
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: 6 }}><FileCheck size={15} /> 12. Final Feasibility Summary</h4>
          </div>
          <ul style={{ paddingLeft: 18, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {decision.positiveIndicators.slice(0, 3).map((p, i) => (
              <li key={i}><CheckCircle2 size={11} style={{ marginRight: 4, color: 'var(--status-success)' }} />{p}</li>
            ))}
            {decision.missingInformation.map((m, i) => (
              <li key={`miss-${i}`} style={{ color: 'var(--text-muted)' }}>Gap: {m}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};
