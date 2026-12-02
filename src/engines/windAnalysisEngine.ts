// Wind Intelligence Engine: Uses 10m/80m/100m wind data, log-law height scaling & Rayleigh power-curve integration
import {
  GlobalEnvironmentalBundle,
  WindTurbineParams,
  WindAnalysisResult,
  ResourceSuitabilityGrade
} from '../types';
import {
  extrapolateWindSpeedLogLaw
} from '../utils/unitConversions';
import {
  estimateWindCapacityFactorRayleigh
} from '../utils/energyCalculations';
import { clampNumber, safeRound } from '../utils/dataValidation';

const HOURS_IN_MONTH = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744];

export function getDefaultWindTurbineParams(): WindTurbineParams {
  return {
    turbineCount: 10,
    ratedCapacityKw: 3000, // 3.0 MW modern onshore turbine
    hubHeightM: 100,
    cutInSpeedMps: 3.0,
    ratedSpeedMps: 12.0,
    cutOutSpeedMps: 25.0,
    roughnessLengthM: 0.05
  };
}

function gradeFromScore(score: number): ResourceSuitabilityGrade {
  if (score >= 78) return 'Recommended';
  if (score >= 60) return 'Favorable';
  if (score >= 44) return 'Conditional';
  if (score >= 25) return 'Limited';
  return 'Not Recommended';
}

