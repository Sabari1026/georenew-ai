// Weather Service: Integrates with Open-Meteo public API with caching & offline demo fallbacks
import { WeatherData, DataFreshnessStatus } from '../types';

interface CachedEntry {
  data: WeatherData;
  timestamp: number;
}

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const memoryCache = new Map<string, CachedEntry>();

const WMO_WEATHER_CODES: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow fall',
  73: 'Moderate snow fall',
  75: 'Heavy snow fall',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail'
};

export function getWeatherConditionText(code: number): string {
  return WMO_WEATHER_CODES[code] || 'Variable sky conditions';
}

/**
 * Fetches real-time weather, solar radiation, and wind parameters from Open-Meteo
 */
export async function fetchLiveWeather(
  latitude: number,
  longitude: number,
  referenceGhi: number = 5.4,
  referenceWindSpeed: number = 5.2
): Promise<WeatherData> {
  const cacheKey = `${latitude.toFixed(3)},${longitude.toFixed(3)}`;

  // 1. Check in-memory cache
  const cached = memoryCache.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return {
      ...cached.data,
      status: 'Cached'
    };
  }

  // 2. Try fetching from Open-Meteo
  const baseUrl = import.meta.env.VITE_WEATHER_API_BASE_URL || 'https://api.open-meteo.com/v1';
  const url = `${baseUrl}/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(
    4
  )}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,direct_normal_irradiance,diffuse_radiation,global_horizontal_irradiance&wind_speed_unit=ms`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Open-Meteo responded with status ${response.status}`);
    }

    const json = await response.json();
    const curr = json.current;

    if (!curr) {
      throw new Error('Malformed Open-Meteo response payload');
    }

    const liveData: WeatherData = {
      timestamp: curr.time || new Date().toISOString(),
      source: 'Open-Meteo Public API',
      status: 'Live',
      temperatureC: curr.temperature_2m ?? 28,
      feelsLikeC: curr.apparent_temperature ?? curr.temperature_2m ?? 28,
      cloudCoverPercent: curr.cloud_cover ?? 15,
      relativeHumidityPercent: curr.relative_humidity_2m ?? 50,
      precipitationMm: curr.precipitation ?? 0,
      windSpeedMps: curr.wind_speed_10m ?? 4.5,
      windDirectionDeg: curr.wind_direction_10m ?? 220,
      windGustsMps: curr.wind_gusts_10m ?? (curr.wind_speed_10m ? curr.wind_speed_10m * 1.3 : 6.0),
      weatherCode: curr.weather_code ?? 0,
      weatherConditionText: getWeatherConditionText(curr.weather_code ?? 0),
      directNormalIrradianceWm2: curr.direct_normal_irradiance,
      diffuseHorizontalIrradianceWm2: curr.diffuse_radiation,
      globalHorizontalIrradianceWm2: curr.global_horizontal_irradiance,
      isDay: curr.is_day === 1
    };

    // Store in cache
    memoryCache.set(cacheKey, { data: liveData, timestamp: now });

    return liveData;
  } catch (error) {
    clearTimeout(timeoutId);

    // If cache has an expired item, return as cached rather than pure demo
    if (cached) {
      return {
        ...cached.data,
        status: 'Cached'
      };
    }

    // Return realistic fallback demo data labeled as Demo
    return generateDemoWeather(latitude, referenceGhi, referenceWindSpeed);
  }
}

/**
 * Deterministic demo weather fallback when external API is unreachable or rate-limited
 */
export function generateDemoWeather(
  latitude: number,
  referenceGhi: number = 5.4,
  referenceWindSpeed: number = 5.2
): WeatherData {
  // Approximate seasonal daylight & temperature based on latitude
  const hour = new Date().getHours();
  const isDay = hour >= 6 && hour <= 18;
  const temp = Math.round(27 + Math.sin((latitude / 180) * Math.PI) * 5 + (isDay ? 4 : -4));
  const cloudCover = Math.max(5, Math.min(65, Math.round(35 - (referenceGhi - 5.0) * 15)));

  return {
    timestamp: new Date().toISOString(),
    source: 'GeoRenew Built-in Meteorological Climatology',
    status: 'Demo',
    temperatureC: temp,
    feelsLikeC: temp + 1,
    cloudCoverPercent: cloudCover,
    relativeHumidityPercent: 48,
    precipitationMm: 0,
    windSpeedMps: referenceWindSpeed,
    windDirectionDeg: 235,
    windGustsMps: Number((referenceWindSpeed * 1.35).toFixed(1)),
    weatherCode: cloudCover > 50 ? 3 : cloudCover > 25 ? 2 : 1,
    weatherConditionText: cloudCover > 50 ? 'Overcast' : cloudCover > 25 ? 'Partly cloudy' : 'Mainly clear',
    globalHorizontalIrradianceWm2: isDay ? Math.round(referenceGhi * 160) : 0,
    isDay
  };
}
