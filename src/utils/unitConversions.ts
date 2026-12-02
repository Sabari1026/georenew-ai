// Unit Conversions, Currency Formatting & Atmospheric Height Scaling Utilities
import { CurrencyCode } from '../types';

export interface CurrencyMetadata {
  code: CurrencyCode;
  symbol: string;
  name: string;
  /** Illustrative USD per 1 unit of currency (reference only — not live FX market feed) */
  usdPerUnitReference: number;
  defaultSolarCapexPerKw: number;
  defaultWindCapexPerKw: number;
  illustrativeTariffPerKwh: number;
}

/**
 * Reference benchmark cost & FX assumptions (2025/2026 indicative IRENA/market averages).
 * Always presented to the user as illustrative defaults that should be overridden with local quotes.
 */
export const CURRENCY_METADATA: Record<CurrencyCode, CurrencyMetadata> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    usdPerUnitReference: 1.0,
    defaultSolarCapexPerKw: 750,
    defaultWindCapexPerKw: 1250,
    illustrativeTariffPerKwh: 0.075
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    usdPerUnitReference: 1.08,
    defaultSolarCapexPerKw: 700,
    defaultWindCapexPerKw: 1200,
    illustrativeTariffPerKwh: 0.085
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    usdPerUnitReference: 0.0119,
    defaultSolarCapexPerKw: 38000,
    defaultWindCapexPerKw: 65000,
    illustrativeTariffPerKwh: 3.35
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    usdPerUnitReference: 1.27,
    defaultSolarCapexPerKw: 620,
    defaultWindCapexPerKw: 1050,
    illustrativeTariffPerKwh: 0.075
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    name: 'UAE Dirham',
    usdPerUnitReference: 0.2723,
    defaultSolarCapexPerKw: 2600,
    defaultWindCapexPerKw: 4500,
    illustrativeTariffPerKwh: 0.16
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    usdPerUnitReference: 0.0066,
    defaultSolarCapexPerKw: 125000,
    defaultWindCapexPerKw: 210000,
    illustrativeTariffPerKwh: 14.0
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    name: 'Australian Dollar',
    usdPerUnitReference: 0.65,
    defaultSolarCapexPerKw: 1150,
    defaultWindCapexPerKw: 1950,
    illustrativeTariffPerKwh: 0.095
  }
};

const COUNTRY_TO_CURRENCY: Record<string, CurrencyCode> = {
  IN: 'INR',
  US: 'USD',
  PR: 'USD',
  AE: 'AED',
  GB: 'GBP',
  UK: 'GBP',
  JP: 'JPY',
  AU: 'AUD',
  DE: 'EUR',
  FR: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  PT: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  IE: 'EUR',
  FI: 'EUR',
  GR: 'EUR'
};

export function suggestCurrencyForCountry(countryCode?: string, countryName?: string): CurrencyCode {
  if (countryCode) {
    const code = countryCode.toUpperCase();
    if (COUNTRY_TO_CURRENCY[code]) return COUNTRY_TO_CURRENCY[code];
  }
  if (countryName) {
    const lower = countryName.toLowerCase();
    if (lower.includes('india')) return 'INR';
    if (lower.includes('united arab emirates') || lower.includes('dubai')) return 'AED';
    if (lower.includes('united kingdom') || lower.includes('britain')) return 'GBP';
    if (lower.includes('japan')) return 'JPY';
    if (lower.includes('australia')) return 'AUD';
    if (lower.includes('germany') || lower.includes('france') || lower.includes('spain') || lower.includes('italy')) {
      return 'EUR';
    }
  }
  return 'USD';
}

export function convertCurrencyAmount(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  if (from === to) return amount;
  const fromUsd = CURRENCY_METADATA[from].usdPerUnitReference;
  const toUsd = CURRENCY_METADATA[to].usdPerUnitReference;
  return (amount * fromUsd) / toUsd;
}