export function analyzeWindResource(
  bundle: GlobalEnvironmentalBundle,
  params: WindTurbineParams
): WindAnalysisResult {
  const { historical, weather, elevation, landCover } = bundle;
  const installedCapacityKw = Number((params.turbineCount * params.ratedCapacityKw).toFixed(2));

  // Roughness estimate from land cover when user hasn't overridden
  let z0 = params.roughnessLengthM;
  if (landCover.primaryClass === 'Tree cover' || landCover.primaryClass === 'Built-up') {
    z0 = Math.max(z0, 0.4);
  } else if (landCover.primaryClass === 'Permanent water' || landCover.primaryClass === 'Bare or sparse vegetation') {
    z0 = Math.min(z0, 0.01);
  }

  const w10Hist = historical.annualAvgWind10mMps;
  const w100Hist = historical.annualAvgWind100mMps;
  const w80Live = weather.windSpeed80mMps ?? null;

  const explanation: string[] = [];

  if (w10Hist === null && w100Hist === null) {
    explanation.push('Historical wind speed series is unavailable from Open-Meteo Archive.');
    return {
      installedCapacityKw,
      windSpeed10mMps: weather.windSpeedMps,
      windSpeed80mMps: w80Live,
      windSpeed100mMps: null,
      hubHeightWindSpeedMps: null,
      hubHeightSourceType: 'unavailable',
      windDirectionDeg: weather.windDirectionDeg,
      windConsistencyPercent: null,
      seasonalVariabilityCvPercent: null,
      terrainInfluenceNote: 'Unavailable',
      estimatedCapacityFactorPercent: null,
      estimatedAnnualEnergyKwh: null,
      monthlyEnergyKwh: Array(12).fill(null),
      windScore: 0,
      suitabilityGrade: 'Not Recommended',
      explanation,
      provenance: {
        status: 'UNAVAILABLE',
        source: 'Wind Analysis Engine',
        retrievedAt: null
      }
    };
  }

  // Determine hub-height wind speed and clearly flag whether native 100m ERA5 modelled or extrapolated
  let hubHeightSpeed: number;
  let sourceType: 'modelled' | 'extrapolated';

  if (w100Hist !== null && historical.wind100mIsNative && Math.abs(params.hubHeightM - 100) <= 5) {
    hubHeightSpeed = w100Hist;
    sourceType = 'modelled';
  } else if (w100Hist !== null && historical.wind100mIsNative) {
    hubHeightSpeed = extrapolateWindSpeedLogLaw(w100Hist, 100, params.hubHeightM, z0);
    sourceType = 'extrapolated';
  } else {
    const base10 = w10Hist ?? 0;
    hubHeightSpeed = extrapolateWindSpeedLogLaw(base10, 10, params.hubHeightM, z0);
    sourceType = 'extrapolated';
  }

  const cv = historical.windSeasonalCvPercent;
  const consistencyPercent = cv !== null ? Math.round(clampNumber(100 - cv * 1.1, 20, 96)) : null;

  // Shape factor k slightly higher for steadier regimes
  const shapeK = cv !== null && cv < 18 ? 2.2 : cv !== null && cv > 35 ? 1.75 : 2.0;

  // Monthly turbine generation via Rayleigh + turbine power curve integration
  const monthlyEnergyKwh = historical.months.map((m, idx) => {
    const baseM100 =
      m.windSpeed100mMps ??
      (m.windSpeed10mMps !== null ? extrapolateWindSpeedLogLaw(m.windSpeed10mMps, 10, 100, z0) : null);
    if (baseM100 === null) return null;

    const mHub =
      Math.abs(params.hubHeightM - 100) <= 1
        ? baseM100
        : extrapolateWindSpeedLogLaw(baseM100, 100, params.hubHeightM, z0);

    const cf = estimateWindCapacityFactorRayleigh(
      mHub,
      params.ratedCapacityKw,
      params.cutInSpeedMps,
      params.ratedSpeedMps,
      params.cutOutSpeedMps,
      shapeK
    );
    return Math.round(installedCapacityKw * HOURS_IN_MONTH[idx] * cf);
  });

  const validMonthly = monthlyEnergyKwh.filter((v): v is number => v !== null);
  const estimatedAnnualEnergyKwh =
    validMonthly.length === 12
      ? validMonthly.reduce((a, b) => a + b, 0)
      : Math.round(
          installedCapacityKw *
            8760 *
            estimateWindCapacityFactorRayleigh(
              hubHeightSpeed,
              params.ratedCapacityKw,
              params.cutInSpeedMps,
              params.ratedSpeedMps,
              params.cutOutSpeedMps,
              shapeK
            )
        );

  const netCfPercent =
    installedCapacityKw > 0
      ? Number(((estimatedAnnualEnergyKwh / (installedCapacityKw * 8760)) * 100).toFixed(1))
      : 0;

  // Terrain influence check
  let terrainNote = 'Neutral flat/open roughness.';
  let terrainPenalty = 0;
  if (elevation.slopeDegrees !== null) {
    if (elevation.slopeDegrees > 12) {
      terrainNote = `Steep terrain (${elevation.slopeDegrees}°) introduces wind shear turbulence & crane access limits.`;
      terrainPenalty = 14;
    } else if (elevation.slopeDegrees > 5) {
      terrainNote = `Moderate slope (${elevation.slopeDegrees}°); micro-siting turbulence modelling advised.`;
      terrainPenalty = 5;
    } else {
      terrainNote = `Low terrain slope (${elevation.slopeDegrees}°) favorable for turbine spacing & logistics.`;
    }
  }

  // Score calculation from capacity factor & hub-height speed
  // CF 12% -> ~25, CF 25% -> ~62, CF 35% -> ~82, CF 45%+ -> ~95
  let windScore = 10 + netCfPercent * 1.95 - terrainPenalty;
  if (hubHeightSpeed < params.cutInSpeedMps) {
    windScore = Math.min(windScore, 15);
  }
  windScore = Math.round(clampNumber(windScore, 5, 97));

  explanation.push(
    sourceType === 'modelled'
      ? `Annual mean hub-height (${params.hubHeightM}m) wind speed from ERA5 reanalysis: ${hubHeightSpeed.toFixed(1)} m/s.`
      : `Hub-height (${params.hubHeightM}m) wind speed extrapolated via log-law (z0=${z0}m): ${hubHeightSpeed.toFixed(1)} m/s (from 10m archive ${w10Hist?.toFixed(1) ?? 'N/A'} m/s).`
  );
  explanation.push(
    `Power-curve integration (cut-in ${params.cutInSpeedMps} m/s, rated ${params.ratedSpeedMps} m/s, cut-out ${params.cutOutSpeedMps} m/s) yields ${netCfPercent}% net capacity factor.`
  );
  if (cv !== null) {
    explanation.push(`Seasonal wind variability CV: ${cv}% (consistency index ${consistencyPercent}/100).`);
  }
  explanation.push(terrainNote);

  return {
    installedCapacityKw,
    windSpeed10mMps: safeRound(w10Hist ?? weather.windSpeedMps, 1),
    windSpeed80mMps: w80Live,
    windSpeed100mMps: safeRound(w100Hist, 1),
    hubHeightWindSpeedMps: safeRound(hubHeightSpeed, 1),
    hubHeightSourceType: sourceType,
    windDirectionDeg: historical.dominantWindDirectionDeg ?? weather.windDirectionDeg,
    windConsistencyPercent: consistencyPercent,
    seasonalVariabilityCvPercent: cv,
    terrainInfluenceNote: terrainNote,
    estimatedCapacityFactorPercent: netCfPercent,
    estimatedAnnualEnergyKwh,
    monthlyEnergyKwh,
    windScore,
    suitabilityGrade: gradeFromScore(windScore),
    explanation,
    provenance: {
      status: 'MODELLED ESTIMATE',
      source:
        sourceType === 'modelled'
          ? 'Power-Curve Model over Open-Meteo ERA5 100m Wind'
          : 'Log-Law Extrapolated + Power-Curve Model over Open-Meteo 10m Wind',
      retrievedAt: historical.provenance.retrievedAt,
      cached: historical.provenance.cached
    }
  };
}
