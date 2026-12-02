// Weather & Historical Climate Service: Open-Meteo Forecast + Open-Meteo Archive APIs
import {
  WeatherData,
  HistoricalClimateSummary,
  MonthlyClimatePoint,
  DataProvenanceTag
} from '../types';
import {
  deduplicateInFlight,
  fetchJsonWithRetry,
  getCachedEntry,
  setCachedEntry
} from '../utils/locationCache';
import {
  mjM2ToKwhM2,
  extrapolateWindSpeedLogLaw
} from '../utils/unitConversions';
import {
  calculateCoefficientOfVariationPercent
} from '../utils/energyCalculations';
import { safeRound } from '../utils/dataValidation';

const LIVE_WEATHER_TTL_MS = 30 * 60 * 1000; // 30 minutes
const HISTORICAL_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow fall',
  73: 'Moderate snow fall',
  75: 'Heavy snow fall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail'
};

export function getWeatherConditionText(code: number | null | undefined): string {
  if (code === null || code === undefined) return 'Unavailable';
  return WMO_WEATHER_CODES[code] || 'Variable sky conditions';
}

interface OpenMeteoForecastResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    relative_humidity_2m?: number;
    apparent_temperature?: number;
    is_day?: number;
    precipitation?: number;
    weather_code?: number;
    cloud_cover?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
    shortwave_radiation?: number;
    direct_radiation?: number;
    diffuse_radiation?: number;
    direct_normal_irradiance?: number;
  };
  hourly?: {
    time?: string[];
    wind_speed_80m?: (number | null)[];
  };
}

/**
 * Fetches live meteorological & irradiance telemetry from Open-Meteo Forecast API.
 * Never fabricates fake numbers on API failure — returns expired cache (marked Cached) or Unavailable.
 */
