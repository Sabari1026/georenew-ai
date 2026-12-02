// Solar Resource Data Adapter Service
import { WeatherData, HistoricalClimateSummary } from '../types';
import { fetchLiveWeather, fetchHistoricalClimate } from './weatherService';

export interface SolarResourceData {
  liveWeather: WeatherData;
  historicalClimate: HistoricalClimateSummary;
}

export async function fetchSolarResourceData(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<SolarResourceData> {
  const [liveWeather, historicalClimate] = await Promise.all([
    fetchLiveWeather(latitude, longitude, signal),
    fetchHistoricalClimate(latitude, longitude, signal)
  ]);
  return { liveWeather, historicalClimate };
}
