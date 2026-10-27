// src/components/WeatherReport.tsx
import React from 'react';
import {
  Cloud,
  Droplets,
  Wind,
  Compass,
  Thermometer,
  SunMedium,
  RefreshCw,
  Clock,
  Radio
} from 'lucide-react';
import { WeatherData } from '../types';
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
      <div className="weather-card loading-state">
        <div className="spinner-sm"></div>
        <span>Fetching live meteorological telemetry...</span>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="weather-card empty-state">
        <span>No weather telemetry available.</span>
        <button className="btn btn-sm btn-outline" onClick={onRefresh}>
          Retry Fetch
        </button>
      </div>
    );
  }

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Live':
        return 'badge-live';
      case 'Cached':
        return 'badge-cached';
      case 'Demo':
        return 'badge-demo';
      default:
        return 'badge-unavailable';
    }
  };

  return (
    <div className="weather-card ui-card">
      <div className="card-header-row">
        <div className="header-title-group">
          <SunMedium size={16} className="section-icon" />
          <h4>Live Weather Telemetry</h4>
        </div>
        <div className="header-meta-group">
          <span className={`badge ${getStatusBadgeClass(weather.status)}`}>
            {weather.status === 'Live' ? '● LIVE' : weather.status.toUpperCase()}
          </span>
          <button
            className="icon-refresh-btn"
            onClick={onRefresh}
            title="Refresh Weather Telemetry"
            disabled={isLoading}
          >
            <RefreshCw size={13} className={isLoading ? 'spinning' : ''} />
          </button>
        </div>
      </div>

      <div className="weather-primary-readout">
        <div className="temp-display">
          <span className="temp-val">{Math.round(weather.temperatureC)}°C</span>
          <span className="feels-like">Feels {Math.round(weather.feelsLikeC ?? weather.temperatureC)}°C</span>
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
          <div className="item-value">{weather.cloudCoverPercent}%</div>
          <div className="mini-progress-track">
            <div
              className="mini-progress-fill cloud-fill"
              style={{ width: `${weather.cloudCoverPercent}%` }}
            ></div>
          </div>
        </div>

        <div className="telemetry-item">
          <div className="item-label">
            <Droplets size={13} />
            <span>Humidity</span>
          </div>
          <div className="item-value">{weather.relativeHumidityPercent}%</div>
          <div className="mini-progress-track">
            <div
              className="mini-progress-fill humidity-fill"
              style={{ width: `${weather.relativeHumidityPercent}%` }}
            ></div>
          </div>
        </div>

        <div className="telemetry-item">
          <div className="item-label">
            <Wind size={13} />
            <span>Surface Wind (10m)</span>
          </div>
          <div className="item-value">
            {weather.windSpeedMps.toFixed(1)} <span className="unit">m/s</span>
          </div>
          <span className="sub-val">Gusts {weather.windGustsMps.toFixed(1)} m/s</span>
        </div>

        <div className="telemetry-item">
          <div className="item-label">
            <Compass size={13} />
            <span>Direction</span>
          </div>
          <div className="item-value">{weather.windDirectionDeg}°</div>
          <span className="sub-val">{getCardinalDirection(weather.windDirectionDeg)}</span>
        </div>
      </div>

      {weather.globalHorizontalIrradianceWm2 !== undefined && weather.globalHorizontalIrradianceWm2 > 0 && (
        <div className="solar-irradiance-callout">
          <span className="callout-lbl">Instantaneous Global Irradiance:</span>
          <strong>{Math.round(weather.globalHorizontalIrradianceWm2)} W/m²</strong>
        </div>
      )}

      <div className="weather-card-footer">
        <div className="provenance-info">
          <Radio size={11} />
          <span>Source: {weather.source}</span>
        </div>
        <div className="timestamp-info">
          <Clock size={11} />
          <span>{formatTimestamp(weather.timestamp)}</span>
        </div>
      </div>
    </div>
  );
};

function getCardinalDirection(deg: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round((deg % 360) / 22.5);
  return directions[index % 16];
}

function formatTimestamp(isoStr: string): string {
  try {
    const d = new Date(isoStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
}