export async function fetchLiveWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<WeatherData> {
  const cacheKey = `weather_live_${latitude.toFixed(3)}_${longitude.toFixed(3)}`;
  const cachedFresh = await getCachedEntry<WeatherData>(cacheKey, false);
  if (cachedFresh) {
    return {
      ...cachedFresh.value,
      status: 'Cached',
      provenanceStatus: 'LIVE DATA',
      cached: true
    };
  }

  return deduplicateInFlight(cacheKey, async () => {
    const baseUrl = import.meta.env.VITE_WEATHER_API_BASE_URL || 'https://api.open-meteo.com/v1';
    const url =
      `${baseUrl}/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,shortwave_radiation,direct_radiation,diffuse_radiation,direct_normal_irradiance` +
      `&hourly=wind_speed_80m&forecast_days=1&wind_speed_unit=ms&timezone=auto`;

    try {
      const json = await fetchJsonWithRetry<OpenMeteoForecastResponse>(url, {
        timeoutMs: 7000,
        retries: 2,
        signal
      });
      const curr = json.current;
      if (!curr) throw new Error('Malformed Open-Meteo forecast payload');

      // Extract nearest current-hour 80m wind speed if available
      let wind80m: number | null = null;
      if (json.hourly?.time && json.hourly?.wind_speed_80m && curr.time) {
        const currentHourPrefix = curr.time.slice(0, 13);
        const idx = json.hourly.time.findIndex((t) => t.startsWith(currentHourPrefix));
        const val = idx >= 0 ? json.hourly.wind_speed_80m[idx] : json.hourly.wind_speed_80m[0];
        if (typeof val === 'number' && Number.isFinite(val)) {
          wind80m = safeRound(val, 1);
        }
      }

      const liveData: WeatherData = {
        timestamp: curr.time || new Date().toISOString(),
        source: 'Open-Meteo Forecast API',
        status: 'Live',
        provenanceStatus: 'LIVE DATA',
        temperatureC: safeRound(curr.temperature_2m, 1),
        feelsLikeC: safeRound(curr.apparent_temperature ?? curr.temperature_2m, 1),
        cloudCoverPercent: safeRound(curr.cloud_cover, 0),
        relativeHumidityPercent: safeRound(curr.relative_humidity_2m, 0),
        precipitationMm: safeRound(curr.precipitation, 2),
        windSpeedMps: safeRound(curr.wind_speed_10m, 1),
        windSpeed80mMps: wind80m,
        windDirectionDeg: safeRound(curr.wind_direction_10m, 0),
        windGustsMps: safeRound(curr.wind_gusts_10m, 1),
        weatherCode: curr.weather_code ?? null,
        weatherConditionText: getWeatherConditionText(curr.weather_code),
        shortwaveRadiationWm2: safeRound(curr.shortwave_radiation, 0),
        directNormalIrradianceWm2: safeRound(curr.direct_normal_irradiance, 0),
        diffuseHorizontalIrradianceWm2: safeRound(curr.diffuse_radiation, 0),
        globalHorizontalIrradianceWm2: safeRound(curr.shortwave_radiation, 0),
        isDay: curr.is_day === 1,
        cached: false
      };

      await setCachedEntry(cacheKey, liveData, LIVE_WEATHER_TTL_MS);
      return liveData;
    } catch (err: any) {
      if (err?.name === 'AbortError' && signal?.aborted) throw err;

      // Try expired cache before reporting Unavailable
      const expired = await getCachedEntry<WeatherData>(cacheKey, true);
      if (expired) {
        return {
          ...expired.value,
          status: 'Cached',
          provenanceStatus: 'LIVE DATA',
          cached: true,
          errorMessage: 'Using cached telemetry after upstream timeout.'
        };
      }

      return {
        timestamp: new Date().toISOString(),
        source: 'Open-Meteo Forecast API',
        status: 'Unavailable',
        provenanceStatus: 'UNAVAILABLE',
        temperatureC: null,
        feelsLikeC: null,
        cloudCoverPercent: null,
        relativeHumidityPercent: null,
        precipitationMm: null,
        windSpeedMps: null,
        windSpeed80mMps: null,
        windDirectionDeg: null,
        windGustsMps: null,
        weatherCode: null,
        weatherConditionText: 'Telemetry Unavailable',
        shortwaveRadiationWm2: null,
        directNormalIrradianceWm2: null,
        diffuseHorizontalIrradianceWm2: null,
        globalHorizontalIrradianceWm2: null,
        isDay: true,
        cached: false,
        errorMessage: err?.message || 'Unable to reach Open-Meteo Forecast API'
      };
    }
  });
}

interface OpenMeteoArchiveResponse {
  daily?: {
    time?: string[];
    temperature_2m_mean?: (number | null)[];
    shortwave_radiation_sum?: (number | null)[]; // MJ/m²/day
    sunshine_duration?: (number | null)[]; // seconds/day
    wind_speed_10m_mean?: (number | null)[];
    wind_direction_10m_dominant?: (number | null)[];
    precipitation_sum?: (number | null)[];
  };
  hourly?: {
    time?: string[];
    wind_speed_100m?: (number | null)[];
    cloud_cover?: (number | null)[];
    direct_normal_irradiance?: (number | null)[];
    diffuse_radiation?: (number | null)[];
  };
}

function getLastFullYearRange(): { startDate: string; endDate: string } {
  const end = new Date();
  end.setDate(end.getDate() - 7); // Archive lags ~5 days behind real time
  const start = new Date(end);
  start.setFullYear(end.getFullYear() - 1);
  start.setDate(start.getDate() + 1);

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10)
  };
}

/**
 * Fetches 12 months of historical ERA5 climate reanalysis from Open-Meteo Archive API
 * to compute true long-term monthly solar GHI, DNI, DHI, sunshine hours, wind speed (10m & 100m),
 * temperature, and seasonal variability — separate from live short-term forecasts.
 */
