// Global Analysis Coordinator: Single entry point combining Solar, Wind, Land, Decision & Profitability Engines
import {
  GlobalEnvironmentalBundle,
  GlobalLocation,
  GlobalSiteAnalysis,
  UserPlanningConfig,
  CurrencyCode
} from '../types';
import { analyzeSolarResource } from './solarAnalysisEngine';
import { analyzeWindResource } from './windAnalysisEngine';
import { evaluateGlobalLandSuitability } from './landSuitabilityEngine';
import { runDecisionEngine } from './recommendationEngine';
import { calculateGlobalProfitability } from './profitabilityEngine';
import { CURRENCY_METADATA, suggestCurrencyForCountry } from '../utils/unitConversions';
import { clampNumber } from '../utils/dataValidation';

export function buildDefaultPlanningConfig(location: GlobalLocation): UserPlanningConfig {
  const currency: CurrencyCode = suggestCurrencyForCountry(location.countryCode, location.country);
  const meta = CURRENCY_METADATA[currency];
  const optimalTilt = Math.round(clampNumber(Math.abs(location.latitude) * 0.87, 8, 45));
  const optimalAzimuth = location.latitude >= 0 ? 180 : 0;

  return {
    technology: 'solar-wind-combined',
    solarPanelCount: 1000,
    solarPanelWattageW: 550,
    solarEfficiencyPercent: 21.3,
    solarPerformanceRatio: 0.79,
    solarTiltDeg: optimalTilt,
    solarAzimuthDeg: optimalAzimuth,
    solarSystemLossesPercent: 14,
    solarSpecificYieldKwhPerKwp: 1550,
    solarLandRequirementHaPerMw: 1.6,
    windTurbineCount: 5,
    windTurbineRatedKw: 3000,
    windHubHeightM: 100,
    windCutInSpeedMps: 3.0,
    windRatedSpeedMps: 12.0,
    windCutOutSpeedMps: 25.0,
    windCapacityFactorPercent: 28,
    windLandRequirementHaPerTurbine: 3.5,
    userAvailableLandHa: 50,
    currency,
    electricityTariffPerKwh: meta.illustrativeTariffPerKwh,
    isTariffUserEdited: false,
    projectLifetimeYears: 25,
    annualOmPercent: 1.5,
    discountRatePercent: 8.0,
    debtSharePercent: 0,
    interestRatePercent: 7.5,
    electricityTariffInrPerKwh: meta.illustrativeTariffPerKwh
  };
}

export function evaluateGlobalSite(
  bundle: GlobalEnvironmentalBundle,
  config: UserPlanningConfig
): GlobalSiteAnalysis {
  const solar = analyzeSolarResource(bundle, {
    panelCount: config.solarPanelCount,
    panelWattageW: config.solarPanelWattageW,
    panelEfficiencyPercent: config.solarEfficiencyPercent,
    performanceRatio: config.solarPerformanceRatio,
    tiltDeg: config.solarTiltDeg,
    azimuthDeg: config.solarAzimuthDeg,
    systemLossesPercent: config.solarSystemLossesPercent
  });

  const wind = analyzeWindResource(bundle, {
    turbineCount: config.windTurbineCount,
    ratedCapacityKw: config.windTurbineRatedKw,
    hubHeightM: config.windHubHeightM,
    cutInSpeedMps: config.windCutInSpeedMps,
    ratedSpeedMps: config.windRatedSpeedMps,
    cutOutSpeedMps: config.windCutOutSpeedMps,
    roughnessLengthM: 0.05
  });

  const land = evaluateGlobalLandSuitability(bundle, solar.solarScore, wind.windScore);

  const meta = CURRENCY_METADATA[config.currency];
  const profitability = calculateGlobalProfitability({
    solar,
    wind,
    solarPanelCount: config.solarPanelCount,
    solarLandHaPerMw: config.solarLandRequirementHaPerMw,
    windTurbineCount: config.windTurbineCount,
    windLandHaPerTurbine: config.windLandRequirementHaPerTurbine,
    financial: {
      technology: config.technology,
      currency: config.currency,
      availableLandHa: config.userAvailableLandHa,
      projectLifetimeYears: config.projectLifetimeYears,
      electricityPricePerKwh: config.electricityTariffPerKwh,
      isTariffUserProvided: config.isTariffUserEdited,
      tariffAssumptionNote: `Illustrative ${config.currency} reference tariff (${meta.symbol}${meta.illustrativeTariffPerKwh}/kWh, 2025/2026 benchmark). Override with local PPA/market tariff for project decisions.`,
      solarCapexPerKw: meta.defaultSolarCapexPerKw,
      windCapexPerKw: meta.defaultWindCapexPerKw,
      annualOmPercentOfCapex: config.annualOmPercent,
      discountRatePercent: config.discountRatePercent,
      debtSharePercent: config.debtSharePercent,
      interestRatePercent: config.interestRatePercent,
      customCapexTotal: config.customCapexBudget
    }
  });

  const decision = runDecisionEngine({
    bundle,
    solar,
    wind,
    land,
    profitability
  });

  return {
    location: bundle.location,
    bundle,
    solar,
    wind,
    land,
    decision,
    profitability
  };
}
