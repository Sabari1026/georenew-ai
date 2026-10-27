// Core types for GeoRenew AI

export type RecommendationCategory =
  | 'Solar recommended'
  | 'Wind recommended'
  | 'Both technologies recommended for further assessment'
  | 'Limited suitability'
  | 'Neither recommended under current assumptions'
  | 'Insufficient data';

export type ResourceSuitabilityGrade =
  | 'Recommended'
  | 'Favorable'
  | 'Conditional'
  | 'Limited'
  | 'Not Recommended';

export type DataFreshnessStatus =
  | 'Live'
  | 'Cached'
  | 'Demo'
  | 'Estimated'
  | 'Unavailable';

export type ConfidenceLevel = 'High' | 'Moderate' | 'Preliminary' | 'Low';

export type SiteType =
  | 'rural-plains'
  | 'arid-desert'
  | 'coastal-plateau'
  | 'high-altitude'
  | 'hilly-forested'
  | 'urban-periphery'
  | 'agricultural-fallow'
  | 'industrial-corridor'
  | 'wetland-buffer';

export type LandCoverType =
  | 'barren-rocky'
  | 'scrubland'
  | 'fallow-cropland'
  | 'coastal-saline'
  | 'semi-arid-wasteland'
  | 'settlement-fringe'
  | 'forested-hills';

export type SlopeCategory =
  | 'flat-under-2deg'
  | 'gentle-2-5deg'
  | 'moderate-5-10deg'
  | 'steep-over-10deg';

export type WindVariability =
  | 'low'
  | 'moderate'
  | 'high'
  | 'seasonal-monsoon';

export interface SiteAssessment {
  id: string; // e.g. "IN-SITE-001"
  name: string;
  state: string;
  district: string;
  latitude: number;
  longitude: number;
  elevationM: number;
  siteType: SiteType;
  landAreaHectares: number;
  landCover: LandCoverType;
  slopeCategory: SlopeCategory;

  // Solar Resource Metrics
  solarGhiKwhM2Day: number; // e.g. 5.6 kWh/m²/day
  solarIrradianceWm2: number; // reference peak Wm2 (e.g. 950)
  solarSuitabilityScore: number; // 0-100
  solarRecommendation: ResourceSuitabilityGrade;

  // Wind Resource Metrics
  windSpeed100mMps: number; // hub-height (100m) annual avg in m/s
  windSpeed10mMps: number; // surface reference 10m speed
  windMeasurementHeightM: number; // e.g. 100
  windVariability: WindVariability;
  windSuitabilityScore: number; // 0-100
  windRecommendation: ResourceSuitabilityGrade;

  // Land Assessment
  landSuitabilityScore: number; // 0-100
  gridDistanceKm: number;
  protectedAreaBufferKm: number;
  landConfidence: ConfidenceLevel;

  // Synthesis Recommendation
  overallRecommendation: RecommendationCategory;
  primaryTechnology: 'Solar' | 'Wind' | 'Both' | 'Neither' | 'Requires Study';

  // Capacity Planning Scenarios (recommended initial sizing)
  recommendedSolarCapacityKw: number;
  recommendedWindCapacityKw: number;
  annualSolarGenerationKwh: number;
  annualWindGenerationKwh: number;
  totalAnnualGenerationKwh: number;

  // Indicative Financial Estimates (INR)
  estimatedInstallationCostInr: number;
  estimatedAnnualOmCostInr: number;
  assumedTariffInrPerKwh: number;
  estimatedAnnualGrossRevenueInr: number;
  estimatedAnnualOperatingCashFlowInr: number;
  indicativePaybackYears: number | null; // null if negative cash flow
  indicativeRoiPercent: number;

  // Decision Reasons & Constraints
  suitabilityReasons: string[];
  limitations: string[];

  // Meta & Provenance
  dataConfidence: ConfidenceLevel;
  sourceType: string;
  lastUpdated: string;
  isDemoData: boolean;
}

export interface WeatherData {
  timestamp: string;
  source: string;
  status: DataFreshnessStatus;
  temperatureC: number;
  feelsLikeC?: number;
  cloudCoverPercent: number;
  relativeHumidityPercent: number;
  precipitationMm: number;
  windSpeedMps: number;
  windDirectionDeg: number;
  windGustsMps: number;
  weatherCode: number;
  weatherConditionText: string;
  directNormalIrradianceWm2?: number;
  diffuseHorizontalIrradianceWm2?: number;
  globalHorizontalIrradianceWm2?: number;
  isDay: boolean;
}

export interface UserPlanningConfig {
  technology: 'solar-only' | 'wind-only' | 'solar-wind-combined';
  // Solar inputs
  solarPanelCount: number;
  solarPanelWattageW: number; // e.g. 550W
  solarSpecificYieldKwhPerKwp: number; // e.g. 1550 kWh/kWp/year
  solarLandRequirementHaPerMw: number; // standard ~1.6 ha/MWp
  // Wind inputs
  windTurbineCount: number;
  windTurbineRatedKw: number; // e.g. 2000kW (2MW)
  windCapacityFactorPercent: number; // e.g. 28%
  windLandRequirementHaPerTurbine: number; // footprint + buffer ~3.5 ha/turbine
  // Land & Financial inputs
  userAvailableLandHa: number;
  electricityTariffInrPerKwh: number; // e.g. 3.50
  projectLifetimeYears: number; // e.g. 25
  customCapexBudgetInr?: number;
}

export interface CalculationResult {
  installedSolarCapacityKw: number;
  installedWindCapacityKw: number;
  totalInstalledCapacityKw: number;

  baselineAnnualSolarKwh: number;
  baselineAnnualWindKwh: number;
  baselineTotalAnnualKwh: number;

  currentAdjustedSolarKwh: number;
  currentAdjustedWindKwh: number;
  currentAdjustedTotalKwh: number;

  solarDeltaKwh: number;
  solarDeltaPercent: number;
  windDeltaKwh: number;
  windDeltaPercent: number;
  totalDeltaKwh: number;
  totalDeltaPercent: number;

  requiredLandHa: number;
  availableLandHa: number;
  landSurplusOrShortageHa: number;
  fitsLand: boolean;

  maxFeasibleSolarPanels: number;
  maxFeasibleWindTurbines: number;

  estimatedCapexInr: number;
  estimatedAnnualOmInr: number;
  estimatedAnnualGrossRevenueInr: number;
  estimatedAnnualCashFlowInr: number;
  simplePaybackYears: number | null;
  roi25YearPercent: number;

  explanationNotes: string[];
  warnings: string[];
}

export interface SavedSiteItem {
  id: string;
  name: string;
  state: string;
  savedAt: string;
  overallRecommendation: RecommendationCategory;
  solarScore: number;
  windScore: number;
  installedCapacityKw: number;
}
