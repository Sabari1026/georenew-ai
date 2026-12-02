// src/components/WeatherReport.tsx
import React from 'react';
import {
  Cloud,
  Droplets,
  Wind,
  Compass,
  SunMedium,
  RefreshCw,
  Clock,
  AlertCircle
} from 'lucide-react';
import { WeatherData } from '../types';
import { DataStatusBadge } from './DataStatusBadge';
import { degToCompassLabel } from '../utils/unitConversions';
import './WeatherReport.css';

interface WeatherReportProps {
  weather: WeatherData | null;
  isLoading: boolean;
  onRefresh: () => void;
}

export const WeatherReport: React.FC<WeatherReportProps> = ({
  weather,
  isLoading,
  onRefresh
}) => {
  if (isLoading && !weather) {
    return (
      <div className="weather-card ui-card">
        <div className="skeleton-pulse" style={{ height: 18, width: '60%', marginBottom: 12 }} />
        <div className="skeleton-pulse" style={{ height: 42, width: '45%', marginBottom: 12 }} />
        <div className="skeleton-pulse" style={{ height: 70, width: '100%' }} />
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="weather-card empty-state ui-card">
        <span>No live weather telemetry loaded yet.</span>
        <button className="btn btn-sm btn-outline" onClick={onRefresh}>
          Fetch Weather
        </button>
      </div>
    );
  }

  const isUnavailable = weather.status === 'Unavailable';

  return (
    <div className="weather-card ui-card">
      <div className="card-header-row">
        <div className="header-title-group">
          <SunMedium size={16} className="section-icon" />
          <h4>Live Environmental Conditions</h4>
        </div>
        <div className="header-meta-group">
          <DataStatusBadge
            status={isUnavailable ? 'UNAVAILABLE' : 'LIVE DATA'}
            cached={weather.status === 'Cached' || weather.cached}
            compact
          />
          <button
            className="icon-refresh-btn"
            onClick={onRefresh}
            title="Refresh Live Weather"
            disabled={isLoading}
          >
            <RefreshCw size={13} className={isLoading ? 'spinning' : ''} />
          </button>
        </div>
      </div>

      {isUnavailable ? (
        <div className="search-error-banner" style={{ borderRadius: 6, marginTop: 8 }}>
          <AlertCircle size={15} />
          <span>{weather.errorMessage || 'Live meteorological telemetry is unavailable.'}</span>
        </div>
      ) : (
        <>
          <div className="weather-primary-readout">
            <div className="temp-display">
              <span className="temp-val">
                {weather.temperatureC !== null ? `${Math.round(weather.temperatureC)}°C` : 'N/A'}
              </span>
              <span className="feels-like">
                Feels {weather.feelsLikeC !== null && weather.feelsLikeC !== undefined ? `${Math.round(weather.feelsLikeC)}°C` : 'N/A'}
              </span>
            </div>
            <div className="weather-summary">
              <span className="condition-badge">{weather.weatherConditionText}</span>
              <span className="day-night-indicator">{weather.isDay ? '☀️ Daytime' : '🌙 Nighttime'}</span>
            </div>
          </div>

          <div className="weather-telemetry-grid">
            <div className="telemetry-item">
              <div className="item-label">
                <Cloud size={13} />
                <span>Cloud Cover</span>
              </div>
              <div className="item-value">
                {weather.cloudCoverPercent !== null ? `${weather.cloudCoverPercent}%` : 'N/A'}
              </div>
              {weather.cloudCoverPercent !== null && (
                <div className="mini-progress-track">
                  <div
                    className="mini-progress-fill cloud-fill"
                    style={{ width: `${weather.cloudCoverPercent}%` }}
                  />
                </div>
              )}
            </div>

            <div className="telemetry-item">
              <div className="item-label">
                <Droplets size={13} />
                <span>Humidity</span>
              </div>
              <div className="item-value">
                {weather.relativeHumidityPercent !== null ? `${weather.relativeHumidityPercent}%` : 'N/A'}
              </div>
              {weather.relativeHumidityPercent !== null && (
                <div className="mini-progress-track">
                  <div
                    className="mini-progress-fill humidity-fill"
                    style={{ width: `${weather.relativeHumidityPercent}%` }}
                  />
                </div>
              )}
            </div>

            <div className="telemetry-item">
              <div className="item-label">
                <Wind size={13} />
                <span>Wind (10m / 80m)</span>
              </div>
              <div className="item-value">
                {weather.windSpeedMps !== null ? `${weather.windSpeedMps} m/s` : 'N/A'}
                {weather.windSpeed80mMps !== null && weather.windSpeed80mMps !== undefined
                  ? ` / ${weather.windSpeed80mMps} m/s`
                  : ''}
              </div>
              <div className="item-sub">
                Gusts: {weather.windGustsMps !== null ? `${weather.windGustsMps} m/s` : 'N/A'}
              </div>
            </div>

            <div className="telemetry-item">
              <div className="item-label">
                <Compass size={13} />
                <span>Direction &amp; Precip</span>
              </div>
              <div className="item-value">
                {weather.windDirectionDeg !== null
                  ? `${weather.windDirectionDeg}° (${degToCompassLabel(weather.windDirectionDeg)})`
                  : 'N/A'}
              </div>
              <div className="item-sub">
                Precip: {weather.precipitationMm !== null ? `${weather.precipitationMm} mm` : 'N/A'}
              </div>
            </div>
          </div>

          <div className="weather-telemetry-grid" style={{ marginTop: 8 }}>
            <div className="telemetry-item">
              <div className="item-label"><span>Shortwave Rad.</span></div>
              <div className="item-value">
                {weather.shortwaveRadiationWm2 !== null && weather.shortwaveRadiationWm2 !== undefined
                  ? `${weather.shortwaveRadiationWm2} W/m²`
                  : 'N/A'}
              </div>
            </div>
            <div className="telemetry-item">
              <div className="item-label"><span>Direct / Diffuse</span></div>
              <div className="item-value" style={{ fontSize: 12 }}>
                {weather.directNormalIrradianceWm2 ?? 'N/A'} / {weather.diffuseHorizontalIrradianceWm2 ?? 'N/A'} W/m²
              </div>
            </div>
          </div>
        </>
      )}

      <div className="land-card-footer" style={{ marginTop: 10 }}>
        <div className="provenance-tag">
          <Clock size={11} />
          <span>{new Date(weather.timestamp).toLocaleTimeString()}</span>
        </div>
        <span className="source-label">{weather.source}</span>
      </div>
    </div>
  );
};