export async function fetchHistoricalClimate(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<HistoricalClimateSummary> {
  const cacheKey = `climate_hist_${latitude.toFixed(2)}_${longitude.toFixed(2)}`;
  const cachedFresh = await getCachedEntry<HistoricalClimateSummary>(cacheKey, false);
  if (cachedFresh) {
    return {
      ...cachedFresh.value,
      provenance: {
        ...cachedFresh.value.provenance,
        cached: true
      }
    };
  }

  return deduplicateInFlight(cacheKey, async () => {
    const { startDate, endDate } = getLastFullYearRange();
    const baseArchive = 'https://archive-api.open-meteo.com/v1/archive';
    const dailyFields =
      'temperature_2m_mean,shortwave_radiation_sum,sunshine_duration,wind_speed_10m_mean,wind_direction_10m_dominant,precipitation_sum';
    const hourlyFields = 'wind_speed_100m,cloud_cover,direct_normal_irradiance,diffuse_radiation';

    const fullUrl =
      `${baseArchive}?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}` +
      `&start_date=${startDate}&end_date=${endDate}&daily=${dailyFields}&hourly=${hourlyFields}&wind_speed_unit=ms&timezone=UTC`;

    const dailyOnlyUrl =
      `${baseArchive}?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}` +
      `&start_date=${startDate}&end_date=${endDate}&daily=${dailyFields}&wind_speed_unit=ms&timezone=UTC`;

    let data: OpenMeteoArchiveResponse | null = null;

    try {
      data = await fetchJsonWithRetry<OpenMeteoArchiveResponse>(fullUrl, {
        timeoutMs: 11000,
        retries: 1,
        signal
      });
    } catch (err: any) {
      if (err?.name === 'AbortError' && signal?.aborted) throw err;
      // Retry lightweight daily-only archive request
      try {
        data = await fetchJsonWithRetry<OpenMeteoArchiveResponse>(dailyOnlyUrl, {
          timeoutMs: 9000,
          retries: 1,
          signal
        });
      } catch (err2: any) {
        if (err2?.name === 'AbortError' && signal?.aborted) throw err2;
      }
    }

    if (!data?.daily?.time || data.daily.time.length === 0) {
      const expired = await getCachedEntry<HistoricalClimateSummary>(cacheKey, true);
      if (expired) {
        return {
          ...expired.value,
          provenance: {
            ...expired.value.provenance,
            cached: true,
            note: 'Returned cached historical climate after archive timeout.'
          }
        };
      }
      return buildUnavailableHistorical(startDate, endDate);
    }

    // Aggregate daily records into 12 calendar months
    interface MonthBuckets {
      ghi: number[];
      sunHrs: number[];
      wind10: number[];
      temp: number[];
      precipSum: number;
      precipDays: number;
      windDirSin: number;
      windDirCos: number;
      wind100: number[];
      cloud: number[];
      dniKwhDay: number[];
      dhiKwhDay: number[];
    }

    const buckets: MonthBuckets[] = Array.from({ length: 12 }, () => ({
      ghi: [],
      sunHrs: [],
      wind10: [],
      temp: [],
      precipSum: 0,
      precipDays: 0,
      windDirSin: 0,
      windDirCos: 0,
      wind100: [],
      cloud: [],
      dniKwhDay: [],
      dhiKwhDay: []
    }));

    const daily = data.daily;
    for (let i = 0; i < daily.time!.length; i++) {
      const mIdx = parseInt(daily.time![i].slice(5, 7), 10) - 1;
      if (mIdx < 0 || mIdx > 11) continue;
      const b = buckets[mIdx];

      const radMj = daily.shortwave_radiation_sum?.[i];
      if (typeof radMj === 'number' && Number.isFinite(radMj)) {
        b.ghi.push(mjM2ToKwhM2(radMj));
      }
      const sunSec = daily.sunshine_duration?.[i];
      if (typeof sunSec === 'number' && Number.isFinite(sunSec)) {
        b.sunHrs.push(sunSec / 3600);
      }
      const w10 = daily.wind_speed_10m_mean?.[i];
      if (typeof w10 === 'number' && Number.isFinite(w10)) {
        b.wind10.push(w10);
      }
      const t = daily.temperature_2m_mean?.[i];
      if (typeof t === 'number' && Number.isFinite(t)) {
        b.temp.push(t);
      }
      const p = daily.precipitation_sum?.[i];
      if (typeof p === 'number' && Number.isFinite(p)) {
        b.precipSum += p;
        b.precipDays += 1;
      }
      const dir = daily.wind_direction_10m_dominant?.[i];
      if (typeof dir === 'number' && Number.isFinite(dir)) {
        const rad = (dir * Math.PI) / 180;
        b.windDirSin += Math.sin(rad);
        b.windDirCos += Math.cos(rad);
      }
    }

    // Aggregate hourly 100m wind, cloud cover, DNI, DHI by month if returned
    let hasNative100mWind = false;
    if (data.hourly?.time && data.hourly.time.length > 0) {
      const h = data.hourly;
      const dniDayTotals = Array.from({ length: 12 }, () => ({ sumWh: 0, hours: 0 }));
      const dhiDayTotals = Array.from({ length: 12 }, () => ({ sumWh: 0, hours: 0 }));

      for (let i = 0; i < h.time!.length; i++) {
        const mIdx = parseInt(h.time![i].slice(5, 7), 10) - 1;
        if (mIdx < 0 || mIdx > 11) continue;
        const b = buckets[mIdx];

        const w100 = h.wind_speed_100m?.[i];
        if (typeof w100 === 'number' && Number.isFinite(w100)) {
          b.wind100.push(w100);
          hasNative100mWind = true;
        }
        const cc = h.cloud_cover?.[i];
        if (typeof cc === 'number' && Number.isFinite(cc)) {
          b.cloud.push(cc);
        }
        const dni = h.direct_normal_irradiance?.[i];
        if (typeof dni === 'number' && Number.isFinite(dni)) {
          dniDayTotals[mIdx].sumWh += dni;
          dniDayTotals[mIdx].hours += 1;
        }
        const dhi = h.diffuse_radiation?.[i];
        if (typeof dhi === 'number' && Number.isFinite(dhi)) {
          dhiDayTotals[mIdx].sumWh += dhi;
          dhiDayTotals[mIdx].hours += 1;
        }
      }

      for (let m = 0; m < 12; m++) {
        if (dniDayTotals[m].hours >= 24) {
          const days = dniDayTotals[m].hours / 24;
          buckets[m].dniKwhDay.push(dniDayTotals[m].sumWh / 1000 / days);
        }
        if (dhiDayTotals[m].hours >= 24) {
          const days = dhiDayTotals[m].hours / 24;
          buckets[m].dhiKwhDay.push(dhiDayTotals[m].sumWh / 1000 / days);
        }
      }
    }

    const avg = (arr: number[]): number | null =>
      arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null;

    const months: MonthlyClimatePoint[] = buckets.map((b, idx) => {
      const w10Mean = avg(b.wind10);
      const w100Native = avg(b.wind100);
      const w100Val =
        w100Native !== null
          ? w100Native
          : w10Mean !== null
          ? extrapolateWindSpeedLogLaw(w10Mean, 10, 100, 0.05)
          : null;

      return {
        month: MONTH_NAMES[idx],
        monthIndex: idx,
        solarGhiKwhM2Day: safeRound(avg(b.ghi), 2),
        dniKwhM2Day: safeRound(avg(b.dniKwhDay), 2),
        dhiKwhM2Day: safeRound(avg(b.dhiKwhDay), 2),
        sunshineHoursPerDay: safeRound(avg(b.sunHrs), 1),
        windSpeed10mMps: safeRound(w10Mean, 2),
        windSpeed100mMps: safeRound(w100Val, 2),
        tempMeanC: safeRound(avg(b.temp), 1),
        cloudCoverPercent: safeRound(avg(b.cloud), 0),
        precipitationMm: b.precipDays > 0 ? safeRound(b.precipSum, 1) : null
      };
    });

    const ghiValues = months.map((m) => m.solarGhiKwhM2Day);
    const wind100Values = months.map((m) => m.windSpeed100mMps);
    const wind10Values = months.map((m) => m.windSpeed10mMps);
    const tempValues = months.map((m) => m.tempMeanC);
    const cloudValues = months.map((m) => m.cloudCoverPercent);
    const dniValues = months.map((m) => m.dniKwhM2Day);
    const dhiValues = months.map((m) => m.dhiKwhM2Day);
    const sunValues = months.map((m) => m.sunshineHoursPerDay);

    const meanNullable = (arr: (number | null)[]) => {
      const valid = arr.filter((v): v is number => v !== null && Number.isFinite(v));
      return valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
    };

    const annualAvgGhi = safeRound(meanNullable(ghiValues), 2);
    const annualSunHrsAvg = meanNullable(sunValues);

    // Dominant annual wind direction
    const totalSin = buckets.reduce((s, b) => s + b.windDirSin, 0);
    const totalCos = buckets.reduce((s, b) => s + b.windDirCos, 0);
    let dominantDir: number | null = null;
    if (totalSin !== 0 || totalCos !== 0) {
      dominantDir = Math.round(((Math.atan2(totalSin, totalCos) * 180) / Math.PI + 360) % 360);
    }

    const provenance: DataProvenanceTag = {
      status: 'HISTORICAL DATA',
      source: 'Open-Meteo ERA5 Historical Archive (12-Month Reanalysis)',
      retrievedAt: new Date().toISOString(),
      cached: false,
      note: hasNative100mWind
        ? `Includes modelled 100m wind speed (${startDate} to ${endDate}).`
        : `100m wind extrapolated from 10m archive via log-law (${startDate} to ${endDate}).`
    };

    const summary: HistoricalClimateSummary = {
      periodStart: startDate,
      periodEnd: endDate,
      months,
      annualAvgGhiKwhM2Day: annualAvgGhi,
      annualTotalGhiKwhM2Yr: annualAvgGhi !== null ? Math.round(annualAvgGhi * 365) : null,
      annualAvgDniKwhM2Day: safeRound(meanNullable(dniValues), 2),
      annualAvgDhiKwhM2Day: safeRound(meanNullable(dhiValues), 2),
      annualSunshineHours: annualSunHrsAvg !== null ? Math.round(annualSunHrsAvg * 365) : null,
      annualAvgWind10mMps: safeRound(meanNullable(wind10Values), 2),
      annualAvgWind100mMps: safeRound(meanNullable(wind100Values), 2),
      wind100mIsNative: hasNative100mWind,
      annualAvgTempC: safeRound(meanNullable(tempValues), 1),
      annualAvgCloudCoverPercent: safeRound(meanNullable(cloudValues), 0),
      solarSeasonalCvPercent: calculateCoefficientOfVariationPercent(ghiValues),
      windSeasonalCvPercent: calculateCoefficientOfVariationPercent(wind100Values),
      dominantWindDirectionDeg: dominantDir,
      provenance
    };

    await setCachedEntry(cacheKey, summary, HISTORICAL_TTL_MS);
    return summary;
  });
}

function buildUnavailableHistorical(startDate: string, endDate: string): HistoricalClimateSummary {
  return {
    periodStart: startDate,
    periodEnd: endDate,
    months: MONTH_NAMES.map((month, monthIndex) => ({
      month,
      monthIndex,
      solarGhiKwhM2Day: null,
      dniKwhM2Day: null,
      dhiKwhM2Day: null,
      sunshineHoursPerDay: null,
      windSpeed10mMps: null,
      windSpeed100mMps: null,
      tempMeanC: null,
      cloudCoverPercent: null,
      precipitationMm: null
    })),
    annualAvgGhiKwhM2Day: null,
    annualTotalGhiKwhM2Yr: null,
    annualAvgDniKwhM2Day: null,
    annualAvgDhiKwhM2Day: null,
    annualSunshineHours: null,
    annualAvgWind10mMps: null,
    annualAvgWind100mMps: null,
    wind100mIsNative: false,
    annualAvgTempC: null,
    annualAvgCloudCoverPercent: null,
    solarSeasonalCvPercent: null,
    windSeasonalCvPercent: null,
    dominantWindDirectionDeg: null,
    provenance: {
      status: 'UNAVAILABLE',
      source: 'Open-Meteo ERA5 Historical Archive',
      retrievedAt: null,
      note: 'Historical climate endpoint unreachable; metrics marked unavailable.'
    }
  };
}
