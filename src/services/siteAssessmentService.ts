// Site Assessment Service: Manages 200 site records, localStorage saved sites, and stats
import { SiteAssessment, SavedSiteItem } from '../types';
import { siteAssessmentsData } from '../data/siteAssessmentsData';
import { calculateHaversineDistanceKm } from '../data/assessmentEngine';

const SAVED_SITES_STORAGE_KEY = 'georenew_saved_sites_v1';
const RECENT_SEARCHES_STORAGE_KEY = 'georenew_recent_searches_v1';

export function getAllSites(): SiteAssessment[] {
  return siteAssessmentsData;
}

export function getSiteById(id: string): SiteAssessment | undefined {
  return siteAssessmentsData.find((s) => s.id === id);
}

/**
 * Finds exact matching preloaded site if within 2.5 km, else returns null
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
    const raw = localStorage.getItem(SAVED_SITES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed reading saved sites from localStorage', e);
    return [];
  }
}

export function isSiteSaved(id: string): boolean {
  const list = getSavedSites();
  return list.some((item) => item.id === id);
}

export function toggleSaveSite(site: SiteAssessment): boolean {
  const current = getSavedSites();
  const exists = current.some((item) => item.id === site.id);

  let updated: SavedSiteItem[];
  let isNowSaved = false;

  if (exists) {
    updated = current.filter((item) => item.id !== site.id);
    isNowSaved = false;
  } else {
    const newItem: SavedSiteItem = {
      id: site.id,
      name: site.name,
      state: site.state,
      savedAt: new Date().toISOString(),
      overallRecommendation: site.overallRecommendation,
      solarScore: site.solarSuitabilityScore,
      windScore: site.windSuitabilityScore,
      installedCapacityKw: site.recommendedSolarCapacityKw + site.recommendedWindCapacityKw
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

export function getRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : ['Madurai', 'Bhadla', 'Khavda', 'Pavagada', 'Muppandal'];
  } catch {
    return ['Madurai', 'Bhadla', 'Khavda', 'Pavagada', 'Muppandal'];
  }
}

export function addRecentSearch(query: string) {
  const clean = query.trim();
  if (!clean) return;
  const current = getRecentSearches();
  const filtered = current.filter((item) => item.toLowerCase() !== clean.toLowerCase());
  const updated = [clean, ...filtered].slice(0, 8);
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
