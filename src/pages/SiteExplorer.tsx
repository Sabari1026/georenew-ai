// src/pages/SiteExplorer.tsx — Global Quick-Launch Benchmarks + Curated 200-Site Reference Atlas
import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  X,
  Bookmark,
  Compass,
  ShieldCheck,
  Globe
} from 'lucide-react';
import { SiteAssessment, GlobalLocation } from '../types';
import {
  getAllSites,
  calculateDashboardStats,
  saveOrToggleLocation,
  isSiteSaved,
  siteToGlobalLocation
} from '../services/siteAssessmentService';
import './SiteExplorer.css';

interface SiteExplorerProps {
  onSelectLocation: (location: GlobalLocation) => void;
  onGoToMap: () => void;
  onCompareLocations: (locations: GlobalLocation[]) => void;
}

const GLOBAL_SHOWCASE_LOCATIONS: GlobalLocation[] = [
  { id: 'GL-MADURAI', name: 'Madurai', displayName: 'Madurai, Tamil Nadu, India', country: 'India', countryCode: 'IN', adminRegion: 'Tamil Nadu', latitude: 9.9252, longitude: 78.1198, source: 'Global Reference Hub' },
  { id: 'GL-DUBAI', name: 'Dubai', displayName: 'Dubai, United Arab Emirates', country: 'United Arab Emirates', countryCode: 'AE', adminRegion: 'Dubai', latitude: 25.2048, longitude: 55.2708, source: 'Global Reference Hub' },
  { id: 'GL-BERLIN', name: 'Berlin', displayName: 'Berlin, Germany', country: 'Germany', countryCode: 'DE', adminRegion: 'Berlin', latitude: 52.52, longitude: 13.405, source: 'Global Reference Hub' },
  { id: 'GL-CALIFORNIA', name: 'Mojave / California', displayName: 'Mojave, California, USA', country: 'United States', countryCode: 'US', adminRegion: 'California', latitude: 35.0525, longitude: -118.1739, source: 'Global Reference Hub' },
  { id: 'GL-TOKYO', name: 'Tokyo', displayName: 'Tokyo, Japan', country: 'Japan', countryCode: 'JP', adminRegion: 'Tokyo', latitude: 35.6762, longitude: 139.6503, source: 'Global Reference Hub' },
  { id: 'GL-SYDNEY', name: 'Sydney', displayName: 'Sydney, Australia', country: 'Australia', countryCode: 'AU', adminRegion: 'New South Wales', latitude: -33.8688, longitude: 151.2093, source: 'Global Reference Hub' },
  { id: 'GL-REYKJAVIK', name: 'Reykjavik', displayName: 'Reykjavik, Iceland', country: 'Iceland', countryCode: 'IS', adminRegion: 'Capital Region', latitude: 64.1466, longitude: -21.9426, source: 'Global Reference Hub' },
  { id: 'GL-CAPETOWN', name: 'Cape Town', displayName: 'Cape Town, South Africa', country: 'South Africa', countryCode: 'ZA', adminRegion: 'Western Cape', latitude: -33.9249, longitude: 18.4241, source: 'Global Reference Hub' }
];

