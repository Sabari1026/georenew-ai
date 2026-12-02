// Physical Energy Calculation Helpers (Solar PV & Wind Turbine Power Curves)

/**
 * Calculates annual solar energy (kWh):
 * Annual Energy (kWh) = Installed Capacity (kWp) * Annual Equivalent Peak Sun Hours * Performance Ratio
 */
export function calculateAnnualSolarEnergyKwh(
  installedCapacityKwp: number,
  annualEquivalentPeakSunHours: number,
  performanceRatio: number
): number {
  if (installedCapacityKwp <= 0 || annualEquivalentPeakSunHours <= 0 || performanceRatio <= 0) {
    return 0;
  }
  return Math.round(installedCapacityKwp * annualEquivalentPeakSunHours * performanceRatio);
}

/**
 * Evaluates a standard pitch-regulated wind turbine power curve (kW) at wind speed v (m/s).
 * Uses smooth cubic ramp from cut-in to rated speed, flat rated plateau to cut-out, and zero outside.
 */
export function evaluateTurbinePowerKw(
  windSpeedMps: number,
  ratedCapacityKw: number,
  cutInSpeedMps: number = 3.0,
  ratedSpeedMps: number = 12.0,
  cutOutSpeedMps: number = 25.0
): number {
  if (!Number.isFinite(windSpeedMps) || windSpeedMps < cutInSpeedMps || windSpeedMps >= cutOutSpeedMps) {
    return 0;
  }
  if (windSpeedMps >= ratedSpeedMps) {
    return ratedCapacityKw;
  }
  // Smooth S-curve cubic normalized between cutIn and rated speed
  const v3 = Math.pow(windSpeedMps, 3);
  const vIn3 = Math.pow(cutInSpeedMps, 3);
  const vRated3 = Math.pow(ratedSpeedMps, 3);
  const fraction = (v3 - vIn3) / Math.max(0.1, vRated3 - vIn3);
  return Math.max(0, Math.min(ratedCapacityKw, ratedCapacityKw * fraction));
}

/**
 * Estimates net turbine capacity factor (0..1) over a Weibull wind distribution
 * derived from mean wind speed (Rayleigh k = 2.0 default or higher consistency k).
 * Integrates the turbine power curve across 0.5 m/s speed bins and applies 8% wake/availability loss.
 */
export function estimateWindCapacityFactorRayleigh(
  meanWindSpeedMps: number,
  ratedCapacityKw: number,
  cutInSpeedMps: number = 3.0,
  ratedSpeedMps: number = 12.0,
  cutOutSpeedMps: number = 25.0,
  shapeK: number = 2.0
): number {
  if (!Number.isFinite(meanWindSpeedMps) || meanWindSpeedMps <= 0 || ratedCapacityKw <= 0) {
    return 0;
  }

  // Approximate Gamma(1 + 1/k): for k=2, sqrt(pi)/2 ≈ 0.8862; for k=2.2 ≈ 0.8856
  const gammaApprox = shapeK >= 2.2 ? 0.8856 : shapeK <= 1.7 ? 0.892 : 0.8862;
  const scaleC = meanWindSpeedMps / gammaApprox;

  let expectedPowerKw = 0;
  const dv = 0.5;
  for (let v = 0.25; v <= 35; v += dv) {
    const pKw = evaluateTurbinePowerKw(v, ratedCapacityKw, cutInSpeedMps, ratedSpeedMps, cutOutSpeedMps);
    if (pKw > 0) {
      // Weibull PDF f(v) = (k/c) * (v/c)^(k-1) * exp(-(v/c)^k)
      const vc = v / scaleC;
      const pdf = (shapeK / scaleC) * Math.pow(vc, shapeK - 1) * Math.exp(-Math.pow(vc, shapeK));
      expectedPowerKw += pKw * pdf * dv;
    }
  }

  // Apply realistic 8% wake, electrical, and availability derate
  const grossCf = expectedPowerKw / ratedCapacityKw;
  const netCf = grossCf * 0.92;
  return Number(Math.max(0, Math.min(0.62, netCf)).toFixed(4));
}

/**
 * Computes Coefficient of Variation (%) across monthly series for seasonal variability metrics.
 */
export function calculateCoefficientOfVariationPercent(values: (number | null | undefined)[]): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length < 2) return null;
  const mean = valid.reduce((a, b) => a + b, 0) / valid.length;
  if (mean <= 0) return null;
  const variance = valid.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / valid.length;
  return Number(((Math.sqrt(variance) / mean) * 100).toFixed(1));
}
