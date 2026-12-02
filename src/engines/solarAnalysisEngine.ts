// Solar Intelligence Engine: Uses actual retrieved GHI/DNI/DHI, sunshine hours, cloud impact & tilt/losses
import {
  GlobalEnvironmentalBundle,
  SolarSystemParams,
  SolarAnalysisResult,
  ResourceSuitabilityGrade
} from '../types';
import {
  calculateSolarTiltOrientationFactor
} from '../utils/unitConversions';
import {
  calculateAnnualSolarEnergyKwh
} from '../utils/energyCalculations';
import { clampNumber, safeRound } from '../utils/dataValidation';

const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function getDefaultSolarSystemParams(latitude: number): SolarSystemParams {
  const optimalTilt = Math.round(clampNumber(Math.abs(latitude) * 0.87, 8, 45));
  const optimalAzimuth = latitude >= 0 ? 180 : 0; // South in Northern Hemisphere, North in Southern
  return {
    panelCount: 1000,
    panelWattageW: 550,
    panelEfficiencyPercent: 21.3,
    performanceRatio: 0.79,
    tiltDeg: optimalTilt,
    azimuthDeg: optimalAzimuth,
    systemLossesPercent: 14
  };
}

function gradeFromScore(score: number): ResourceSuitabilityGrade {
  if (score >= 78) return 'Recommended';
  if (score >= 62) return 'Favorable';
  if (score >= 45) return 'Conditional';
  if (score >= 28) return 'Limited';
  return 'Not Recommended';
}