export function formatCurrency(amount: number, currency: CurrencyCode, compact: boolean = true): string {
  const meta = CURRENCY_METADATA[currency];
  if (!Number.isFinite(amount)) return `${currency} N/A`;

  if (currency === 'INR' && compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1e7) {
      return `${sign}₹${(abs / 1e7).toFixed(2)} Cr (INR)`;
    }
    if (abs >= 1e5) {
      return `${sign}₹${(abs / 1e5).toFixed(1)} L (INR)`;
    }
  }

  if (compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1e9) {
      return `${sign}${meta.symbol}${(abs / 1e9).toFixed(2)}B ${currency}`;
    }
    if (abs >= 1e6) {
      return `${sign}${meta.symbol}${(abs / 1e6).toFixed(2)}M ${currency}`;
    }
    if (abs >= 1e3) {
      return `${sign}${meta.symbol}${(abs / 1e3).toFixed(1)}K ${currency}`;
    }
  }

  const decimals = currency === 'JPY' ? 0 : Math.abs(amount) < 10 ? 3 : 2;
  return `${meta.symbol}${amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })} ${currency}`;
}

/**
 * Converts Open-Meteo daily MJ/m² radiation sum into kWh/m²/day.
 * 1 kWh = 3.6 MJ
 */
export function mjM2ToKwhM2(mjPerM2: number): number {
  return mjPerM2 / 3.6;
}

/**
 * Integrates an array of hourly irradiance values (W/m²) into daily energy (kWh/m²/day).
 * Never blindly multiplies an instantaneous value by 24.
 */
export function hourlyWm2ArrayToDailyKwhM2(hourlyWm2: (number | null | undefined)[]): number | null {
  const valid = hourlyWm2.filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
  if (valid.length === 0) return null;
  const totalWh = valid.reduce((sum, w) => sum + w, 0);
  const days = valid.length / 24;
  return totalWh / 1000 / Math.max(1 / 24, days);
}

/**
 * Logarithmic wind profile extrapolation from reference height zRef (e.g., 10m or 80m)
 * to target hub height zTarget (e.g., 100m), using surface roughness length z0.
 */
export function extrapolateWindSpeedLogLaw(
  speedAtRefMps: number,
  refHeightM: number,
  targetHeightM: number,
  roughnessLengthM: number = 0.05
): number {
  if (speedAtRefMps <= 0) return 0;
  if (refHeightM <= roughnessLengthM || targetHeightM <= roughnessLengthM) {
    return speedAtRefMps;
  }
  const ratio = Math.log(targetHeightM / roughnessLengthM) / Math.log(refHeightM / roughnessLengthM);
  return Math.max(0, speedAtRefMps * ratio);
}

/**
 * Power-law wind shear fallback: v2 = v1 * (h2 / h1)^alpha
 */
export function extrapolateWindSpeedPowerLaw(
  speedAtRefMps: number,
  refHeightM: number,
  targetHeightM: number,
  shearExponent: number = 0.14
): number {
  if (speedAtRefMps <= 0 || refHeightM <= 0 || targetHeightM <= 0) return 0;
  return speedAtRefMps * Math.pow(targetHeightM / refHeightM, shearExponent);
}

/**
 * Estimates an empirical plane-of-array tilt & azimuth adjustment factor relative to horizontal GHI.
 * Uses optimal latitude-matching tilt heuristic (tilt ≈ min(45, |lat| * 0.87)).
 */
export function calculateSolarTiltOrientationFactor(
  latitude: number,
  tiltDeg: number,
  azimuthDeg: number
): number {
  const absLat = Math.abs(latitude);
  const optimalTilt = Math.min(45, Math.max(5, absLat * 0.87));
  // Expected hemisphere facing azimuth: Northern hemisphere -> South (180°), Southern -> North (0°/360°)
  const optimalAzimuth = latitude >= 0 ? 180 : 0;

  let azDiff = Math.abs(azimuthDeg - optimalAzimuth);
  if (azDiff > 180) azDiff = 360 - azDiff;

  // Optimal fixed tilt typically gains 4% to 12% over horizontal at mid/high latitudes
  const maxGain = Math.min(0.12, (absLat / 45) * 0.11);
  const tiltDeviation = Math.abs(tiltDeg - optimalTilt);
  const tiltPenalty = Math.min(0.22, Math.pow(tiltDeviation / 45, 1.4) * 0.14);
  const azPenalty = Math.min(0.25, (azDiff / 180) * 0.22 * (tiltDeg / 35));

  const factor = 1 + maxGain - tiltPenalty - azPenalty;
  return Number(Math.max(0.7, Math.min(1.14, factor)).toFixed(3));
}

export function degToCompassLabel(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return 'N/A';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}
