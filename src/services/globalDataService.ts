// Global Environmental Data Orchestrator
import { GlobalLocation, GlobalEnvironmentalBundle } from '../types';
import { fetchLiveWeather, fetchHistoricalClimate } from './weatherService';
import { fetchElevationAndTerrain } from './elevationService';
import { fetchOsmInfrastructure } from './osmInfrastructureService';
import { fetchLandCover } from './landCoverService';

/**
 * Fetches all global environmental datasets for an arbitrary worldwide coordinate in parallel,
 * respecting AbortSignal cancellation when the user switches locations rapidly.
 */
export async function fetchGlobalEnvironmentalBundle(
  location: GlobalLocation,
  signal?: AbortSignal
): Promise<GlobalEnvironmentalBundle> {
  const { latitude, longitude } = location;

  const [weather, historical, elevation, infrastructure] = await Promise.all([
    fetchLiveWeather(latitude, longitude, signal),
    fetchHistoricalClimate(latitude, longitude, signal),
    fetchElevationAndTerrain(latitude, longitude, signal),
    fetchOsmInfrastructure(latitude, longitude, signal)
  ]);

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const landCover = await fetchLandCover(latitude, longitude, elevation, infrastructure, signal);

  const warnings: string[] = [];
  if (weather.status === 'Unavailable') {
    warnings.push('Live weather telemetry is currently unavailable.');
  }
  if (historical.provenance.status === 'UNAVAILABLE') {
    warnings.push('12-month historical climate archive could not be retrieved.');
  }
  if (elevation.provenance.status === 'UNAVAILABLE') {
    warnings.push('DEM elevation and terrain slope could not be retrieved.');
  }
  if (landCover.provenance.status === 'UNAVAILABLE') {
    warnings.push('Point-level land-cover classification is unavailable.');
  }
  if (infrastructure.provenance.status === 'UNAVAILABLE') {
    warnings.push('OpenStreetMap infrastructure screening is unavailable.');
  }
  if (elevation.isLikelyWaterOrOcean) {
    warnings.push('Location elevation is at/below sea level (<= 0 m); likely offshore/water body.');
  }

  return {
    location,
    weather,
    historical,
    elevation,
    landCover,
    infrastructure,
    fetchedAt: new Date().toISOString(),
    warnings
  };
}
