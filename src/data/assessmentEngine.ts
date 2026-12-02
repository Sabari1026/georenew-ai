// Assessment Engine: Deterministic client-side renewable energy & financial calculation engine
import {
  SiteAssessment,
  UserPlanningConfig,
  CalculationResult,
  WeatherData,
  RecommendationCategory
} from '../types';
import { siteAssessmentsData } from './siteAssessmentsData';

/**
 * Checks if coordinates are within India's geographic bounding box
 */
export function isWithinIndiaBounds(lat: number, lng: number): boolean {
  // India mainland + island bounding limits (generous polygon check)
  return lat >= 6.5 && lat <= 37.5 && lng >= 68.0 && lng <= 97.5;
}

/**
 * Finds the nearest preloaded site assessment to arbitrary coordinates
 */
export function findNearestSite(lat: number, lng: number): { site: SiteAssessment; distanceKm: number } {
  let minDistance = Infinity;
  let nearestSite = siteAssessmentsData[0];

  for (const s of siteAssessmentsData) {
    const d = calculateHaversineDistanceKm(lat, lng, s.latitude, s.longitude);
    if (d < minDistance) {
      minDistance = d;
      nearestSite = s;
    }
  }

  return { site: nearestSite, distanceKm: Number(minDistance.toFixed(1)) };
}

/**
 * Haversine formula to compute great-circle distance between two points in km
 */
export function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Generates an explicitly labeled indicative assessment for any arbitrary coordinate in India
 */
export function generateIndicativeAssessmentForCoordinate(
  lat: number,
  lng: number,
  customName?: string
): SiteAssessment {
  const { site: nearest, distanceKm } = findNearestSite(lat, lng);

  // Derive slight spatial variations from nearest known benchmark
  const latDeltaFactor = (lat - nearest.latitude) * 0.05;
  const lngDeltaFactor = (lng - nearest.longitude) * 0.04;

  const derivedGhi = Math.max(3.5, Math.min(6.5, Number((nearest.solarGhiKwhM2Day + latDeltaFactor).toFixed(2))));
  const derivedWind100m = Math.max(3.2, Math.min(9.5, Number((nearest.windSpeed100mMps + lngDeltaFactor).toFixed(1))));
  const derivedWind10m = Number((derivedWind100m * 0.72).toFixed(1));

  // Determine scores
  let solarScore = Math.round(((derivedGhi - 3.0) / 3.2) * 55 + 40);
  let windScore = Math.round(((derivedWind100m - 3.5) / 5.5) * 60 + 35);
  let landScore = 70; // baseline indicative

  if (solarScore > 95) solarScore = 95;
  if (solarScore < 20) solarScore = 20;
  if (windScore > 95) windScore = 95;
  if (windScore < 15) windScore = 15;

  let overallRec: RecommendationCategory = 'Limited suitability';
  let primaryTech: 'Solar' | 'Wind' | 'Both' | 'Neither' | 'Requires Study' = 'Requires Study';

  if (solarScore >= 70 && windScore >= 70) {
    overallRec = 'Both technologies recommended for further assessment';
    primaryTech = 'Both';
  } else if (solarScore >= 65 && windScore < 60) {
    overallRec = 'Solar recommended';
    primaryTech = 'Solar';
  } else if (windScore >= 68 && solarScore < 62) {
    overallRec = 'Wind recommended';
    primaryTech = 'Wind';
  } else if (solarScore >= 55) {
    overallRec = 'Solar recommended';
    primaryTech = 'Solar';
  } else if (windScore >= 55) {
    overallRec = 'Wind recommended';
    primaryTech = 'Wind';
  } else {
    overallRec = 'Limited suitability';
    primaryTech = 'Neither';
  }

  const id = `IN-CUSTOM-${Math.round(lat * 1000)}-${Math.round(lng * 1000)}`;
  const displayName = customName || `Indicative Point (${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E)`;

  const solarKw = primaryTech === 'Solar' || primaryTech === 'Both' ? 10000 : 0;
  const windKw = primaryTech === 'Wind' || primaryTech === 'Both' ? 10000 : 0;
  const solarYield = Math.round(derivedGhi * 365 * 0.78);
  const annualSolar = solarKw * solarYield;
  const annualWind = Math.round(windKw * 8760 * 0.28);
  const totalGen = annualSolar + annualWind;
  const capex = solarKw * 38000 + windKw * 65000;
  const om = Math.round(capex * 0.015);
  const revenue = Math.round(totalGen * 3.35);
  const cashFlow = revenue - om;
  const payback = capex > 0 && cashFlow > 0 ? Number((capex / cashFlow).toFixed(1)) : null;

  return {
    id,
    name: displayName,
    state: nearest.state,
    district: `${nearest.district} Region (~${distanceKm} km from ${nearest.name})`,
    latitude: Number(lat.toFixed(4)),
    longitude: Number(lng.toFixed(4)),
    elevationM: nearest.elevationM,
    siteType: nearest.siteType,
    landAreaHectares: 120, // default planning area
    landCover: nearest.landCover,
    slopeCategory: nearest.slopeCategory,

    solarGhiKwhM2Day: derivedGhi,
    solarIrradianceWm2: Math.round(derivedGhi * 165),
    solarSuitabilityScore: solarScore,
    solarRecommendation: solarScore >= 75 ? 'Recommended' : solarScore >= 60 ? 'Favorable' : 'Conditional',

    windSpeed100mMps: derivedWind100m,
    windSpeed10mMps: derivedWind10m,
    windMeasurementHeightM: 100,
    windVariability: nearest.windVariability,
    windSuitabilityScore: windScore,
    windRecommendation: windScore >= 75 ? 'Recommended' : windScore >= 60 ? 'Favorable' : 'Conditional',

    landSuitabilityScore: landScore,
    gridDistanceKm: Number((nearest.gridDistanceKm + distanceKm * 0.2).toFixed(1)),
    protectedAreaBufferKm: 15,
    landConfidence: 'Preliminary',

    overallRecommendation: overallRec,
    primaryTechnology: primaryTech,

    recommendedSolarCapacityKw: solarKw,
    recommendedWindCapacityKw: windKw,
    annualSolarGenerationKwh: annualSolar,
    annualWindGenerationKwh: annualWind,
    totalAnnualGenerationKwh: totalGen,

    estimatedInstallationCostInr: capex,
    estimatedAnnualOmCostInr: om,
    assumedTariffInrPerKwh: 3.35,
    estimatedAnnualGrossRevenueInr: revenue,
    estimatedAnnualOperatingCashFlowInr: cashFlow,
    indicativePaybackYears: payback,
    indicativeRoiPercent: capex > 0 ? Number(((cashFlow / capex) * 100).toFixed(1)) : 0,

    suitabilityReasons: [
      `Indicative assessment derived from regional benchmark (${nearest.name}, ${distanceKm} km away).`,
      `Estimated daily solar GHI: ${derivedGhi} kWh/m²/day.`,
      `Estimated 100m hub-height wind speed: ${derivedWind100m} m/s.`
    ],
    limitations: [
      'Field verification and high-resolution cadastral surveying strictly required.',
      'Ground-truth meteorological data campaign required before final investment decision.'
    ],

    dataConfidence: 'Preliminary',
    sourceType: 'Spatial Interpolation from GeoRenew Atlas',
    lastUpdated: new Date().toISOString().split('T')[0],
    isDemoData: true
  };
}

