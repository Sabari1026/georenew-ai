// Hybrid Solar-Wind Synergy Analysis Engine
import { SolarAnalysisResult, WindAnalysisResult, HistoricalClimateSummary } from '../types';

export interface HybridAnalysisResult {
  hybridScore: number;
  complementarityNote: string;
}

/**
 * Evaluates solar-wind hybrid complementarity across the 12-month historical profile.
 */
export function analyzeHybridSynergy(
  solar: SolarAnalysisResult,
  wind: WindAnalysisResult,
  historical: HistoricalClimateSummary,
  solarLandScore: number,
  windLandScore: number
): HybridAnalysisResult {
  const sScore = Math.round((solar.solarScore * 0.6) + (solarLandScore * 0.4));
  const wScore = Math.round((wind.windScore * 0.6) + (windLandScore * 0.4));

  // Check seasonal anti-correlation between monthly solar & wind
  let antiCorrelationBonus = 0;
  let complementarityNote = 'Standard co-located solar and wind profile.';

  const paired = historical.months.filter(
    (m) => m.solarGhiKwhM2Day !== null && m.windSpeed100mMps !== null
  );
  if (paired.length >= 6) {
    const sVals = paired.map((m) => m.solarGhiKwhM2Day as number);
    const wVals = paired.map((m) => m.windSpeed100mMps as number);
    const sMean = sVals.reduce((a, b) => a + b, 0) / sVals.length;
    const wMean = wVals.reduce((a, b) => a + b, 0) / wVals.length;

    let num = 0;
    let denS = 0;
    let denW = 0;
    for (let i = 0; i < paired.length; i++) {
      const ds = sVals[i] - sMean;
      const dw = wVals[i] - wMean;
      num += ds * dw;
      denS += ds * ds;
      denW += dw * dw;
    }
    const corr = denS > 0 && denW > 0 ? num / Math.sqrt(denS * denW) : 0;
    if (corr < -0.25) {
      antiCorrelationBonus = 6;
      complementarityNote =
        'Strong seasonal complementarity: wind peaks during lower-solar months, smoothing annual grid dispatch.';
    } else if (corr > 0.4) {
      complementarityNote =
        'Coincident summer solar and wind peaks; hybrid storage or grid export sizing recommended.';
    }
  }

  const baseHybrid = Math.round((sScore + wScore) / 2 + antiCorrelationBonus);
  return {
    hybridScore: Math.max(0, Math.min(100, baseHybrid)),
    complementarityNote
  };
}
