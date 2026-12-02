// Global Profitability & Financial Intelligence Engine (Multi-Currency, Financing & LCOE)
import {
  ProfitabilityParams,
  ProfitabilityResult,
  SolarAnalysisResult,
  WindAnalysisResult
} from '../types';
import { CURRENCY_METADATA } from '../utils/unitConversions';

export function calculateGlobalProfitability(params: {
  solar: SolarAnalysisResult;
  wind: WindAnalysisResult;
  solarPanelCount: number;
  solarLandHaPerMw: number;
  windTurbineCount: number;
  windLandHaPerTurbine: number;
  financial: ProfitabilityParams;
}): ProfitabilityResult {
  const {
    solar,
    wind,
    solarPanelCount,
    solarLandHaPerMw,
    windTurbineCount,
    windLandHaPerTurbine,
    financial
  } = params;

  const warnings: string[] = [];
  const {
    technology,
    currency,
    availableLandHa,
    projectLifetimeYears,
    electricityPricePerKwh,
    isTariffUserProvided,
    tariffAssumptionNote,
    solarCapexPerKw,
    windCapexPerKw,
    annualOmPercentOfCapex,
    discountRatePercent,
    debtSharePercent,
    interestRatePercent,
    customCapexTotal
  } = financial;

  const useSolar = technology === 'solar-only' || technology === 'solar-wind-combined';
  const useWind = technology === 'wind-only' || technology === 'solar-wind-combined';

  const installedSolarKw = useSolar ? solar.installedCapacityKwp : 0;
  const installedWindKw = useWind ? wind.installedCapacityKw : 0;
  const totalInstalledKw = Number((installedSolarKw + installedWindKw).toFixed(2));

  const annualSolarGenerationKwh = useSolar ? (solar.estimatedAnnualEnergyKwh ?? 0) : 0;
  const annualWindGenerationKwh = useWind ? (wind.estimatedAnnualEnergyKwh ?? 0) : 0;
  const totalAnnualGenerationKwh = annualSolarGenerationKwh + annualWindGenerationKwh;

  // Land footprint check
  const solarLandHa = installedSolarKw > 0 ? (installedSolarKw / 1000) * solarLandHaPerMw : 0;
  const windLandHa = useWind ? windTurbineCount * windLandHaPerTurbine : 0;
  const requiredLandHa = Number((solarLandHa + windLandHa).toFixed(2));
  const landSurplusOrShortageHa = Number((availableLandHa - requiredLandHa).toFixed(2));
  const fitsLand = landSurplusOrShortageHa >= 0;

  const singlePanelKw = solarPanelCount > 0 ? solar.installedCapacityKwp / solarPanelCount : 0.55;
  const maxFeasibleSolarPanels =
    singlePanelKw > 0 && solarLandHaPerMw > 0
      ? Math.floor(((availableLandHa / solarLandHaPerMw) * 1000) / singlePanelKw)
      : 0;
  const maxFeasibleWindTurbines =
    windLandHaPerTurbine > 0 ? Math.floor(availableLandHa / windLandHaPerTurbine) : 0;

  if (!fitsLand) {
    warnings.push(
      `Land shortage: configuration needs ${requiredLandHa} ha vs ${availableLandHa} ha available.`
    );
  }

  // Capital & Operating Costs
  const modelledCapex = installedSolarKw * solarCapexPerKw + installedWindKw * windCapexPerKw;
  const totalCapex =
    customCapexTotal && customCapexTotal > 0 ? customCapexTotal : Math.round(modelledCapex);

  if (customCapexTotal && customCapexTotal > 0 && customCapexTotal < modelledCapex) {
    warnings.push(
      `Custom budget (${currency} ${customCapexTotal.toLocaleString()}) is below benchmark CAPEX (${currency} ${Math.round(modelledCapex).toLocaleString()}).`
    );
  }

  if (!isTariffUserProvided) {
    warnings.push(tariffAssumptionNote);
  }

  const annualOpex = Math.round(totalCapex * (annualOmPercentOfCapex / 100));
  const annualGrossRevenue = Math.round(totalAnnualGenerationKwh * electricityPricePerKwh);

  // Optional debt financing calculation (10-year debt tenor standard)
  let annualDebtService = 0;
  const debtRatio = Math.max(0, Math.min(0.9, debtSharePercent / 100));
  if (debtRatio > 0 && totalCapex > 0) {
    const principal = totalCapex * debtRatio;
    const tenor = Math.min(12, Math.max(1, projectLifetimeYears));
    const r = interestRatePercent / 100;
    if (r > 0) {
      annualDebtService = Math.round(
        (principal * r) / (1 - Math.pow(1 + r, -tenor))
      );
    } else {
      annualDebtService = Math.round(principal / tenor);
    }
  }

  const operatingCashFlow = annualGrossRevenue - annualOpex;
  const netAnnualCashFlow = operatingCashFlow - annualDebtService;

  // Simple Payback (unlevered Capex / Operating Cash Flow)
  let simplePaybackYears: number | null = null;
  if (totalCapex > 0 && operatingCashFlow > 0) {
    simplePaybackYears = Number((totalCapex / operatingCashFlow).toFixed(1));
  } else {
    warnings.push('No positive simple payback under current tariff and cost assumptions.');
  }

  // Lifetime generation with 0.45%/yr degradation factor
  let lifetimeGenerationKwh = 0;
  for (let yr = 0; yr < projectLifetimeYears; yr++) {
    lifetimeGenerationKwh += totalAnnualGenerationKwh * Math.pow(1 - 0.0045, yr);
  }
  lifetimeGenerationKwh = Math.round(lifetimeGenerationKwh);

  // Cumulative 25-year (or projectLifetimeYears) ROI
  const totalNetCashOverLife = operatingCashFlow * projectLifetimeYears - totalCapex;
  const estimatedRoiPercent =
    totalCapex > 0 ? Number(((totalNetCashOverLife / totalCapex) * 100).toFixed(1)) : 0;

  // Indicative LCOE (Discounted Cost / Discounted Energy)
  let lcoePerKwh: number | null = null;
  const dr = Math.max(0.01, discountRatePercent / 100);
  if (totalAnnualGenerationKwh > 0) {
    let pvCosts = totalCapex;
    let pvEnergy = 0;
    for (let yr = 1; yr <= projectLifetimeYears; yr++) {
      const df = Math.pow(1 + dr, yr);
      pvCosts += annualOpex / df;
      pvEnergy += (totalAnnualGenerationKwh * Math.pow(1 - 0.0045, yr - 1)) / df;
    }
    lcoePerKwh = pvEnergy > 0 ? Number((pvCosts / pvEnergy).toFixed(currency === 'JPY' ? 1 : 4)) : null;
  }

  // 10-to-15 year cumulative cash-flow projection (levered equity flow if debt > 0, else unlevered)
  const horizon = Math.min(15, Math.max(10, projectLifetimeYears));
  const tenor = Math.min(12, Math.max(1, projectLifetimeYears));
  const equityOutlay = totalCapex * (1 - debtRatio);

  const cumulativeCashFlowSeries = Array.from({ length: horizon + 1 }, (_, yr) => {
    if (yr === 0) {
      return { year: 'Yr 0', cumulativeNet: -Math.round(equityOutlay) };
    }
    let cumulative = -equityOutlay;
    for (let t = 1; t <= yr; t++) {
      const debtServiceInYear = t <= tenor ? annualDebtService : 0;
      cumulative += operatingCashFlow - debtServiceInYear;
    }
    return {
      year: `Yr ${yr}`,
      cumulativeNet: Math.round(cumulative)
    };
  });

  const meta = CURRENCY_METADATA[currency];

  return {
    currency,
    installedSolarKw,
    installedWindKw,
    totalInstalledKw,
    requiredLandHa,
    availableLandHa,
    landSurplusOrShortageHa,
    fitsLand,
    maxFeasibleSolarPanels: Math.max(0, maxFeasibleSolarPanels),
    maxFeasibleWindTurbines: Math.max(0, maxFeasibleWindTurbines),
    annualSolarGenerationKwh,
    annualWindGenerationKwh,
    totalAnnualGenerationKwh,
    lifetimeGenerationKwh,
    totalCapex,
    annualOpex,
    annualGrossRevenue,
    annualDebtService,
    netAnnualCashFlow,
    simplePaybackYears,
    estimatedRoiPercent,
    lcoePerKwh,
    cumulativeCashFlowSeries,
    warnings,
    provenance: {
      status: 'MODELLED ESTIMATE',
      source: `GeoRenew Financial Engine (${meta.code} illustrative benchmarks — not a market quote)`,
      retrievedAt: new Date().toISOString(),
      note: isTariffUserProvided
        ? 'Calculated with user-supplied electricity tariff.'
        : tariffAssumptionNote
    }
  };
}