export const SiteExplorer: React.FC<SiteExplorerProps> = ({
  onSelectLocation,
  onGoToMap,
  onCompareLocations
}) => {
  const allSites = useMemo(() => getAllSites(), []);
  const stats = useMemo(() => calculateDashboardStats(), []);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedRecommendation, setSelectedRecommendation] = useState('ALL');
  const [selectedConfidence, setSelectedConfidence] = useState('ALL');
  const [minLandHa, setMinLandHa] = useState(0);
  const [sortBy, setSortBy] = useState<'score' | 'generation' | 'capex' | 'payback' | 'solar' | 'wind'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [, setSavedUpdateTrigger] = useState(0);

  const uniqueStates = useMemo(() => {
    const s = new Set<string>();
    allSites.forEach((item) => s.add(item.state));
    return Array.from(s).sort();
  }, [allSites]);

  const filteredSites = useMemo(() => {
    return allSites
      .filter((item) => {
        const matchesSearch =
          searchTerm === '' ||
          item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesState = selectedState === 'ALL' || item.state === selectedState;
        const matchesRec = selectedRecommendation === 'ALL' || item.overallRecommendation === selectedRecommendation;
        const matchesConf = selectedConfidence === 'ALL' || item.dataConfidence === selectedConfidence;
        const matchesLand = item.landAreaHectares >= minLandHa;
        return matchesSearch && matchesState && matchesRec && matchesConf && matchesLand;
      })
      .sort((a, b) => {
        let valA = 0;
        let valB = 0;
        switch (sortBy) {
          case 'score':
            valA = a.solarSuitabilityScore + a.windSuitabilityScore;
            valB = b.solarSuitabilityScore + b.windSuitabilityScore;
            break;
          case 'generation':
            valA = a.totalAnnualGenerationKwh;
            valB = b.totalAnnualGenerationKwh;
            break;
          case 'capex':
            valA = a.estimatedInstallationCostInr;
            valB = b.estimatedInstallationCostInr;
            break;
          case 'payback':
            valA = a.indicativePaybackYears ?? 999;
            valB = b.indicativePaybackYears ?? 999;
            break;
          case 'solar':
            valA = a.solarSuitabilityScore;
            valB = b.solarSuitabilityScore;
            break;
          case 'wind':
            valA = a.windSuitabilityScore;
            valB = b.windSuitabilityScore;
            break;
        }
        return sortOrder === 'asc' ? valA - valB : valB - valA;
      });
  }, [allSites, searchTerm, selectedState, selectedRecommendation, selectedConfidence, minLandHa, sortBy, sortOrder]);

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedState('ALL');
    setSelectedRecommendation('ALL');
    setSelectedConfidence('ALL');
    setMinLandHa(0);
    setSortBy('score');
    setSortOrder('desc');
  };

  const handleToggleSave = (site: SiteAssessment, e: React.MouseEvent) => {
    e.stopPropagation();
    saveOrToggleLocation({
      location: siteToGlobalLocation(site),
      recommendation: site.overallRecommendation,
      solarScore: site.solarSuitabilityScore,
      windScore: site.windSuitabilityScore,
      installedCapacityKw: site.recommendedSolarCapacityKw + site.recommendedWindCapacityKw
    });
    setSavedUpdateTrigger((prev) => prev + 1);
  };

  const handleToggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedForCompare((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 4)
    );
  };

  const handleOpenGlobal = (loc: GlobalLocation) => {
    onSelectLocation(loc);
    onGoToMap();
  };

  return (
    <div className="explorer-page-container">
      {/* Global Quick-Launch Hubs */}
      <div className="ui-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={17} style={{ color: 'var(--color-primary-600)' }} />
            <h3 style={{ fontSize: 15 }}>Global Live Analysis Quick-Launch Hubs</h3>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Fetches live Open-Meteo, Copernicus DEM &amp; OSM data on selection
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {GLOBAL_SHOWCASE_LOCATIONS.map((loc) => (
            <button
              key={loc.id}
              className="btn btn-outline btn-sm"
              onClick={() => handleOpenGlobal(loc)}
            >
              <Compass size={13} />
              <span>{loc.name} ({loc.countryCode})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Curated 200-Site Reference Atlas Header */}
      <div className="explorer-dashboard-header">
        <div className="dashboard-title-row">
          <div>
            <h2>Curated Reference Site Atlas (200 Benchmark Locations)</h2>
            <p className="dashboard-sub">
              Clicking any site opens live global environmental &amp; climate analysis for its coordinates
            </p>
          </div>
          <div className="benchmark-badge">
            <ShieldCheck size={16} />
            <span>200 Reference Benchmarks</span>
          </div>
        </div>

        <div className="kpi-cards-grid">
          <div className="kpi-stat-card">
            <span className="stat-label">Reference Sites</span>
            <strong className="stat-number">{stats.totalSites}</strong>
            <span className="stat-desc">34 Indian States &amp; UTs</span>
          </div>
          <div className="kpi-stat-card kpi-solar">
            <span className="stat-label">Solar-Favorable</span>
            <strong className="stat-number">{stats.solarFavorableSites}</strong>
            <span className="stat-desc">Atlas solar benchmarks</span>
          </div>
          <div className="kpi-stat-card kpi-wind">
            <span className="stat-label">Wind-Favorable</span>
            <strong className="stat-number">{stats.windFavorableSites}</strong>
            <span className="stat-desc">Atlas wind benchmarks</span>
          </div>
          <div className="kpi-stat-card kpi-both">
            <span className="stat-label">Hybrid Zones</span>
            <strong className="stat-number">{stats.bothFavorableSites}</strong>
            <span className="stat-desc">Co-located potential</span>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="explorer-controls-panel ui-card">
        <div className="controls-row-top">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Filter reference atlas by site, district, state, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button className="clear-search-btn" onClick={() => setSearchTerm('')}>
                <X size={14} />
              </button>
            )}
          </div>

          <div className="filter-item">
            <label>Region / State</label>
            <select value={selectedState} onChange={(e) => setSelectedState(e.target.value)}>
              <option value="ALL">All ({uniqueStates.length})</option>
              {uniqueStates.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <label>Atlas Outcome</label>
            <select value={selectedRecommendation} onChange={(e) => setSelectedRecommendation(e.target.value)}>
              <option value="ALL">All Recommendations</option>
              <option value="Solar recommended">Solar recommended</option>
              <option value="Wind recommended">Wind recommended</option>
              <option value="Both technologies recommended for further assessment">Both technologies</option>
              <option value="Limited suitability">Limited suitability</option>
              <option value="Neither recommended under current assumptions">Neither recommended</option>
              <option value="Insufficient data">Insufficient data</option>
            </select>
          </div>

          <div className="filter-item">
            <label>Confidence</label>
            <select value={selectedConfidence} onChange={(e) => setSelectedConfidence(e.target.value)}>
              <option value="ALL">All Levels</option>
              <option value="High">High</option>
              <option value="Moderate">Moderate</option>
              <option value="Preliminary">Preliminary</option>
            </select>
          </div>
        </div>

        <div className="controls-row-bottom">
          <div className="sort-group">
            <span className="sort-label">Sort by:</span>
            {(['score', 'solar', 'wind', 'generation', 'payback'] as const).map((key) => (
              <button
                key={key}
                className={`sort-pill ${sortBy === key ? 'active' : ''}`}
                onClick={() => {
                  if (sortBy === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                  else {
                    setSortBy(key);
                    setSortOrder(key === 'payback' ? 'asc' : 'desc');
                  }
                }}
              >
                {key.charAt(0).toUpperCase() + key.slice(1)}{' '}
                {sortBy === key && (sortOrder === 'desc' ? '↓' : '↑')}
              </button>
            ))}
          </div>

          <div className="results-count-group">
            <span>Showing <strong>{filteredSites.length}</strong> of {allSites.length} Benchmarks</span>
            <button className="btn btn-sm btn-outline clear-filters-btn" onClick={clearAllFilters}>
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {selectedForCompare.length >= 2 && (
        <div className="floating-compare-banner">
          <span>{selectedForCompare.length} sites selected for global live comparison</span>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => {
              const locs = allSites
                .filter((s) => selectedForCompare.includes(s.id))
                .map(siteToGlobalLocation);
              onCompareLocations(locs);
            }}
          >
            Launch Global Comparison →
          </button>
        </div>
      )}

      <div className="sites-card-grid">
        {filteredSites.length === 0 ? (
          <div className="no-results-box ui-card">
            <Filter size={32} className="no-res-icon" />
            <h4>No Benchmark Sites Match Your Filter Criteria</h4>
            <button className="btn btn-primary btn-sm" onClick={clearAllFilters}>Clear All Filters</button>
          </div>
        ) : (
          filteredSites.map((site) => {
            const isSaved = isSiteSaved(site.id);
            const isCheckedForCompare = selectedForCompare.includes(site.id);
            return (
              <div
                key={site.id}
                className={`site-grid-card ui-card ${isCheckedForCompare ? 'in-compare' : ''}`}
                onClick={() => handleOpenGlobal(siteToGlobalLocation(site))}
              >
                <div className="grid-card-top">
                  <div className="site-identity">
                    <span className="site-id-tag">{site.id}</span>
                    <h3 className="site-name">{site.name}</h3>
                    <span className="site-region">{site.district}, {site.state}</span>
                  </div>
                  <button
                    className={`save-btn ${isSaved ? 'saved' : ''}`}
                    onClick={(e) => handleToggleSave(site, e)}
                    title={isSaved ? 'Remove bookmark' : 'Bookmark site'}
                  >
                    <Bookmark size={16} />
                  </button>
                </div>

                <div className="strategy-row">
                  <span className={`badge badge-rec rec-${getRecKey(site.overallRecommendation)}`}>
                    {site.overallRecommendation}
                  </span>
                  <span className="conf-tag">{site.dataConfidence}</span>
                </div>

                <div className="resource-scores-box">
                  <div className="score-col">
                    <span className="col-lbl">Atlas Solar GHI</span>
                    <strong className="col-val">{site.solarGhiKwhM2Day.toFixed(1)} kWh/m²</strong>
                  </div>
                  <div className="score-col">
                    <span className="col-lbl">Atlas Wind (100m)</span>
                    <strong className="col-val">{site.windSpeed100mMps.toFixed(1)} m/s</strong>
                  </div>
                </div>

                <div className="card-actions-row">
                  <button
                    className={`compare-check-btn ${isCheckedForCompare ? 'checked' : ''}`}
                    onClick={(e) => handleToggleCompare(site.id, e)}
                  >
                    {isCheckedForCompare ? '✓ In Compare' : '+ Compare'}
                  </button>
                  <button
                    className="btn btn-outline btn-sm view-map-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenGlobal(siteToGlobalLocation(site));
                    }}
                  >
                    <Compass size={14} />
                    <span>Analyze Live</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

function getRecKey(rec: string): string {
  if (rec.includes('Solar recommended')) return 'solar';
  if (rec.includes('Wind recommended')) return 'wind';
  if (rec.includes('Both technologies')) return 'both';
  if (rec.includes('Limited suitability')) return 'limited';
  if (rec.includes('Neither recommended')) return 'neither';
  return 'insufficient';
}