export function analyzeSolarResource(
  bundle: GlobalEnvironmentalBundle,
  params: SolarSystemParams
): SolarAnalysisResult {
  const { location, historical, weather, elevation } = bundle;
  const installedCapacityKwp = Number(
    ((params.panelCount * params.panelWattageW) / 1000).toFixed(2)
  );

  const ghiDaily = historical.annualAvgGhiKwhM2Day;
  const dniDaily = historical.annualAvgDniKwhM2Day;
  const dhiDaily = historical.annualAvgDhiKwhM2Day;
  const annualIrradiation = historical.annualTotalGhiKwhM2Yr;
  const tiltFactor = calculateSolarTiltOrientationFactor(
    location.latitude,
    params.tiltDeg,
    params.azimuthDeg
  );

  // Effective PR scales nominal PR if user adjusts system losses away from 14% STC baseline
  const lossAdjustment = clampNumber((100 - params.systemLossesPercent) / 86, 0.5, 1.15);
  const effectivePr = clampNumber(params.performanceRatio * lossAdjustment, 0.4, 0.92);

  // 1 kWh/m² at 1 kW/m² STC = 1 Peak Sun Hour
  const annualEquivalentPeakSunHours =
    annualIrradiation !== null ? Math.round(annualIrradiation * tiltFactor) : null;

  const estimatedAnnualEnergyKwh =
    annualEquivalentPeakSunHours !== null
      ? calculateAnnualSolarEnergyKwh(installedCapacityKwp, annualEquivalentPeakSunHours, effectivePr)
      : null;

  const monthlyEnergyKwh = historical.months.map((m, idx) => {
    if (m.solarGhiKwhM2Day === null) return null;
    const monthPsh = m.solarGhiKwhM2Day * DAYS_IN_MONTH[idx] * tiltFactor;
    return calculateAnnualSolarEnergyKwh(installedCapacityKwp, monthPsh, effectivePr);
  });

  // Cloud impact: historical annual average cloud cover or live fallback
  const cloudImpactPercent =
    historical.annualAvgCloudCoverPercent ??
    (weather.cloudCoverPercent !== null ? weather.cloudCoverPercent : null);

  // Compute Solar Resource Suitability Score (0–100) from actual retrieved climate data
  let solarScore = 0;
  const explanation: string[] = [];

  if (ghiDaily === null) {
    explanation.push('Historical solar irradiation (GHI) is currently unavailable from Open-Meteo Archive.');
    return {
      installedCapacityKwp,
      ghiKwhM2Day: null,
      dniKwhM2Day: null,
      dhiKwhM2Day: null,
      annualIrradiationKwhM2Yr: null,
      annualEquivalentPeakSunHours: null,
      annualSunshineHours: null,
      cloudImpactPercent,
      seasonalVariabilityCvPercent: null,
      tiltOrientationFactor: tiltFactor,
      estimatedAnnualEnergyKwh: null,
      monthlyEnergyKwh,
      solarScore: 0,
      suitabilityGrade: 'Not Recommended',
      explanation,
      provenance: historical.provenance
    };
  }

  // GHI baseline curve: 2.0 kWh/m²/d -> 15 pts, 4.0 -> 55 pts, 5.5 -> 82 pts, 6.5+ -> 96 pts
  let baseScore = ((ghiDaily - 1.8) / 4.7) * 82 + 12;

  // Penalize high seasonal variability (e.g., extreme high-latitude winter drops)
  const cv = historical.solarSeasonalCvPercent;
  if (cv !== null && cv > 35) {
    baseScore -= Math.min(18, (cv - 35) * 0.45);
  }

  // Penalize heavy persistent cloud cover (> 65%)
  if (cloudImpactPercent !== null && cloudImpactPercent > 65) {
    baseScore -= Math.min(10, (cloudImpactPercent - 65) * 0.3);
  }

  // Terrain slope penalty for solar mounting
  if (elevation.slopeDegrees !== null && elevation.slopeDegrees > 10) {
    baseScore -= Math.min(20, (elevation.slopeDegrees - 10) * 1.5);
  }

  solarScore = Math.round(clampNumber(baseScore, 5, 98));

  explanation.push(
    `Retrieved 12-month historical GHI averages ${ghiDaily.toFixed(2)} kWh/m²/day (${annualIrradiation?.toLocaleString()} kWh/m²/year).`
  );
  if (historical.annualSunshineHours !== null) {
    explanation.push(`Estimated annual sunshine duration: ~${historical.annualSunshineHours.toLocaleString()} hours/year.`);
  }
  if (cv !== null) {
    explanation.push(
      cv > 35
        ? `High seasonal solar variability (CV ${cv}%), with pronounced winter output reduction.`
        : `Consistent solar seasonality across the year (CV ${cv}%).`
    );
  }
  if (cloudImpactPercent !== null) {
    explanation.push(`Mean cloud cover (~${cloudImpactPercent}%) incorporated into net irradiation profile.`);
  }
  if (weather.shortwaveRadiationWm2 !== null && weather.shortwaveRadiationWm2 !== undefined) {
    explanation.push(
      `Instantaneous live shortwave irradiance at fetch time: ${weather.shortwaveRadiationWm2} W/m² (kept distinct from daily kWh/m²/day yields).`
    );
  }
  if (elevation.slopeDegrees !== null) {
    explanation.push(`Terrain slope estimated at ${elevation.slopeDegrees}° (${elevation.slopeCategory.replace(/-/g, ' ')}).`);
  }

  return {
    installedCapacityKwp,
    ghiKwhM2Day: safeRound(ghiDaily, 2),
    dniKwhM2Day: dniDaily,
    dhiKwhM2Day: dhiDaily,
    annualIrradiationKwhM2Yr: annualIrradiation,
    annualEquivalentPeakSunHours,
    annualSunshineHours: historical.annualSunshineHours,
    cloudImpactPercent,
    seasonalVariabilityCvPercent: cv,
    tiltOrientationFactor: tiltFactor,
    estimatedAnnualEnergyKwh,
    monthlyEnergyKwh,
    solarScore,
    suitabilityGrade: gradeFromScore(solarScore),
    explanation,
    provenance: {
      status: historical.provenance.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'MODELLED ESTIMATE',
      source: `Solar Engine over ${historical.provenance.source}`,
      retrievedAt: historical.provenance.retrievedAt,
      cached: historical.provenance.cached,
      note: `Tilt ${params.tiltDeg}°, Azimuth ${params.azimuthDeg}° (POA factor ${tiltFactor}), Effective PR ${(effectivePr * 100).toFixed(1)}%.`
    }
  };
}
