// Core & Global Types for GeoRenew AI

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

/** Explicit provenance status required across all global metrics */
export type DataStatus =
  | 'LIVE DATA'
  | 'HISTORICAL DATA'
  | 'MODELLED ESTIMATE'
  | 'SIMULATED RESULT'
  | 'UNAVAILABLE';

export interface DataProvenanceTag {
  status: DataStatus;
  source: string;
  retrievedAt: string | null;
  cached?: boolean;
  note?: string;
}

export type ConfidenceLevel = 'High' | 'Moderate' | 'Preliminary' | 'Low';

export type CurrencyCode = 'USD' | 'EUR' | 'INR' | 'GBP' | 'AED' | 'JPY' | 'AUD';

export type EsaWorldCoverClass =
  | 'Tree cover'
  | 'Shrubland'
  | 'Grassland'
  | 'Cropland'
  | 'Built-up'
  | 'Bare or sparse vegetation'
  | 'Snow and ice'
  | 'Permanent water'
  | 'Herbaceous wetland'
  | 'Mangroves'
  | 'Moss and lichen'
  | 'Unavailable';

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

/** Existing curated benchmark site record */
export interface SiteAssessment {
  id: string;
  name: string;
  state: string;
  district: string;
  country?: string;
  latitude: number;
  longitude: number;
  elevationM: number;
  siteType: SiteType;
  landAreaHectares: number;
  landCover: LandCoverType;
  slopeCategory: SlopeCategory;

  // Solar Resource Metrics
  solarGhiKwhM2Day: number;
  solarIrradianceWm2: number;
  solarSuitabilityScore: number;
  solarRecommendation: ResourceSuitabilityGrade;

  // Wind Resource Metrics
  windSpeed100mMps: number;
  windSpeed10mMps: number;
  windMeasurementHeightM: number;
  windVariability: WindVariability;
  windSuitabilityScore: number;
  windRecommendation: ResourceSuitabilityGrade;

  // Land Assessment
  landSuitabilityScore: number;
  gridDistanceKm: number;
  protectedAreaBufferKm: number;
  landConfidence: ConfidenceLevel;

  // Synthesis Recommendation
  overallRecommendation: RecommendationCategory;
  primaryTechnology: 'Solar' | 'Wind' | 'Both' | 'Neither' | 'Requires Study';

  // Capacity Planning Scenarios
  recommendedSolarCapacityKw: number;
  recommendedWindCapacityKw: number;
  annualSolarGenerationKwh: number;
  annualWindGenerationKwh: number;
  totalAnnualGenerationKwh: number;

