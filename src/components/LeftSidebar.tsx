// src/components/LeftSidebar.tsx
import React from 'react';
import {
  MapPin,
  Bookmark,
  Sun,
  Wind,
  AlertTriangle,
  Info,
  Calendar,
  Layers
} from 'lucide-react';
import { SiteAssessment, WeatherData } from '../types';
import { WeatherReport } from './WeatherReport';
import { LandReport } from './LandReport';
import { toggleSaveSite, isSiteSaved } from '../services/siteAssessmentService';
import './LeftSidebar.css';

interface LeftSidebarProps {
  site: SiteAssessment;
  weather: WeatherData | null;
  isLoadingWeather: boolean;
  onRefreshWeather: () => void;
  onSavedChange?: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  site,
  weather,
  isLoadingWeather,
  onRefreshWeather,
  onSavedChange
}) => {
  const isSaved = isSiteSaved(site.id);

  const handleToggleSave = () => {
    toggleSaveSite(site);
    if (onSavedChange) onSavedChange();
  };

  return (
    <aside className="left-sidebar-container no-print">
      {/* 1. Selected Location Identity Card */}
      <div className="location-identity-card ui-card">
        <div className="identity-header">
          <div className="location-pin-wrap">
            <MapPin size={18} className="pin-icon" />
          </div>
          <div className="location-title-wrap">
            <h3 className="location-name">{site.name}</h3>
            <span className="location-region">
              {site.district}, {site.state}
            </span>
          </div>
          <button
            className={`save-toggle-btn ${isSaved ? 'saved' : ''}`}
            onClick={handleToggleSave}
            title={isSaved ? 'Remove from Saved Sites' : 'Save Site to LocalStorage'}
          >
            <Bookmark size={16} />
          </button>
        </div>

        <div className="coords-elevation-row">
          <div className="coord-block">
            <span className="lbl">Coordinates</span>
            <strong className="val">
              {site.latitude.toFixed(4)}°N, {site.longitude.toFixed(4)}°E
            </strong>
          </div>
          <div className="elevation-block">
            <span className="lbl">Elevation</span>
            <strong className="val">{site.elevationM} m MSL</strong>
          </div>
        </div>

        <div className="site-type-badge-row">
          <span className="type-chip">Site: {site.siteType.replace('-', ' ')}</span>
          <span className="type-chip">ID: {site.id}</span>
        </div>
      </div>

      {/* 2. Live Weather Telemetry */}
      <WeatherReport
        weather={weather}
        isLoading={isLoadingWeather}
        onRefresh={onRefreshWeather}
      />

      {/* 3. Solar Resource Card */}
      <div className="solar-resource-card ui-card">
        <div className="resource-header">
          <div className="title-group">
            <Sun size={16} className="solar-icon" />
            <h4>Solar Resource Profile</h4>
          </div>
          <span className="resource-grade grade-solar">
            {site.solarRecommendation}
          </span>
        </div>

        <div className="score-progress-group">
          <div className="score-row">
            <span className="score-label">Solar Resource Suitability Score</span>
            <strong className="score-value">{site.solarSuitabilityScore} / 100</strong>
          </div>
          <div className="score-bar-track">
            <div
              className="score-bar-fill fill-solar"
              style={{ width: `${site.solarSuitabilityScore}%` }}
            ></div>
          </div>
        </div>

        <div className="resource-metrics-grid">
          <div className="resource-metric-box">
            <span className="metric-title">Daily Global Horizontal (GHI)</span>
            <div className="metric-large">
              <span className="val">{site.solarGhiKwhM2Day.toFixed(1)}</span>
              <span className="unit">kWh/m²/day</span>
            </div>
            <span className="sub-hint">Typical 12-mo solar insolation</span>
          </div>

          <div className="resource-metric-box">
            <span className="metric-title">Peak Solar Irradiance</span>
            <div className="metric-large">
              <span className="val">~{site.solarIrradianceWm2}</span>
              <span className="unit">W/m²</span>
            </div>
            <span className="sub-hint">Clear-sky midday reference</span>
          </div>
        </div>

        <div className="unit-clarity-notice">
          <Info size={12} className="info-icon" />
          <span>
            <strong>Unit Distinction:</strong> Instantaneous power (W/m²) differs from cumulative daily solar energy (kWh/m²/day). Solar yield calculations utilize long-term daily GHI.
          </span>
        </div>
      </div>

      {/* 4. Wind Resource Card */}
      <div className="wind-resource-card ui-card">
        <div className="resource-header">
          <div className="title-group">
            <Wind size={16} className="wind-icon" />
            <h4>Wind Resource Profile</h4>
          </div>
          <span className="resource-grade grade-wind">
            {site.windRecommendation}
          </span>
        </div>

        <div className="score-progress-group">
          <div className="score-row">
            <span className="score-label">Wind Resource Suitability Score</span>
            <strong className="score-value">{site.windSuitabilityScore} / 100</strong>
          </div>
          <div className="score-bar-track">
            <div
              className="score-bar-fill fill-wind"
              style={{ width: `${site.windSuitabilityScore}%` }}
            ></div>
          </div>
        </div>

        <div className="resource-metrics-grid">
          <div className="resource-metric-box">
            <span className="metric-title">Hub-Height Wind Speed (100m)</span>
            <div className="metric-large">
              <span className="val">{site.windSpeed100mMps.toFixed(1)}</span>
              <span className="unit">m/s</span>
            </div>
            <span className="sub-hint">Commercial turbine hub height</span>
          </div>

          <div className="resource-metric-box">
            <span className="metric-title">Surface Reference Speed (10m)</span>
            <div className="metric-large">
              <span className="val">{site.windSpeed10mMps.toFixed(1)}</span>
              <span className="unit">m/s</span>
            </div>
            <span className="sub-hint">Meteorological ground height</span>
          </div>
        </div>

        {/* Mandatory Hub-Height Distinction Warning */}
        <div className="hub-height-warning-banner">
          <AlertTriangle size={14} className="warning-icon" />
          <div className="warning-content">
            <strong>Hub Height Warning:</strong>
            <p>
              Surface weather station wind speed (10m) cannot be used to estimate wind farm yields. Commercial turbines operate at 100m–140m where atmospheric shear produces significantly higher velocities.
            </p>
          </div>
        </div>

        <div className="wind-variability-row">
          <span>Wind Seasonality Pattern:</span>
          <strong>{site.windVariability.toUpperCase()}</strong>
        </div>
      </div>

      {/* 5. Land Intelligence Report */}
      <LandReport site={site} />
    </aside>
  );
};
