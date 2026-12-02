// Global Land Suitability Engine: Evaluates ESA WorldCover, DEM Terrain & OSM Infrastructure with Hard Exclusions
import {
  GlobalEnvironmentalBundle,
  LandSuitabilityWeights,
  LandSuitabilityResult,
  EsaWorldCoverClass
} from '../types';
import { clampNumber } from '../utils/dataValidation';

export const DEFAULT_LAND_WEIGHTS: LandSuitabilityWeights = {
  resourceWeight: 0.45,
  terrainWeight: 0.20,
  landWeight: 0.25,
  infrastructureWeight: 0.10
};

function scoreLandCoverForSolar(cls: EsaWorldCoverClass): { score: number | null; note: string } {
  switch (cls) {
    case 'Bare or sparse vegetation':
      return { score: 95, note: 'Bare/sparse land minimizes clearing and shading.' };
    case 'Shrubland':
      return { score: 85, note: 'Shrubland generally compatible with low-impact solar arrays.' };
    case 'Grassland':
      return { score: 80, note: 'Grassland supports agrivoltaic or ground-mount PV.' };
    case 'Moss and lichen':
      return { score: 62, note: 'Tundra/fragile ground requires environmental permitting.' };
    case 'Cropland':
      return { score: 52, note: 'Active cropland may raise land-use/agrivoltaic conflict.' };
    case 'Built-up':
      return { score: 30, note: 'Built-up zone restricts utility ground-mount (rooftop PV still possible).' };
    case 'Tree cover':
      return { score: 20, note: 'Tree cover creates shading and deforestation constraints.' };
    case 'Herbaceous wetland':
    case 'Mangroves':
      return { score: 8, note: `${cls} is ecologically protected and unsuitable for foundation works.` };
    case 'Snow and ice':
      return { score: 10, note: 'Permanent snow/ice imposes severe structural and snow-load hazards.' };
    case 'Permanent water':
      return { score: 5, note: 'Permanent water body excludes standard ground-mounted solar.' };
    case 'Unavailable':
      return { score: null, note: 'Land-cover dataset unavailable; cannot verify ground suitability.' };
  }
}

function scoreLandCoverForWind(cls: EsaWorldCoverClass): { score: number | null; note: string } {
  switch (cls) {
    case 'Bare or sparse vegetation':
    case 'Grassland':
      return { score: 92, note: `${cls} provides low surface roughness and smooth wind shear.` };
    case 'Shrubland':
      return { score: 84, note: 'Shrubland offers open fetch with modest roughness.' };
    case 'Cropland':
      return { score: 78, note: 'Cropland often supports dual-use wind turbine footprints.' };
    case 'Moss and lichen':
      return { score: 64, note: 'Cold-climate open terrain; access and icing assessment needed.' };
    case 'Tree cover':
      return { score: 38, note: 'Tree canopy increases turbulence intensity and clearing requirements.' };
    case 'Built-up':
      return { score: 12, note: 'Built-up urban area violates turbine acoustic and safety setbacks.' };
    case 'Herbaceous wetland':
    case 'Mangroves':
      return { score: 10, note: `${cls} prohibits heavy turbine foundation construction.` };
    case 'Snow and ice':
      return { score: 15, note: 'Permanent ice/glacier terrain creates extreme icing & access risk.' };
    case 'Permanent water':
      return { score: 20, note: 'Water/offshore point — onshore foundation unsuitable (offshore requires marine survey).' };
    case 'Unavailable':
      return { score: null, note: 'Land-cover dataset unavailable; cannot verify surface constraints.' };
  }
}

