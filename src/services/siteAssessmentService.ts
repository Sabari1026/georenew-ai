// Site Assessment & Persistence Service: Manages curated benchmarks + global bookmarks & recent searches
import { SiteAssessment, SavedSiteItem, GlobalLocation } from '../types';
import { siteAssessmentsData } from '../data/siteAssessmentsData';
import { calculateHaversineDistanceKm } from '../data/assessmentEngine';

const SAVED_SITES_STORAGE_KEY = 'georenew_saved_sites_v2';
const LEGACY_SAVED_SITES_KEY = 'georenew_saved_sites_v1';
const RECENT_SEARCHES_STORAGE_KEY = 'georenew_recent_searches_v2';

const DEFAULT_GLOBAL_SEARCHES = [
  'Madurai, India',
  'Dubai, UAE',
  'Berlin, Germany',
  'California, USA',
  'Tokyo, Japan',
  'Sydney, Australia',
  'Reykjavik, Iceland',
  'Cape Town, South Africa'
];

export function getAllSites(): SiteAssessment[] {
  return siteAssessmentsData;
}

export function getSiteById(id: string): SiteAssessment | undefined {
  return siteAssessmentsData.find((s) => s.id === id);
}

/**
 * Converts a curated benchmark SiteAssessment into a GlobalLocation.
 */
export function siteToGlobalLocation(site: SiteAssessment): GlobalLocation {
  return {
    id: site.id,
    name: site.name,
    displayName: `${site.name}, ${site.district}, ${site.state}, ${site.country || 'India'}`,
    country: site.country || 'India',
    countryCode: 'IN',
    adminRegion: site.state,
    district: site.district,
    latitude: site.latitude,
    longitude: site.longitude,
    source: site.sourceType,
    isBenchmark: true,
    benchmarkSite: site
  };
}

/**
 * Finds a nearby curated benchmark site within 2.5 km (optional reference context).
 */
export function findMatchingPreloadedSite(lat: number, lng: number): SiteAssessment | null {
  for (const site of siteAssessmentsData) {
    const dist = calculateHaversineDistanceKm(lat, lng, site.latitude, site.longitude);
    if (dist <= 2.5) {
      return site;
    }
  }
  return null;
}

export function getSavedSites(): SavedSiteItem[] {
  try {
    const rawV2 = localStorage.getItem(SAVED_SITES_STORAGE_KEY);
    if (rawV2) {
      return JSON.parse(rawV2) as SavedSiteItem[];
    }

    // Migrate legacy v1 saved sites if present
    const rawV1 = localStorage.getItem(LEGACY_SAVED_SITES_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as Array<Partial<SavedSiteItem>>;
      const migrated: SavedSiteItem[] = legacy.map((item) => {
        const benchmark = item.id ? getSiteById(item.id) : undefined;
        return {
          id: item.id || 'UNKNOWN',
          name: item.name || benchmark?.name || 'Saved Site',
          state: item.state || benchmark?.state || '',
          country: item.country || benchmark?.country || 'India',
          latitude: item.latitude ?? benchmark?.latitude ?? 0,
          longitude: item.longitude ?? benchmark?.longitude ?? 0,
          savedAt: item.savedAt || new Date().toISOString(),
          overallRecommendation: item.overallRecommendation || 'SOLAR',
          solarScore: item.solarScore ?? 0,
          windScore: item.windScore ?? 0,
          installedCapacityKw: item.installedCapacityKw ?? 0,
          locationSnapshot: benchmark ? siteToGlobalLocation(benchmark) : undefined
        };
      });
      localStorage.setItem(SAVED_SITES_STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }

    return [];
  } catch (e) {
    console.error('Failed reading saved sites from localStorage', e);
    return [];
  }
}

export function isSiteSaved(id: string): boolean {
  const list = getSavedSites();
  return list.some((item) => item.id === id);
}

export function saveOrToggleLocation(params: {
  location: GlobalLocation;
  recommendation: string;
  solarScore: number;
  windScore: number;
  installedCapacityKw: number;
}): boolean {
  const { location, recommendation, solarScore, windScore, installedCapacityKw } = params;
  const current = getSavedSites();
  const exists = current.some((item) => item.id === location.id);

  let updated: SavedSiteItem[];
  let isNowSaved = false;

  if (exists) {
    updated = current.filter((item) => item.id !== location.id);
    isNowSaved = false;
  } else {
    const newItem: SavedSiteItem = {
      id: location.id,
      name: location.name,
      state: location.adminRegion || location.district || '',
      country: location.country,
      latitude: location.latitude,
      longitude: location.longitude,
      savedAt: new Date().toISOString(),
      overallRecommendation: recommendation,
      solarScore,
      windScore,
      installedCapacityKw,
      locationSnapshot: location
    };
    updated = [newItem, ...current];
    isNowSaved = true;
  }

  try {
    localStorage.setItem(SAVED_SITES_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error('Failed saving site to localStorage', e);
  }

  return isNowSaved;
}

export function removeSavedSiteById(id: string): SavedSiteItem[] {
  const updated = getSavedSites().filter((s) => s.id !== id);
  try {
    localStorage.setItem(SAVED_SITES_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
  return updated;
}

export function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_GLOBAL_SEARCHES;
  } catch {
    return DEFAULT_GLOBAL_SEARCHES;
  }
}

export function addRecentSearch(query: string) {
  const clean = query.trim();
  if (!clean) return;
  const current = getRecentSearches();
  const filtered = current.filter((item) => item.toLowerCase() !== clean.toLowerCase());
  const updated = [clean, ...filtered].slice(0, 10);
  try {
    localStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export interface DashboardStats {
  totalSites: number;
  solarFavorableSites: number;
  windFavorableSites: number;
  bothFavorableSites: number;
  limitedSuitabilitySites: number;
  insufficientDataSites: number;
  neitherRecommendedSites: number;
  totalPotentialGwh: number;
  totalEstimatedCapexCrInr: number;
  topStates: { state: string; count: number }[];
}

export function calculateDashboardStats(): DashboardStats {
  const sites = getAllSites();

  let solarFavorable = 0;
  let windFavorable = 0;
  let bothFavorable = 0;
  let limited = 0;
  let insufficient = 0;
  let neither = 0;
  let totalKwh = 0;
  let totalCapexInr = 0;

  const stateCounts: Record<string, number> = {};

  for (const s of sites) {
    totalKwh += s.totalAnnualGenerationKwh;
    totalCapexInr += s.estimatedInstallationCostInr;
    stateCounts[s.state] = (stateCounts[s.state] || 0) + 1;

    switch (s.overallRecommendation) {
      case 'Solar recommended':
        solarFavorable++;
        break;
      case 'Wind recommended':
        windFavorable++;
        break;
      case 'Both technologies recommended for further assessment':
        bothFavorable++;
        break;
      case 'Limited suitability':
        limited++;
        break;
      case 'Insufficient data':
        insufficient++;
        break;
      case 'Neither recommended under current assumptions':
        neither++;
        break;
    }
  }

  const topStates = Object.entries(stateCounts)
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    totalSites: sites.length,
    solarFavorableSites: solarFavorable,
    windFavorableSites: windFavorable,
    bothFavorableSites: bothFavorable,
    limitedSuitabilitySites: limited,
    insufficientDataSites: insufficient,
    neitherRecommendedSites: neither,
    totalPotentialGwh: Math.round(totalKwh / 1000000),
    totalEstimatedCapexCrInr: Math.round(totalCapexInr / 10000000),
    topStates
  };
}
