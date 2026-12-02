// src/components/LeftSidebar.tsx
import React from 'react';
import {
  MapPin,
  Bookmark,
  Sun,
  Wind,
  AlertTriangle,
  Info
} from 'lucide-react';
import { GlobalLocation, GlobalSiteAnalysis } from '../types';
import { WeatherReport } from './WeatherReport';
import { LandReport } from './LandReport';
import { DataStatusBadge } from './DataStatusBadge';
import { saveOrToggleLocation, isSiteSaved } from '../services/siteAssessmentService';
import { formatCoordinateDisplay } from '../utils/dataValidation';
import { degToCompassLabel } from '../utils/unitConversions';
import './LeftSidebar.css';

interface LeftSidebarProps {
  location: GlobalLocation;
  analysis: GlobalSiteAnalysis | null;
  isAnalyzing: boolean;
  onRefreshData: () => void;
  onSavedChange?: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  location,
  analysis,
  isAnalyzing,
  onRefreshData,
  onSavedChange
}) => {
  const isSaved = isSiteSaved(location.id);

  const handleToggleSave = () => {
    saveOrToggleLocation({
      location,
      recommendation: analysis?.decision.recommendation || 'SOLAR',
      solarScore: analysis?.solar.solarScore ?? 0,
      windScore: analysis?.wind.windScore ?? 0,
      installedCapacityKw: analysis?.profitability.totalInstalledKw ?? 0
    });
    if (onSavedChange) onSavedChange();
  };

  return (
    <aside className="left-sidebar-container no-print">
      {/* 1. Location Overview Card */}
      <div className="location-identity-card ui-card">
        <div className="identity-header">
          <div className="location-pin-wrap">
            <MapPin size={18} className="pin-icon" />
          </div>
          <div className="location-title-wrap">
            <h3 className="location-name">{location.name}</h3>
            <span className="location-region">
              {[location.district, location.adminRegion, location.country].filter(Boolean).join(', ')}
            </span>
          </div>
          <button
            className={`save-toggle-btn ${isSaved ? 'saved' : ''}`}
            onClick={handleToggleSave}
            title={isSaved ? 'Remove from Saved Locations' : 'Bookmark Location'}
          >
            <Bookmark size={16} />
          </button>
        </div>

        <div className="coords-elevation-row">
          <div className="coord-block">
            <span className="lbl">Coordinates</span>
            <strong className="val">
              {formatCoordinateDisplay(location.latitude, location.longitude)}
            </strong>
          </div>
          <div className="elevation-block">
            <span className="lbl">Elevation (DEM)</span>
            <strong className="val">
              {analysis?.bundle.elevation.elevationM !== null &&
              analysis?.bundle.elevation.elevationM !== undefined
                ? `${analysis.bundle.elevation.elevationM} m MSL`
                : isAnalyzing
                ? 'Loading...'
                : 'Unavailable'}
            </strong>
          </div>
        </div>

        <div className="site-type-badge-row">
          <span className="type-chip">Source: {location.source}</span>
          {location.countryCode && <span className="type-chip">{location.countryCode}</span>}
        </div>
      </div>

      {/* 2. Live Environmental Conditions */}
      <WeatherReport
        weather={analysis?.bundle.weather ?? null}
        isLoading={isAnalyzing}
        onRefresh={onRefreshData}
      />

      {/* Loading Skeleton while Global Analysis Bundle computes */}
      {isAnalyzing && !analysis ? (
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="skeleton-pulse" style={{ height: 18, width: '65%' }} />
          <div className="skeleton-pulse" style={{ height: 60, width: '100%' }} />
          <div className="skeleton-pulse" style={{ height: 18, width: '55%' }} />
          <div className="skeleton-pulse" style={{ height: 60, width: '100%' }} />
        </div>
      ) : analysis ? (
        <>
          {/* 3. Solar Intelligence Card */}
          <div className="solar-resource-card ui-card">
            <div className="resource-header">
              <div className="title-group">
                <Sun size={16} className="solar-icon" />
                <h4>Solar Intelligence</h4>
              </div>
              <DataStatusBadge provenance={analysis.solar.provenance} compact />
            </div>

            <div className="score-progress-group">
              <div className="score-row">
                <span className="score-label">
                  Solar Suitability ({analysis.solar.suitabilityGrade})
                </span>
                <strong className="score-value">{analysis.solar.solarScore} / 100</strong>
              </div>
              <div className="score-bar-track">
                <div
                  className="score-bar-fill fill-solar"
                  style={{ width: `${analysis.solar.solarScore}%` }}
                />
              </div>
            </div>

            <div className="resource-metrics-grid">
              <div className="resource-metric-box">
                <span className="metric-title">Daily GHI (Historical)</span>
                <div className="metric-large">
                  <span className="val">
                    {analysis.solar.ghiKwhM2Day !== null ? analysis.solar.ghiKwhM2Day.toFixed(2) : 'N/A'}
                  </span>
                  <span className="unit">kWh/m²/d</span>
                </div>
                <span className="sub-hint">
                  {analysis.solar.annualIrradiationKwhM2Yr !== null
                    ? `${analysis.solar.annualIrradiationKwhM2Yr.toLocaleString()} kWh/m²/yr`
                    : 'Archive unavailable'}
                </span>
              </div>

              <div className="resource-metric-box">
                <span className="metric-title">DNI / DHI (Daily Avg)</span>
                <div className="metric-large">
                  <span className="val" style={{ fontSize: 15 }}>
                    {analysis.solar.dniKwhM2Day !== null ? analysis.solar.dniKwhM2Day.toFixed(1) : 'N/A'} /{' '}
                    {analysis.solar.dhiKwhM2Day !== null ? analysis.solar.dhiKwhM2Day.toFixed(1) : 'N/A'}
                  </span>
                </div>
                <span className="sub-hint">
                  Sunshine:{' '}
                  {analysis.solar.annualSunshineHours !== null
                    ? `${analysis.solar.annualSunshineHours} hrs/yr`
                    : 'N/A'}
                </span>
              </div>
            </div>

            <div className="unit-clarity-notice">
              <Info size={12} className="info-icon" />
              <span>
                <strong>Units &amp; Seasonality:</strong> Annual yield uses true daily irradiation (kWh/m²/day) &amp; POA tilt factor ({analysis.solar.tiltOrientationFactor}×), never instantaneous W/m²×24. Seasonal CV:{' '}
                {analysis.solar.seasonalVariabilityCvPercent !== null
                  ? `${analysis.solar.seasonalVariabilityCvPercent}%`
                  : 'N/A'}.
              </span>
            </div>
          </div>

          {/* 4. Wind Intelligence Card */}
          <div className="wind-resource-card ui-card">
            <div className="resource-header">
              <div className="title-group">
                <Wind size={16} className="wind-icon" />
                <h4>Wind Intelligence</h4>
              </div>
              <DataStatusBadge provenance={analysis.wind.provenance} compact />
            </div>

            <div className="score-progress-group">
              <div className="score-row">
                <span className="score-label">
                  Wind Suitability ({analysis.wind.suitabilityGrade})
                </span>
                <strong className="score-value">{analysis.wind.windScore} / 100</strong>
              </div>
              <div className="score-bar-track">
                <div
                  className="score-bar-fill fill-wind"
                  style={{ width: `${analysis.wind.windScore}%` }}
                />
              </div>
            </div>

            <div className="resource-metrics-grid">
              <div className="resource-metric-box">
                <span className="metric-title">
                  Hub Speed ({analysis.wind.hubHeightSourceType === 'modelled' ? 'ERA5 Modelled' : 'Log-Extrapolated'})
                </span>
                <div className="metric-large">
                  <span className="val">
                    {analysis.wind.hubHeightWindSpeedMps !== null
                      ? analysis.wind.hubHeightWindSpeedMps.toFixed(1)
                      : 'N/A'}
                  </span>
                  <span className="unit">m/s</span>
                </div>
                <span className="sub-hint">
                  Power-curve CF: {analysis.wind.estimatedCapacityFactorPercent ?? 'N/A'}%
                </span>
              </div>

              <div className="resource-metric-box">
                <span className="metric-title">Surface 10m / Live 80m</span>
                <div className="metric-large">
                  <span className="val" style={{ fontSize: 15 }}>
                    {analysis.wind.windSpeed10mMps !== null ? analysis.wind.windSpeed10mMps.toFixed(1) : 'N/A'} /{' '}
                    {analysis.wind.windSpeed80mMps !== null ? analysis.wind.windSpeed80mMps.toFixed(1) : 'N/A'}
                  </span>
                  <span className="unit">m/s</span>
                </div>
                <span className="sub-hint">
                  Dir: {analysis.wind.windDirectionDeg !== null
                    ? `${analysis.wind.windDirectionDeg}° (${degToCompassLabel(analysis.wind.windDirectionDeg)})`
                    : 'N/A'}
                </span>
              </div>
            </div>

            <div className="hub-height-warning-banner">
              <AlertTriangle size={14} className="warning-icon" />
              <div className="warning-content">
                <strong>Hub Height &amp; Shear Note:</strong>
                <p>
                  {analysis.wind.hubHeightSourceType === 'modelled'
                    ? '100m speed uses Open-Meteo ERA5 reanalysis; higher/lower hub heights are log-law extrapolated.'
                    : 'Hub-height speed is extrapolated from 10m surface data via log-law wind shear.'}{' '}
                  Consistency: {analysis.wind.windConsistencyPercent ?? 'N/A'}/100.
                </p>
              </div>
            </div>
          </div>

          {/* 5. Land Suitability & Terrain */}
          <LandReport bundle={analysis.bundle} land={analysis.land} />
        </>
      ) : null}
    </aside>
  );
};
