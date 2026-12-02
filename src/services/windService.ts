// Wind Resource Data Adapter Service
import { WeatherData, HistoricalClimateSummary } from '../types';
import { fetchLiveWeather, fetchHistoricalClimate } from './weatherService';

export interface WindResourceData {
  liveWeather: WeatherData;
  historicalClimate: HistoricalClimateSummary;
}

export async function fetchWindResourceData(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<WindResourceData> {
  const [liveWeather, historicalClimate] = await Promise.all([
    fetchLiveWeather(latitude, longitude, signal),
    fetchHistoricalClimate(latitude, longitude, signal)
  ]);
  return { liveWeather, historicalClimate };
}
