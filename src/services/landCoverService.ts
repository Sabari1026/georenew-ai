// Global Land-Cover Service: Supports ESA WorldCover 11 classes via Terrascope WMS GetFeatureInfo + transparent fallback
import {
  EsaWorldCoverClass,
  LandCoverData,
  ElevationTerrainData,
  OsmInfrastructureData
} from '../types';
import {
  deduplicateInFlight,
  fetchJsonWithRetry,
  getCachedEntry,
  setCachedEntry
} from '../utils/locationCache';

const LANDCOVER_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const ESA_WORLDCOVER_CLASSES: Record<number, EsaWorldCoverClass> = {
  10: 'Tree cover',
  20: 'Shrubland',
  30: 'Grassland',
  40: 'Cropland',
  50: 'Built-up',
  60: 'Bare or sparse vegetation',
  70: 'Snow and ice',
  80: 'Permanent water',
  90: 'Herbaceous wetland',
  95: 'Mangroves',
  100: 'Moss and lichen'
};

interface TerrascopeFeatureInfoResponse {
  features?: Array<{
    properties?: {
      PALETTE_INDEX?: number;
      GRAY_INDEX?: number;
      value?: number;
    };
  }>;
}

/**
 * Attempts to sample ESA WorldCover 2021 pixel class via Terrascope WMS GetFeatureInfo.
 * If Terrascope WMS is blocked by CORS or unavailable, falls back transparently to coarse DEM/OSM screening
 * (never falsely claiming 10m ESA WorldCover precision) or marks Land Cover as UNAVAILABLE.
 */
export async function fetchLandCover(
  latitude: number,
  longitude: number,
  elevation: ElevationTerrainData,
  infrastructure: OsmInfrastructureData,
  signal?: AbortSignal
): Promise<LandCoverData> {
  const cacheKey = `landcover_${latitude.toFixed(3)}_${longitude.toFixed(3)}`;
  const cached = await getCachedEntry<LandCoverData>(cacheKey, false);
  if (cached) {
    return {
      ...cached.value,
      provenance: { ...cached.value.provenance, cached: true }
    };
  }

  return deduplicateInFlight(cacheKey, async () => {
    // 1. Try Terrascope ESA WorldCover 2021 WMS GetFeatureInfo
    const delta = 0.002;
    const bbox = `${(longitude - delta).toFixed(5)},${(latitude - delta).toFixed(5)},${(
      longitude + delta
    ).toFixed(5)},${(latitude + delta).toFixed(5)}`;
    const wmsUrl =
      `https://services.terrascope.be/wms/v2?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetFeatureInfo` +
      `&LAYERS=WORLDCOVER_2021_MAP&QUERY_LAYERS=WORLDCOVER_2021_MAP&STYLES=` +
      `&BBOX=${bbox}&SRS=EPSG:4326&WIDTH=101&HEIGHT=101&X=50&Y=50&INFO_FORMAT=application/json`;

    try {
      const json = await fetchJsonWithRetry<TerrascopeFeatureInfoResponse>(wmsUrl, {
        timeoutMs: 5000,
        retries: 0,
        signal
      });
      const props = json?.features?.[0]?.properties;
      const code = props?.PALETTE_INDEX ?? props?.GRAY_INDEX ?? props?.value;

      if (typeof code === 'number' && ESA_WORLDCOVER_CLASSES[code]) {
        const cls = ESA_WORLDCOVER_CLASSES[code];
        const result: LandCoverData = {
          primaryClass: cls,
          classCode: code,
          precisionNote: 'ESA WorldCover 2021 10m raster sampled at coordinate via Terrascope WMS.',
          isProtectedArea: null,
          exclusionReason:
            cls === 'Permanent water'
              ? 'Permanent water body / offshore location unsuitable for ground-mounted solar or onshore wind.'
              : cls === 'Snow and ice'
              ? 'Permanent snow/ice terrain imposes severe structural and resource constraints.'
              : cls === 'Mangroves' || cls === 'Herbaceous wetland'
              ? 'Ecologically sensitive wetland/mangrove ecosystem.'
              : null,
          provenance: {
            status: 'MODELLED ESTIMATE',
            source: 'ESA WorldCover 2021 (Terrascope WMS)',
            retrievedAt: new Date().toISOString(),
            cached: false,
            note: '10m land-cover classification at point; parcel boundary verification still required.'
          }
        };
        await setCachedEntry(cacheKey, result, LANDCOVER_CACHE_TTL_MS);
        return result;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' && signal?.aborted) throw err;
    }

    // 2. Transparent screening inference when WMS GetFeatureInfo is unavailable/CORS-blocked
    // Explicitly avoids claiming 10m ESA WorldCover precision
    if (elevation.isLikelyWaterOrOcean) {
      return {
        primaryClass: 'Permanent water',
        classCode: 80,
        precisionNote: 'Inferred from Copernicus DEM elevation <= 0 m across local stencil (not 10m ESA pixel).',
        isProtectedArea: null,
        exclusionReason: 'DEM indicates water/offshore surface (elevation <= 0 m).',
        provenance: {
          status: 'MODELLED ESTIMATE',
          source: 'Copernicus DEM Water Screening (WMS unavailable)',
          retrievedAt: new Date().toISOString(),
          note: 'ESA WorldCover point query unavailable in browser; water inferred from DEM.'
        }
      };
    }

    if (Math.abs(latitude) > 72 && elevation.elevationM !== null && elevation.elevationM > 300) {
      return {
        primaryClass: 'Snow and ice',
        classCode: 70,
        precisionNote: 'Coarse polar/high-latitude screening heuristic (not 10m ESA WorldCover).',
        isProtectedArea: null,
        exclusionReason: 'Extreme polar latitude likely snow/ice covered.',
        provenance: {
          status: 'MODELLED ESTIMATE',
          source: 'Latitude & DEM Screening (ESA pixel query unavailable)',
          retrievedAt: new Date().toISOString()
        }
      };
    }

    if (
      infrastructure.provenance.status !== 'UNAVAILABLE' &&
      infrastructure.nearestSettlementKm !== null &&
      infrastructure.nearestSettlementKm < 0.8 &&
      infrastructure.roadCount > 12
    ) {
      return {
        primaryClass: 'Built-up',
        classCode: 50,
        precisionNote: 'Coarse OSM settlement/road density screening (not 10m ESA WorldCover precision).',
        isProtectedArea: null,
        exclusionReason: 'Dense urban/built-up OSM footprint limits utility-scale ground siting.',
        provenance: {
          status: 'MODELLED ESTIMATE',
          source: 'OpenStreetMap Density Screening (ESA pixel query unavailable)',
          retrievedAt: new Date().toISOString()
        }
      };
    }

    // 3. Do NOT fabricate land cover when no verified pixel data is available
    return {
      primaryClass: 'Unavailable',
      classCode: null,
      precisionNote:
        'Point-level ESA WorldCover query was unavailable from browser; toggle the ESA WorldCover map overlay or verify with field survey.',
      isProtectedArea: null,
      exclusionReason: null,
      provenance: {
        status: 'UNAVAILABLE',
        source: 'ESA WorldCover Point Query',
        retrievedAt: null,
        note: 'Land-cover classification unavailable; excluded from positive land assumptions.'
      }
    };
  });
}