  // Indicative Financial Estimates (INR for benchmark atlas)
  estimatedInstallationCostInr: number;
  estimatedAnnualOmCostInr: number;
  assumedTariffInrPerKwh: number;
  estimatedAnnualGrossRevenueInr: number;
  estimatedAnnualOperatingCashFlowInr: number;
  indicativePaybackYears: number | null;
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

/** Global Location selected via Search, Map Click, Geolocation, or Benchmark */
export interface GlobalLocation {
  id: string;
  name: string;
  displayName: string;
  country: string;
  countryCode?: string;
  adminRegion?: string;
  district?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  source: string;
  isBenchmark?: boolean;
  benchmarkSite?: SiteAssessment;
}

export interface WeatherData {
  timestamp: string;
  source: string;
  status: DataFreshnessStatus;
  provenanceStatus?: DataStatus;
  temperatureC: number | null;
  feelsLikeC?: number | null;
  cloudCoverPercent: number | null;
  relativeHumidityPercent: number | null;
  precipitationMm: number | null;
  windSpeedMps: number | null;
  windSpeed80mMps?: number | null;
  windDirectionDeg: number | null;
  windGustsMps: number | null;
  weatherCode: number | null;
  weatherConditionText: string;
  shortwaveRadiationWm2?: number | null;
  directNormalIrradianceWm2?: number | null;
  diffuseHorizontalIrradianceWm2?: number | null;
  globalHorizontalIrradianceWm2?: number | null;
  isDay: boolean;
  cached?: boolean;
  errorMessage?: string;
}

export interface MonthlyClimatePoint {
  month: string;
  monthIndex: number; // 0..11
  solarGhiKwhM2Day: number | null;
  dniKwhM2Day: number | null;
  dhiKwhM2Day: number | null;
  sunshineHoursPerDay: number | null;
  windSpeed10mMps: number | null;
  windSpeed100mMps: number | null;
  tempMeanC: number | null;
  cloudCoverPercent: number | null;
  precipitationMm: number | null;
}

export interface HistoricalClimateSummary {
  periodStart: string;
  periodEnd: string;
  months: MonthlyClimatePoint[];
  annualAvgGhiKwhM2Day: number | null;
  annualTotalGhiKwhM2Yr: number | null;
  annualAvgDniKwhM2Day: number | null;
  annualAvgDhiKwhM2Day: number | null;
  annualSunshineHours: number | null;
  annualAvgWind10mMps: number | null;
  annualAvgWind100mMps: number | null;
  wind100mIsNative: boolean;
  annualAvgTempC: number | null;
  annualAvgCloudCoverPercent: number | null;
  solarSeasonalCvPercent: number | null;
  windSeasonalCvPercent: number | null;
  dominantWindDirectionDeg: number | null;
  provenance: DataProvenanceTag;
}

export interface ElevationTerrainData {
  elevationM: number | null;
  slopeDegrees: number | null;
  slopeCategory: SlopeCategory | 'unavailable';
  aspectDegrees: number | null;
  aspectLabel: string | null;
  isLikelyWaterOrOcean: boolean;
  provenance: DataProvenanceTag;
}

export interface LandCoverData {
  primaryClass: EsaWorldCoverClass;
  classCode: number | null;
  precisionNote: string;
  isProtectedArea: boolean | null;
  exclusionReason: string | null;
  provenance: DataProvenanceTag;
}

export interface OsmInfrastructureData {
  nearestRoadKm: number | null;
  nearestSettlementKm: number | null;
  nearestPowerInfraKm: number | null;
  nearestWaterBodyKm: number | null;
  nearestIndustrialKm: number | null;
  roadCount: number;
  powerFeatureCount: number;
  settlementCount: number;
  waterFeatureCount: number;
  industrialCount: number;
  summaryText: string;
  provenance: DataProvenanceTag;
}

export interface GlobalEnvironmentalBundle {
  location: GlobalLocation;
  weather: WeatherData;
  historical: HistoricalClimateSummary;
  elevation: ElevationTerrainData;
  landCover: LandCoverData;
  infrastructure: OsmInfrastructureData;
  fetchedAt: string;
  warnings: string[];
}

export interface SolarSystemParams {
  panelCount: number;
  panelWattageW: number;
  panelEfficiencyPercent: number;
  performanceRatio: number; // e.g. 0.78
  tiltDeg: number;
  azimuthDeg: number; // 180 = South, 0 = North
  systemLossesPercent: number;
}

export interface SolarAnalysisResult {
  installedCapacityKwp: number;
  ghiKwhM2Day: number | null;
  dniKwhM2Day: number | null;
  dhiKwhM2Day: number | null;
  annualIrradiationKwhM2Yr: number | null;
  annualEquivalentPeakSunHours: number | null;
  annualSunshineHours: number | null;
  cloudImpactPercent: number | null;
  seasonalVariabilityCvPercent: number | null;
  tiltOrientationFactor: number;
  estimatedAnnualEnergyKwh: number | null;
  monthlyEnergyKwh: (number | null)[];
  solarScore: number; // 0-100
  suitabilityGrade: ResourceSuitabilityGrade;
  explanation: string[];
  provenance: DataProvenanceTag;
}

export interface WindTurbineParams {
  turbineCount: number;
  ratedCapacityKw: number;
  hubHeightM: number; // default 100m
  cutInSpeedMps: number; // default 3.0
  ratedSpeedMps: number; // default 12.0
  cutOutSpeedMps: number; // default 25.0
  roughnessLengthM: number; // default 0.05
}

export interface WindAnalysisResult {
  installedCapacityKw: number;
  windSpeed10mMps: number | null;
  windSpeed80mMps: number | null;
  windSpeed100mMps: number | null;
  hubHeightWindSpeedMps: number | null;
  hubHeightSourceType: 'modelled' | 'extrapolated' | 'unavailable';
  windDirectionDeg: number | null;
  windConsistencyPercent: number | null;
  seasonalVariabilityCvPercent: number | null;
  terrainInfluenceNote: string;
  estimatedCapacityFactorPercent: number | null;
  estimatedAnnualEnergyKwh: number | null;
  monthlyEnergyKwh: (number | null)[];
  windScore: number; // 0-100
  suitabilityGrade: ResourceSuitabilityGrade;
  explanation: string[];
  provenance: DataProvenanceTag;
}

export interface LandSuitabilityWeights {
  resourceWeight: number; // default 0.45
  terrainWeight: number; // default 0.20
  landWeight: number; // default 0.25
  infrastructureWeight: number; // default 0.10
}

export interface LandSuitabilityResult {
  solarLandScore: number; // 0-100
  windLandScore: number; // 0-100
  overallLandScore: number; // 0-100
  terrainSuitabilityScore: number | null;
  landCoverSuitabilityScore: number | null;
  infrastructureSuitabilityScore: number | null;
  excluded: boolean;
  exclusionReasons: string[];
  positiveFactors: string[];
  negativeFactors: string[];
  screeningNotice: string;
  provenance: DataProvenanceTag;
}

export type GlobalRecommendation = 'SOLAR' | 'WIND' | 'HYBRID' | 'UNSUITABLE';

export interface DecisionEngineResult {
  recommendation: GlobalRecommendation;
  engineTypeLabel: string; // Explicitly rule-based, not trained ML
  solarWeightedScore: number;
  windWeightedScore: number;
  hybridScore: number;
  confidence: ConfidenceLevel;
  whyRecommended: string;
  positiveIndicators: string[];
  negativeIndicators: string[];
  environmentalLimitations: string[];
  missingInformation: string[];
  alternatives: string[];
}

export interface ProfitabilityParams {
  technology: 'solar-only' | 'wind-only' | 'solar-wind-combined';
  currency: CurrencyCode;
  availableLandHa: number;
  projectLifetimeYears: number;
  electricityPricePerKwh: number;
  isTariffUserProvided: boolean;
  tariffAssumptionNote: string;
  solarCapexPerKw: number;
  windCapexPerKw: number;
  annualOmPercentOfCapex: number;
  discountRatePercent: number;
  debtSharePercent: number;
  interestRatePercent: number;
  customCapexTotal?: number;
}

export interface ProfitabilityResult {
  currency: CurrencyCode;
  installedSolarKw: number;
  installedWindKw: number;
  totalInstalledKw: number;
  requiredLandHa: number;
  availableLandHa: number;
  landSurplusOrShortageHa: number;
  fitsLand: boolean;
  maxFeasibleSolarPanels: number;
  maxFeasibleWindTurbines: number;
  annualSolarGenerationKwh: number;
  annualWindGenerationKwh: number;
  totalAnnualGenerationKwh: number;
  lifetimeGenerationKwh: number;
  totalCapex: number;
  annualOpex: number;
  annualGrossRevenue: number;
  annualDebtService: number;
  netAnnualCashFlow: number;
  simplePaybackYears: number | null;
  estimatedRoiPercent: number;
  lcoePerKwh: number | null;
  cumulativeCashFlowSeries: { year: string; cumulativeNet: number }[];
  warnings: string[];
  provenance: DataProvenanceTag;
}

export interface GlobalSiteAnalysis {
  location: GlobalLocation;
  bundle: GlobalEnvironmentalBundle;
  solar: SolarAnalysisResult;
  wind: WindAnalysisResult;
  land: LandSuitabilityResult;
  decision: DecisionEngineResult;
  profitability: ProfitabilityResult;
}

export interface UserPlanningConfig {
  technology: 'solar-only' | 'wind-only' | 'solar-wind-combined';
  // Solar inputs
  solarPanelCount: number;
  solarPanelWattageW: number;
  solarEfficiencyPercent: number;
  solarPerformanceRatio: number;
  solarTiltDeg: number;
  solarAzimuthDeg: number;
  solarSystemLossesPercent: number;
  solarSpecificYieldKwhPerKwp: number;
  solarLandRequirementHaPerMw: number;
  // Wind inputs
  windTurbineCount: number;
  windTurbineRatedKw: number;
  windHubHeightM: number;
  windCutInSpeedMps: number;
  windRatedSpeedMps: number;
  windCutOutSpeedMps: number;
  windCapacityFactorPercent: number;
  windLandRequirementHaPerTurbine: number;
  // Land & Financial inputs
  userAvailableLandHa: number;
  currency: CurrencyCode;
  electricityTariffPerKwh: number;
  isTariffUserEdited: boolean;
  projectLifetimeYears: number;
  annualOmPercent: number;
  discountRatePercent: number;
  debtSharePercent: number;
  interestRatePercent: number;
  customCapexBudget?: number;
  // Legacy compatibility alias
  electricityTariffInrPerKwh: number;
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
  country?: string;
  latitude: number;
  longitude: number;
  savedAt: string;
  overallRecommendation: string;
  solarScore: number;
  windScore: number;
  installedCapacityKw: number;
  locationSnapshot?: GlobalLocation;
}