export function evaluateGlobalLandSuitability(
  bundle: GlobalEnvironmentalBundle,
  solarResourceScore: number,
  windResourceScore: number,
  weights: LandSuitabilityWeights = DEFAULT_LAND_WEIGHTS
): LandSuitabilityResult {
  const { elevation, landCover, infrastructure } = bundle;
  const exclusionReasons: string[] = [];
  const positiveFactors: string[] = [];
  const negativeFactors: string[] = [];

  // 1. Terrain Score (Elevation & Slope)
  let terrainScore: number | null = null;
  if (elevation.elevationM !== null && elevation.slopeDegrees !== null) {
    let t = 95;
    if (elevation.slopeDegrees > 20) {
      t = 12;
      exclusionReasons.push(`Extreme terrain slope (${elevation.slopeDegrees}°) exceeds 20° construction threshold.`);
    } else if (elevation.slopeDegrees > 10) {
      t = 40;
      negativeFactors.push(`Steep slope (${elevation.slopeDegrees}°) increases civil grading and road cost.`);
    } else if (elevation.slopeDegrees > 5) {
      t = 70;
      negativeFactors.push(`Moderate slope (${elevation.slopeDegrees}°) requires site leveling.`);
    } else {
      positiveFactors.push(`Gentle/flat terrain slope (${elevation.slopeDegrees}°) favorable for installation.`);
    }

    if (elevation.elevationM > 4200) {
      t -= 20;
      negativeFactors.push(`Very high altitude (${elevation.elevationM} m) lowers air density and complicates logistics.`);
    } else if (elevation.isLikelyWaterOrOcean) {
      t = 5;
      exclusionReasons.push('DEM elevation <= 0 m across local neighborhood indicates ocean/water body.');
    }
    terrainScore = Math.round(clampNumber(t, 0, 100));
  } else {
    negativeFactors.push('DEM elevation and slope data unavailable.');
  }

  // 2. Land-Cover Score (ESA WorldCover 11 classes)
  const lcSolar = scoreLandCoverForSolar(landCover.primaryClass);
  const lcWind = scoreLandCoverForWind(landCover.primaryClass);

  if (landCover.primaryClass === 'Permanent water' || landCover.primaryClass === 'Snow and ice') {
    exclusionReasons.push(
      landCover.exclusionReason || `Hard exclusion due to land-cover class: ${landCover.primaryClass}.`
    );
  } else if (landCover.primaryClass === 'Mangroves' || landCover.primaryClass === 'Herbaceous wetland') {
    exclusionReasons.push(`Hard ecological exclusion: ${landCover.primaryClass}.`);
  } else if (landCover.primaryClass === 'Built-up') {
    negativeFactors.push('Built-up area limits utility-scale ground siting (rooftop/distributed only).');
  } else if (landCover.primaryClass === 'Unavailable') {
    negativeFactors.push('Land-cover classification unavailable — do not assume land is cleared or suitable.');
  } else {
    positiveFactors.push(`Land cover (${landCover.primaryClass}): ${lcSolar.note}`);
  }

  // 3. Infrastructure Proximity Score (OSM Overpass)
  let infraScore: number | null = null;
  if (infrastructure.provenance.status !== 'UNAVAILABLE') {
    let inf = 55;
    if (infrastructure.nearestRoadKm !== null) {
      if (infrastructure.nearestRoadKm <= 2.5) {
        inf += 20;
        positiveFactors.push(`Road access within ~${infrastructure.nearestRoadKm} km.`);
      } else if (infrastructure.nearestRoadKm <= 6) {
        inf += 10;
      } else {
        negativeFactors.push(`Nearest mapped road is ${infrastructure.nearestRoadKm} km away.`);
      }
    }
    if (infrastructure.nearestPowerInfraKm !== null) {
      if (infrastructure.nearestPowerInfraKm <= 5) {
        inf += 25;
        positiveFactors.push(`Grid/power infrastructure mapped ~${infrastructure.nearestPowerInfraKm} km away.`);
      } else if (infrastructure.nearestPowerInfraKm <= 12) {
        inf += 12;
      }
    } else {
      negativeFactors.push('No substation or transmission line mapped in OSM within 15 km.');
    }

    if (infrastructure.nearestWaterBodyKm !== null && infrastructure.nearestWaterBodyKm < 0.25) {
      inf -= 15;
      negativeFactors.push(`Adjacent water body (~${infrastructure.nearestWaterBodyKm} km) requires flood setback.`);
    }

    infraScore = Math.round(clampNumber(inf, 10, 100));
  } else {
    negativeFactors.push('OpenStreetMap infrastructure screening unavailable.');
  }

  // Weighted composite scoring; unavailable components use conservative penalty (35) rather than optimistic 100
  const effectiveTerrain = terrainScore ?? 35;
  const effectiveSolarLc = lcSolar.score ?? 35;
  const effectiveWindLc = lcWind.score ?? 35;
  const effectiveInfra = infraScore ?? 40;

  let solarLandScore = Math.round(
    solarResourceScore * weights.resourceWeight +
      effectiveTerrain * weights.terrainWeight +
      effectiveSolarLc * weights.landWeight +
      effectiveInfra * weights.infrastructureWeight
  );

  let windLandScore = Math.round(
    windResourceScore * weights.resourceWeight +
      effectiveTerrain * weights.terrainWeight +
      effectiveWindLc * weights.landWeight +
      effectiveInfra * weights.infrastructureWeight
  );

  if (exclusionReasons.length > 0) {
    solarLandScore = Math.min(solarLandScore, 22);
    windLandScore = Math.min(windLandScore, 22);
  }

  const overallLandScore = Math.round(
    (effectiveTerrain * 0.35 + ((effectiveSolarLc + effectiveWindLc) / 2) * 0.45 + effectiveInfra * 0.20)
  );

  return {
    solarLandScore: clampNumber(solarLandScore, 0, 100),
    windLandScore: clampNumber(windLandScore, 0, 100),
    overallLandScore: exclusionReasons.length > 0 ? Math.min(overallLandScore, 20) : overallLandScore,
    terrainSuitabilityScore: terrainScore,
    landCoverSuitabilityScore: lcSolar.score !== null && lcWind.score !== null ? Math.round((lcSolar.score + lcWind.score) / 2) : null,
    infrastructureSuitabilityScore: infraScore,
    excluded: exclusionReasons.length > 0,
    exclusionReasons,
    positiveFactors,
    negativeFactors,
    screeningNotice:
      'Regional screening only — parcel boundaries, cadastral title, and local zoning/environmental permits require ground verification.',
    provenance: {
      status:
        terrainScore === null && lcSolar.score === null && infraScore === null
          ? 'UNAVAILABLE'
          : 'MODELLED ESTIMATE',
      source: 'Global Land Suitability Engine (DEM + ESA WorldCover/Screening + OSM)',
      retrievedAt: bundle.fetchedAt
    }
  };
}
