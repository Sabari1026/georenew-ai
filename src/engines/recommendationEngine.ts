// Rule-Based Intelligent Renewable Decision Engine (Explicitly Deterministic Multi-Criteria)
import {
  GlobalEnvironmentalBundle,
  SolarAnalysisResult,
  WindAnalysisResult,
  LandSuitabilityResult,
  ProfitabilityResult,
  DecisionEngineResult,
  GlobalRecommendation,
  ConfidenceLevel
} from '../types';
import { analyzeHybridSynergy } from './hybridAnalysisEngine';

export function runDecisionEngine(params: {
  bundle: GlobalEnvironmentalBundle;
  solar: SolarAnalysisResult;
  wind: WindAnalysisResult;
  land: LandSuitabilityResult;
  profitability?: ProfitabilityResult | null;
}): DecisionEngineResult {
  const { bundle, solar, wind, land, profitability } = params;
  const { historical, elevation, landCover, infrastructure, weather } = bundle;

  const hybrid = analyzeHybridSynergy(
    solar,
    wind,
    historical,
    land.solarLandScore,
    land.windLandScore
  );

  const solarWeighted = Math.round(solar.solarScore * 0.65 + land.solarLandScore * 0.35);
  const windWeighted = Math.round(wind.windScore * 0.65 + land.windLandScore * 0.35);

  const positiveIndicators: string[] = [...land.positiveFactors];
  const negativeIndicators: string[] = [...land.negativeFactors];
  const environmentalLimitations: string[] = [...land.exclusionReasons];
  const missingInformation: string[] = [];

  if (weather.status === 'Unavailable') missingInformation.push('Live meteorological telemetry unavailable.');
  if (historical.provenance.status === 'UNAVAILABLE') missingInformation.push('12-month historical irradiance & wind archive missing.');
  if (elevation.provenance.status === 'UNAVAILABLE') missingInformation.push('DEM elevation & terrain slope unavailable.');
  if (landCover.primaryClass === 'Unavailable') missingInformation.push('Point-level ESA WorldCover class unavailable.');
  if (infrastructure.provenance.status === 'UNAVAILABLE') missingInformation.push('OSM road/grid infrastructure query unavailable.');
  if (!landCover.isProtectedArea) {
    missingInformation.push('Statutory protected-area boundary & local cadastral title clearance require field verification.');
  }

  if (solar.ghiKwhM2Day !== null) {
    if (solar.ghiKwhM2Day >= 5.0) {
      positiveIndicators.unshift(`Strong solar resource: ${solar.ghiKwhM2Day.toFixed(2)} kWh/m²/day GHI.`);
    } else if (solar.ghiKwhM2Day < 3.4) {
      negativeIndicators.push(`Low solar irradiance: ${solar.ghiKwhM2Day.toFixed(2)} kWh/m²/day GHI.`);
    }
  }

  if (wind.hubHeightWindSpeedMps !== null) {
    if (wind.hubHeightWindSpeedMps >= 6.8) {
      positiveIndicators.unshift(
        `Strong hub-height wind resource: ${wind.hubHeightWindSpeedMps.toFixed(1)} m/s (${wind.estimatedCapacityFactorPercent}% CF).`
      );
    } else if (wind.hubHeightWindSpeedMps < 5.0) {
      negativeIndicators.push(
        `Modest hub-height wind speed (${wind.hubHeightWindSpeedMps.toFixed(1)} m/s) limits utility wind economics.`
      );
    }
  }

  if (profitability) {
    if (profitability.simplePaybackYears !== null && profitability.simplePaybackYears <= 9) {
      positiveIndicators.push(
        `Indicative simple payback of ${profitability.simplePaybackYears} years under current assumptions.`
      );
    } else if (profitability.netAnnualCashFlow <= 0) {
      negativeIndicators.push('Current tariff/CAPEX assumptions produce non-positive operating cash flow.');
    }
  }

  // Confidence level based on real data availability
  let availableCount = 0;
  if (historical.provenance.status !== 'UNAVAILABLE') availableCount += 2;
  if (elevation.provenance.status !== 'UNAVAILABLE') availableCount += 1;
  if (landCover.primaryClass !== 'Unavailable') availableCount += 1;
  if (infrastructure.provenance.status !== 'UNAVAILABLE') availableCount += 1;

  let confidence: ConfidenceLevel = 'Low';
  if (availableCount >= 5) confidence = 'High';
  else if (availableCount >= 3) confidence = 'Moderate';
  else if (availableCount >= 1) confidence = 'Preliminary';

  // Rule-based classification into SOLAR, WIND, HYBRID, UNSUITABLE
  let recommendation: GlobalRecommendation = 'UNSUITABLE';
  let whyRecommended = '';
  const alternatives: string[] = [];

  if (land.excluded || (solar.ghiKwhM2Day === null && wind.hubHeightWindSpeedMps === null)) {
    recommendation = 'UNSUITABLE';
    whyRecommended =
      land.exclusionReasons.length > 0
        ? `Marked UNSUITABLE for standard ground-mounted deployment due to verified environmental/terrain exclusion: ${land.exclusionReasons[0]}`
        : 'Marked UNSUITABLE / indeterminate because core environmental datasets could not be retrieved.';

    if (elevation.isLikelyWaterOrOcean || landCover.primaryClass === 'Permanent water') {
      alternatives.push('Evaluate offshore wind or floating solar only after dedicated marine/hydrographic survey.');
    } else {
      alternatives.push('Screen nearby flat, non-sensitive parcels or consider rooftop/distributed generation.');
    }
  } else if (solarWeighted >= 60 && windWeighted >= 58) {
    recommendation = 'HYBRID';
    whyRecommended = `Both solar (${solarWeighted}/100) and wind (${windWeighted}/100) meet commercial screening thresholds. ${hybrid.complementarityNote}`;
    alternatives.push('Phase 1 Solar-only deployment if grid evacuation capacity is initially constrained.');
    alternatives.push('Co-located battery storage (BESS) to smooth hybrid generation peaks.');
  } else if (windWeighted >= 58 && windWeighted > solarWeighted + 6) {
    recommendation = 'WIND';
    whyRecommended = `Wind resource dominates (${wind.hubHeightWindSpeedMps?.toFixed(1)} m/s hub speed, ${wind.estimatedCapacityFactorPercent}% CF, composite ${windWeighted}/100) over solar (${solarWeighted}/100).`;
    if (solarWeighted >= 48) {
      alternatives.push('Solar PV can be added as an auxiliary daytime hybrid complement on turbine access clearings.');
    }
  } else if (solarWeighted >= 52 && solarWeighted >= windWeighted) {
    recommendation = 'SOLAR';
    whyRecommended = `Solar PV leads suitability (${solar.ghiKwhM2Day?.toFixed(2)} kWh/m²/day GHI, composite ${solarWeighted}/100) while wind (${wind.hubHeightWindSpeedMps?.toFixed(1)} m/s) is secondary.`;
    if (landCover.primaryClass === 'Built-up') {
      alternatives.push('Prioritize commercial/industrial rooftop solar PV rather than greenfield land.');
    } else if (windWeighted >= 50) {
      alternatives.push('Consider small-scale hybrid wind supplementation after 12-month met-mast verification.');
    }
  } else if (windWeighted >= 50) {
    recommendation = 'WIND';
    whyRecommended = `Moderate wind potential (${windWeighted}/100) outperforms low solar resource (${solarWeighted}/100); requires hub-height met-mast campaign.`;
    alternatives.push('Higher-hub-height (120m–140m) low-wind-speed turbines may improve capacity factor.');
  } else {
    recommendation = 'UNSUITABLE';
    whyRecommended = `Neither solar (${solarWeighted}/100) nor wind (${windWeighted}/100) meets utility-scale screening thresholds under local climate and land constraints.`;
    alternatives.push('Consider behind-the-meter rooftop solar, energy efficiency, or alternative regional sites.');
  }

  return {
    recommendation,
    engineTypeLabel: 'Rule-Based Multi-Criteria Feasibility Engine (Deterministic)',
    solarWeightedScore: solarWeighted,
    windWeightedScore: windWeighted,
    hybridScore: hybrid.hybridScore,
    confidence,
    whyRecommended,
    positiveIndicators,
    negativeIndicators,
    environmentalLimitations,
    missingInformation,
    alternatives
  };
}
