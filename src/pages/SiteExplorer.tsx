// src/pages/SiteExplorer.tsx
import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  X,
  MapPin,
  Sun,
  Wind,
  Layers,
  BarChart3,
  Bookmark,
  ArrowUpDown,
  Compass,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';
import { SiteAssessment } from '../types';
import { getAllSites, calculateDashboardStats, toggleSaveSite, isSiteSaved } from '../services/siteAssessmentService';
import './SiteExplorer.css';

interface SiteExplorerProps {
  onSelectSite: (site: SiteAssessment) => void;
  onGoToMap: () => void;
  onCompareSites: (siteIds: string[]) => void;
}

export const SiteExplorer: React.FC<SiteExplorerProps> = ({
  onSelectSite,
  onGoToMap,
  onCompareSites
}) => {
  const allSites = useMemo(() => getAllSites(), []);
  const stats = useMemo(() => calculateDashboardStats(), []);

  // Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedState, setSelectedState] = useState('ALL');
  const [selectedRecommendation, setSelectedRecommendation] = useState('ALL');
  const [selectedConfidence, setSelectedConfidence] = useState('ALL');
  const [minLandHa, setMinLandHa] = useState(0);
  const [sortBy, setSortBy] = useState<'score' | 'generation' | 'capex' | 'payback' | 'solar' | 'wind'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [savedUpdateTrigger, setSavedUpdateTrigger] = useState(0);

  // Extract unique states for dropdown
  const uniqueStates = useMemo(() => {
    const s = new Set<string>();
    allSites.forEach((item) => s.add(item.state));
    return Array.from(s).sort();
  }, [allSites]);

  // Apply filtering and sorting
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

        const matchesRec =
          selectedRecommendation === 'ALL' || item.overallRecommendation === selectedRecommendation;

        const matchesConf =
          selectedConfidence === 'ALL' || item.dataConfidence === selectedConfidence;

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
  }, [
    allSites,
    searchTerm,
    selectedState,
    selectedRecommendation,
    selectedConfidence,
    minLandHa,
    sortBy,
    sortOrder
  ]);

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
    toggleSaveSite(site);
    setSavedUpdateTrigger((prev) => prev + 1);
  };

  const handleToggleCompare = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedForCompare((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 4)
    );
  };

  const handleOpenSite = (site: SiteAssessment) => {
    onSelectSite(site);
    onGoToMap();
  };

  return (
    <div className="explorer-page-container">
      {/* 1. Dynamic Dashboard KPI Summary Header */}
      <div className="explorer-dashboard-header">
        <div className="dashboard-title-row">
          <div>
            <h2>Pan-India Renewable Energy Site Explorer</h2>
            <p className="dashboard-sub">
              Deterministic portfolio analysis across 200 validated geospatial benchmark locations
            </p>
          </div>
          <div className="benchmark-badge">
            <ShieldCheck size={16} />
            <span>200 Benchmark Atlas Active</span>
          </div>
        </div>

        <div className="kpi-cards-grid">
          <div className="kpi-stat-card">
            <span className="stat-label">Total Validated Sites</span>
            <strong className="stat-number">{stats.totalSites}</strong>
            <span className="stat-desc">Spanning 34 Indian States & UTs</span>
          </div>

          <div className="kpi-stat-card kpi-solar">
            <span className="stat-label">Solar-Favorable Sites</span>
            <strong className="stat-number">{stats.solarFavorableSites}</strong>
            <span className="stat-desc">Daily GHI &gt; 5.2 kWh/m²</span>
          </div>

          <div className="kpi-stat-card kpi-wind">
            <span className="stat-label">Wind-Favorable Sites</span>
            <strong className="stat-number">{stats.windFavorableSites}</strong>
            <span className="stat-desc">100m Hub Speed &gt; 6.5 m/s</span>
          </div>

          <div className="kpi-stat-card kpi-both">
            <span className="stat-label">Hybrid Solar+Wind Sites</span>
            <strong className="stat-number">{stats.bothFavorableSites}</strong>
            <span className="stat-desc">Co-located generation zones</span>
          </div>

          <div className="kpi-stat-card kpi-generation">
            <span className="stat-label">Total Portfolio Potential</span>
            <strong className="stat-number">{stats.totalPotentialGwh.toLocaleString()} GWh</strong>
            <span className="stat-desc">Estimated Annual Energy</span>
          </div>

          <div className="kpi-stat-card kpi-capex">
            <span className="stat-label">Estimated Capex Scale</span>
            <strong className="stat-number">₹{stats.totalEstimatedCapexCrInr.toLocaleString()} Cr</strong>
            <span className="stat-desc">Utility-scale capital deployment</span>
          </div>
        </div>
      </div>

      {/* 2. Advanced Filters & Search Bar */}
      <div className="explorer-controls-panel ui-card">
        <div className="controls-row-top">
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search by site name, district, state, or ID..."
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
            <label>State / Region</label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
            >
              <option value="ALL">All States ({uniqueStates.length})</option>
              {uniqueStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-item">
            <label>Strategy Outcome</label>
            <select
              value={selectedRecommendation}
              onChange={(e) => setSelectedRecommendation(e.target.value)}
            >
              <option value="ALL">All Recommendations</option>
              <option value="Solar recommended">Solar recommended</option>
              <option value="Wind recommended">Wind recommended</option>
              <option value="Both technologies recommended for further assessment">
                Both technologies recommended
              </option>
              <option value="Limited suitability">Limited suitability</option>
              <option value="Neither recommended under current assumptions">
                Neither recommended
              </option>
              <option value="Insufficient data">Insufficient data</option>
            </select>
          </div>

          <div className="filter-item">
            <label>Confidence</label>
            <select
              value={selectedConfidence}
              onChange={(e) => setSelectedConfidence(e.target.value)}
            >
              <option value="ALL">All Levels</option>
              <option value="High">High Confidence</option>
              <option value="Moderate">Moderate Confidence</option>
              <option value="Preliminary">Preliminary / Remote</option>
            </select>
          </div>
        </div>

        <div className="controls-row-bottom">
          <div className="sort-group">
            <span className="sort-label">Sort by:</span>
            <button
              className={`sort-pill ${sortBy === 'score' ? 'active' : ''}`}
              onClick={() => {
                if (sortBy === 'score') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else { setSortBy('score'); setSortOrder('desc'); }
              }}
            >
              Suitability Score {sortBy === 'score' && (sortOrder === 'desc' ? '↓' : '↑')}
            </button>

            <button
              className={`sort-pill ${sortBy === 'solar' ? 'active' : ''}`}
              onClick={() => {
                if (sortBy === 'solar') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else { setSortBy('solar'); setSortOrder('desc'); }
              }}
            >
              Solar GHI {sortBy === 'solar' && (sortOrder === 'desc' ? '↓' : '↑')}
            </button>

            <button
              className={`sort-pill ${sortBy === 'wind' ? 'active' : ''}`}
              onClick={() => {
                if (sortBy === 'wind') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else { setSortBy('wind'); setSortOrder('desc'); }
              }}
            >
              Wind Speed {sortBy === 'wind' && (sortOrder === 'desc' ? '↓' : '↑')}
            </button>

            <button
              className={`sort-pill ${sortBy === 'generation' ? 'active' : ''}`}
              onClick={() => {
                if (sortBy === 'generation') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else { setSortBy('generation'); setSortOrder('desc'); }
              }}
            >
              Energy Output {sortBy === 'generation' && (sortOrder === 'desc' ? '↓' : '↑')}
            </button>

            <button
              className={`sort-pill ${sortBy === 'payback' ? 'active' : ''}`}
              onClick={() => {
                if (sortBy === 'payback') setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                else { setSortBy('payback'); setSortOrder('asc'); }
              }}
            >
              Payback Period {sortBy === 'payback' && (sortOrder === 'desc' ? '↓' : '↑')}
            </button>
          </div>

          <div className="results-count-group">
            <span>
              Showing <strong>{filteredSites.length}</strong> of 200 Sites
            </span>
            <button className="btn btn-sm btn-outline clear-filters-btn" onClick={clearAllFilters}>
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* 3. Batch Compare Floating Action Bar */}
      {selectedForCompare.length >= 2 && (
        <div className="floating-compare-banner">
          <span>{selectedForCompare.length} sites selected for comparative benchmarking</span>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onCompareSites(selectedForCompare)}
          >
            Launch Head-to-Head Comparison →
          </button>
        </div>
      )}

      {/* 4. Sites Grid */}
      <div className="sites-card-grid">
        {filteredSites.length === 0 ? (
          <div className="no-results-box ui-card">
            <Filter size={32} className="no-res-icon" />
            <h4>No Benchmark Sites Match Your Filter Criteria</h4>
            <p>Try clearing your state, outcome, or search keyword filters to view all 200 locations.</p>
            <button className="btn btn-primary btn-sm" onClick={clearAllFilters}>
              Clear All Filters
            </button>
          </div>
        ) : (
          filteredSites.map((site) => {
            const isSaved = isSiteSaved(site.id);
            const isCheckedForCompare = selectedForCompare.includes(site.id);

            return (
              <div
                key={site.id}
                className={`site-grid-card ui-card ${isCheckedForCompare ? 'in-compare' : ''}`}
                onClick={() => handleOpenSite(site)}
              >
                <div className="grid-card-top">
                  <div className="site-identity">
                    <span className="site-id-tag">{site.id}</span>
                    <h3 className="site-name">{site.name}</h3>
                    <span className="site-region">
                      {site.district}, {site.state}
                    </span>
                  </div>

                  <button
                    className={`save-btn ${isSaved ? 'saved' : ''}`}
                    onClick={(e) => handleToggleSave(site, e)}
                    title={isSaved ? 'Remove from saved' : 'Save site'}
                  >
                    <Bookmark size={16} />
                  </button>
                </div>

                <div className="strategy-row">
                  <span className={`badge badge-rec rec-${getRecKey(site.overallRecommendation)}`}>
                    {site.overallRecommendation}
                  </span>
                  <span className="conf-tag">{site.dataConfidence} Confidence</span>
                </div>

                <div className="resource-scores-box">
                  <div className="score-col">
                    <span className="col-lbl">Solar GHI</span>
                    <strong className="col-val">{site.solarGhiKwhM2Day.toFixed(1)} kWh/m²</strong>
                    <div className="mini-score-bar">
                      <div
                        className="score-fill solar-fill"
                        style={{ width: `${site.solarSuitabilityScore}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="score-col">
                    <span className="col-lbl">Wind (100m)</span>
                    <strong className="col-val">{site.windSpeed100mMps.toFixed(1)} m/s</strong>
                    <div className="mini-score-bar">
                      <div
                        className="score-fill wind-fill"
                        style={{ width: `${site.windSuitabilityScore}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="metrics-specs-row">
                  <div>
                    <span className="spec-lbl">Available Area</span>
                    <strong className="spec-val">{site.landAreaHectares} ha</strong>
                  </div>
                  <div>
                    <span className="spec-lbl">Est. Annual Gen</span>
                    <strong className="spec-val">
                      {(site.totalAnnualGenerationKwh / 1000000).toFixed(1)} GWh
                    </strong>
                  </div>
                  <div>
                    <span className="spec-lbl">Payback Period</span>
                    <strong className="spec-val">
                      {site.indicativePaybackYears !== null
                        ? `${site.indicativePaybackYears} yrs`
                        : 'N/A'}
                    </strong>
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
                      handleOpenSite(site);
                    }}
                  >
                    <Compass size={14} />
                    <span>View on Map</span>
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