/**
 * Calculates complete capacity, production comparison, land requirements,
 * and financial metrics based on user planner configuration and current weather.
 */
export function calculateRenewablePlan(
  site: SiteAssessment,
  config: UserPlanningConfig,
  currentWeather?: WeatherData | null
): CalculationResult {
  const {
    technology,
    solarPanelCount,
    solarPanelWattageW,
    solarSpecificYieldKwhPerKwp,
    solarLandRequirementHaPerMw,
    windTurbineCount,
    windTurbineRatedKw,
    windCapacityFactorPercent,
    windLandRequirementHaPerTurbine,
    userAvailableLandHa,
    electricityTariffInrPerKwh,
    projectLifetimeYears,
    customCapexBudgetInr
  } = config;

  const notes: string[] = [];
  const warnings: string[] = [];

  // 1. Capacity Calculations
  let installedSolarCapacityKw = 0;
  let installedWindCapacityKw = 0;

  if (technology === 'solar-only' || technology === 'solar-wind-combined') {
    installedSolarCapacityKw = Number(((solarPanelCount * solarPanelWattageW) / 1000).toFixed(2));
  }

  if (technology === 'wind-only' || technology === 'solar-wind-combined') {
    installedWindCapacityKw = Number((windTurbineCount * windTurbineRatedKw).toFixed(2));
  }

  const totalInstalledCapacityKw = installedSolarCapacityKw + installedWindCapacityKw;

  // 2. Baseline Energy Yields (Annual kWh)
  // Solar: Capacity (kWp) * Specific Yield (kWh/kWp/year)
  const baselineAnnualSolarKwh = Math.round(installedSolarCapacityKw * solarSpecificYieldKwhPerKwp);

  // Wind: Capacity (kW) * 8760 hours * Capacity Factor
  const baselineAnnualWindKwh = Math.round(
    installedWindCapacityKw * 8760 * (windCapacityFactorPercent / 100)
  );

  const baselineTotalAnnualKwh = baselineAnnualSolarKwh + baselineAnnualWindKwh;

  // 3. Current-Condition Weather Adjusted Estimates
  let currentAdjustedSolarKwh = baselineAnnualSolarKwh;
  let currentAdjustedWindKwh = baselineAnnualWindKwh;

  if (
    currentWeather &&
    (currentWeather.status === 'Live' || currentWeather.status === 'Cached') &&
    currentWeather.cloudCoverPercent !== null &&
    currentWeather.windSpeedMps !== null
  ) {
    // Solar Adjustment: Cloud cover attenuation & solar radiation
    const cloudCover = currentWeather.cloudCoverPercent;
    const cloudFactor = 1.0 - (cloudCover / 100) * 0.65;
    currentAdjustedSolarKwh = Math.round(baselineAnnualSolarKwh * Math.max(0.2, cloudFactor));

    if (cloudCover > 60) {
      notes.push(
        `High cloud cover (${cloudCover}%) reduces short-term solar generation by ~${Math.round((1 - cloudFactor) * 100)}% compared to baseline clear sky conditions.`
      );
    } else {
      notes.push(
        `Clear/mild sky conditions (${cloudCover}% cloud cover) sustain optimal solar PV irradiance.`
      );
    }

    // Wind Adjustment: current surface/scaled wind speed vs site baseline
    const referenceSpeed = site.windSpeed10mMps || 4.5;
    const currentSpeed = currentWeather.windSpeedMps;
    // Cubic power curve approximation scaled to capacity factor
    const speedRatio = currentSpeed / Math.max(2.0, referenceSpeed);
    const windFactor = Math.max(0.15, Math.min(1.75, Math.pow(speedRatio, 2.2)));
    currentAdjustedWindKwh = Math.round(baselineAnnualWindKwh * windFactor);

    if (currentSpeed < 3.0) {
      notes.push(
        `Current wind speed (${currentSpeed.toFixed(1)} m/s) is near turbine cut-in threshold; instant generation is low.`
      );
    } else if (currentSpeed > 8.0) {
      notes.push(
        `Robust current wind speed (${currentSpeed.toFixed(1)} m/s) drives elevated generation above baseline.`
      );
    }
  } else {
    // Demonstration or unadjusted fallback
    currentAdjustedSolarKwh = Math.round(baselineAnnualSolarKwh * 0.94);
    currentAdjustedWindKwh = Math.round(baselineAnnualWindKwh * 0.97);
    notes.push('Comparison displays indicative climatological adjustment (demo reference conditions).');
  }

  const currentAdjustedTotalKwh = currentAdjustedSolarKwh + currentAdjustedWindKwh;

  const solarDeltaKwh = currentAdjustedSolarKwh - baselineAnnualSolarKwh;
  const solarDeltaPercent = baselineAnnualSolarKwh > 0 ? Number(((solarDeltaKwh / baselineAnnualSolarKwh) * 100).toFixed(1)) : 0;

  const windDeltaKwh = currentAdjustedWindKwh - baselineAnnualWindKwh;
  const windDeltaPercent = baselineAnnualWindKwh > 0 ? Number(((windDeltaKwh / baselineAnnualWindKwh) * 100).toFixed(1)) : 0;

  const totalDeltaKwh = currentAdjustedTotalKwh - baselineTotalAnnualKwh;
  const totalDeltaPercent = baselineTotalAnnualKwh > 0 ? Number(((totalDeltaKwh / baselineTotalAnnualKwh) * 100).toFixed(1)) : 0;

  // 4. Land Requirements (Hectares)
  let solarLandHa = 0;
  if (installedSolarCapacityKw > 0) {
    solarLandHa = (installedSolarCapacityKw / 1000) * solarLandRequirementHaPerMw;
  }

  let windLandHa = 0;
  if (windTurbineCount > 0) {
    windLandHa = windTurbineCount * windLandRequirementHaPerTurbine;
  }

  const requiredLandHa = Number((solarLandHa + windLandHa).toFixed(2));
  const availableLandHa = userAvailableLandHa > 0 ? userAvailableLandHa : site.landAreaHectares;
  const landSurplusOrShortageHa = Number((availableLandHa - requiredLandHa).toFixed(2));
  const fitsLand = landSurplusOrShortageHa >= 0;

  // Calculate maximum scenarios that fit available land
  const maxFeasibleSolarPanels = Math.floor(
    ((availableLandHa / solarLandRequirementHaPerMw) * 1000 * 1000) / solarPanelWattageW
  );
  const maxFeasibleWindTurbines = Math.floor(availableLandHa / windLandRequirementHaPerTurbine);

  if (!fitsLand) {
    warnings.push(
      `Land shortage! Proposed installation requires ${requiredLandHa} ha, but available land is only ${availableLandHa} ha (Shortage: ${Math.abs(landSurplusOrShortageHa)} ha).`
    );
    if (technology === 'wind-only' || technology === 'solar-wind-combined') {
      warnings.push(`Recommended maximum wind turbine limit for this plot: ${maxFeasibleWindTurbines} turbines.`);
    }
    if (technology === 'solar-only' || technology === 'solar-wind-combined') {
      warnings.push(`Recommended maximum solar panel limit for this plot: ${maxFeasibleSolarPanels.toLocaleString()} panels.`);
    }
  }

  // 5. Financial Calculations
  // Standard benchmark Capex in India:
  // Solar: ₹38,000 / kWp
  // Wind: ₹65,000 / kW
  const solarCapex = installedSolarCapacityKw * 38000;
  const windCapex = installedWindCapacityKw * 65000;
  const estimatedCapexInr = customCapexBudgetInr && customCapexBudgetInr > 0 ? customCapexBudgetInr : solarCapex + windCapex;

  if (customCapexBudgetInr && customCapexBudgetInr < solarCapex + windCapex) {
    warnings.push(
      `Budget warning: Standard estimated Capex (₹${((solarCapex + windCapex) / 1e7).toFixed(2)} Cr) exceeds custom budget (₹${(customCapexBudgetInr / 1e7).toFixed(2)} Cr).`
    );
  }

  // Annual O&M: ~1.5% of Capex
  const estimatedAnnualOmInr = Math.round(estimatedCapexInr * 0.015);

  // Annual Gross Revenue = baseline generation * tariff
  const estimatedAnnualGrossRevenueInr = Math.round(baselineTotalAnnualKwh * electricityTariffInrPerKwh);

  // Annual Operating Cash Flow = Revenue - O&M
  const estimatedAnnualCashFlowInr = estimatedAnnualGrossRevenueInr - estimatedAnnualOmInr;

  // Simple Payback
  let simplePaybackYears: number | null = null;
  if (estimatedCapexInr > 0 && estimatedAnnualCashFlowInr > 0) {
    simplePaybackYears = Number((estimatedCapexInr / estimatedAnnualCashFlowInr).toFixed(1));
  } else if (estimatedAnnualCashFlowInr <= 0) {
    warnings.push('No positive simple payback under current assumptions (Operating cash flow <= 0).');
  }

  // 25-Year Cumulative ROI
  let roi25YearPercent = 0;
  if (estimatedCapexInr > 0) {
    const totalLifetimeCashFlow = estimatedAnnualCashFlowInr * projectLifetimeYears;
    const netLifetimeReturn = totalLifetimeCashFlow - estimatedCapexInr;
    roi25YearPercent = Number(((netLifetimeReturn / estimatedCapexInr) * 100).toFixed(1));
  }

  return {
    installedSolarCapacityKw,
    installedWindCapacityKw,
    totalInstalledCapacityKw,

    baselineAnnualSolarKwh,
    baselineAnnualWindKwh,
    baselineTotalAnnualKwh,

    currentAdjustedSolarKwh,
    currentAdjustedWindKwh,
    currentAdjustedTotalKwh,

    solarDeltaKwh,
    solarDeltaPercent,
    windDeltaKwh,
    windDeltaPercent,
    totalDeltaKwh,
    totalDeltaPercent,

    requiredLandHa,
    availableLandHa,
    landSurplusOrShortageHa,
    fitsLand,

    maxFeasibleSolarPanels: Math.max(0, maxFeasibleSolarPanels),
    maxFeasibleWindTurbines: Math.max(0, maxFeasibleWindTurbines),

    estimatedCapexInr,
    estimatedAnnualOmInr,
    estimatedAnnualGrossRevenueInr,
    estimatedAnnualCashFlowInr,
    simplePaybackYears,
    roi25YearPercent,

    explanationNotes: notes,
    warnings
  };
}
