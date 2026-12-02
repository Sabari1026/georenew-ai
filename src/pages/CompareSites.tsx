// src/pages/CompareSites.tsx — Phase 10 Global Multi-Location Comparison (2–4 Locations under Unified Assumptions)
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Plus,
  Compass,
  Loader2,
  Search,
  Globe,
  AlertCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import {
  GlobalLocation,
  GlobalEnvironmentalBundle,
  GlobalSiteAnalysis,
  CurrencyCode,
  UserPlanningConfig
} from '../types';
import { fetchGlobalEnvironmentalBundle } from '../services/globalDataService';
import { evaluateGlobalSite, buildDefaultPlanningConfig } from '../engines/globalAnalysisCoordinator';
import { searchLocationsGlobal, geocodeResultToGlobalLocation, GeocodeResult } from '../services/geocodingService';
import { CURRENCY_METADATA, formatCurrency } from '../utils/unitConversions';
import { DataStatusBadge } from '../components/DataStatusBadge';
import './CompareSites.css';

interface CompareSitesProps {
  initialLocations: GlobalLocation[];
  sharedConfig: UserPlanningConfig;
  onSelectLocation: (loc: GlobalLocation) => void;
  onGoToMap: () => void;
}

const DEFAULT_COMPARE_LOCATIONS: GlobalLocation[] = [
  {
    id: 'DEFAULT-MADURAI',
    name: 'Madurai',
    displayName: 'Madurai, Tamil Nadu, India',
    country: 'India',
    countryCode: 'IN',
    adminRegion: 'Tamil Nadu',
    latitude: 9.9252,
    longitude: 78.1198,
    source: 'Global Comparison Starter'
  },
  {
    id: 'DEFAULT-DUBAI',
    name: 'Dubai',
    displayName: 'Dubai, United Arab Emirates',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    adminRegion: 'Dubai',
    latitude: 25.2048,
    longitude: 55.2708,
    source: 'Global Comparison Starter'
  },
  {
    id: 'DEFAULT-BERLIN',
    name: 'Berlin',
    displayName: 'Berlin, Germany',
    country: 'Germany',
    countryCode: 'DE',
    adminRegion: 'Berlin',
    latitude: 52.52,
    longitude: 13.405,
    source: 'Global Comparison Starter'
  }
];

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'INR', 'GBP', 'AED', 'JPY', 'AUD'];

export const CompareSites: React.FC<CompareSitesProps> = ({
  initialLocations,
  sharedConfig,
  onSelectLocation,
  onGoToMap
}) => {
  const [locations, setLocations] = useState<GlobalLocation[]>(() => {
    if (initialLocations.length >= 2) return initialLocations.slice(0, 4);
    if (initialLocations.length === 1) {
      const alt = DEFAULT_COMPARE_LOCATIONS.find((l) => l.name !== initialLocations[0].name) || DEFAULT_COMPARE_LOCATIONS[1];
      return [initialLocations[0], alt];
    }
    return DEFAULT_COMPARE_LOCATIONS;
  });

  // Sync if caller passes new comparison batch
  useEffect(() => {
    if (initialLocations.length >= 2) {
      setLocations(initialLocations.slice(0, 4));
    }
  }, [initialLocations]);

  const [compareCurrency, setCompareCurrency] = useState<CurrencyCode>(sharedConfig.currency || 'USD');
  const [bundlesById, setBundlesById] = useState<Record<string, GlobalEnvironmentalBundle>>({});
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [errorsById, setErrorsById] = useState<Record<string, string>>({});

  // Add Location Search Picker
  const [addOpen, setAddOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const abortMapRef = useRef<Record<string, AbortController>>({});

  // Fetch missing environmental bundles whenever compared locations change
  useEffect(() => {
    locations.forEach((loc) => {
      if (bundlesById[loc.id] || loadingIds[loc.id]) return;

      const controller = new AbortController();
      abortMapRef.current[loc.id] = controller;
      setLoadingIds((prev) => ({ ...prev, [loc.id]: true }));

      fetchGlobalEnvironmentalBundle(loc, controller.signal)
        .then((bundle) => {
          if (controller.signal.aborted) return;
          setBundlesById((prev) => ({ ...prev, [loc.id]: bundle }));
        })
        .catch((err: any) => {
          if (err?.name === 'AbortError') return;
          setErrorsById((prev) => ({ ...prev, [loc.id]: err?.message || 'Failed to fetch data' }));
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoadingIds((prev) => ({ ...prev, [loc.id]: false }));
          }
        });
    });
  }, [locations, bundlesById, loadingIds]);

  // Unified evaluation under identical project & currency assumptions
  const unifiedConfig: UserPlanningConfig = useMemo(() => {
    const meta = CURRENCY_METADATA[compareCurrency];
    return {
      ...buildDefaultPlanningConfig(locations[0] || DEFAULT_COMPARE_LOCATIONS[0]),
      technology: sharedConfig.technology,
      solarPanelCount: sharedConfig.solarPanelCount,
      solarPanelWattageW: sharedConfig.solarPanelWattageW,
      solarPerformanceRatio: sharedConfig.solarPerformanceRatio,
      solarSystemLossesPercent: sharedConfig.solarSystemLossesPercent,
      windTurbineCount: sharedConfig.windTurbineCount,
      windTurbineRatedKw: sharedConfig.windTurbineRatedKw,
      windHubHeightM: sharedConfig.windHubHeightM,
      userAvailableLandHa: sharedConfig.userAvailableLandHa,
      projectLifetimeYears: sharedConfig.projectLifetimeYears,
      currency: compareCurrency,
      electricityTariffPerKwh:
        sharedConfig.currency === compareCurrency
          ? sharedConfig.electricityTariffPerKwh
          : meta.illustrativeTariffPerKwh,
      isTariffUserEdited: sharedConfig.currency === compareCurrency ? sharedConfig.isTariffUserEdited : false
    };
  }, [compareCurrency, locations, sharedConfig]);

  const analyses: { loc: GlobalLocation; analysis: GlobalSiteAnalysis | null; loading: boolean; error?: string }[] =
    useMemo(() => {
      return locations.map((loc) => {
        const bundle = bundlesById[loc.id];
        return {
          loc,
          analysis: bundle ? evaluateGlobalSite(bundle, unifiedConfig) : null,
          loading: Boolean(loadingIds[loc.id]),
          error: errorsById[loc.id]
        };
      });
    }, [locations, bundlesById, loadingIds, errorsById, unifiedConfig]);

  const handleSearchAdd = async (q: string) => {
    setSearchQuery(q);
    if (q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await searchLocationsGlobal(q);
      setSearchResults(res);
    } finally {
      setIsSearching(false);
    }
  };

  const addLocation = (item: GeocodeResult) => {
    if (locations.length >= 4) return;
    const loc = geocodeResultToGlobalLocation(item);
    if (locations.some((l) => l.id === loc.id)) return;
    setLocations((prev) => [...prev, loc]);
    setAddOpen(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  const removeLocation = (id: string) => {
    if (locations.length <= 2) return;
    abortMapRef.current[id]?.abort();
    setLocations((prev) => prev.filter((l) => l.id !== id));
  };

  const scoresChartData = analyses.map(({ loc, analysis }) => ({
    name: loc.name.length > 14 ? `${loc.name.slice(0, 14)}…` : loc.name,
    solarScore: analysis?.solar.solarScore ?? 0,
    windScore: analysis?.wind.windScore ?? 0,
    hybridScore: analysis?.decision.hybridScore ?? 0,
    landScore: analysis?.land.overallLandScore ?? 0
  }));

  const energyChartData = analyses.map(({ loc, analysis }) => ({
    name: loc.name.length > 14 ? `${loc.name.slice(0, 14)}…` : loc.name,
    annualMwh: analysis
      ? Math.round(analysis.profitability.totalAnnualGenerationKwh / 1000)
      : 0
  }));

  return (
    <div className="compare-page-container">
      <div className="compare-header">
        <div>
          <h2>Global Multi-Location Feasibility Comparison</h2>
          <p className="compare-sub">
            Compare 2–4 worldwide locations using identical system sizing, currency ({compareCurrency}), and environmental retrieval
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
              Unified Currency:
            </label>
            <select
              value={compareCurrency}
              onChange={(e) => setCompareCurrency(e.target.value as CurrencyCode)}
              style={{
                padding: '6px 10px',
                borderRadius: 6,
                border: '1px solid var(--border-medium)',
                background: 'var(--bg-surface)'
              }}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c} ({CURRENCY_METADATA[c].symbol})
                </option>
              ))}
            </select>
          </div>

          {locations.length < 4 && (
            <div className="add-site-picker">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setAddOpen(!addOpen)}
              >
                <Plus size={14} />
                <span>Add Global Location</span>
              </button>

              {addOpen && (
                <div className="picker-flyout ui-card" style={{ width: 320 }}>
                  <div className="flyout-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Globe size={13} />
                    <span>Search Any City or Coordinate</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '8px 0', border: '1px solid var(--border-medium)', borderRadius: 6, padding: '4px 8px' }}>
                    <Search size={13} />
                    <input
                      type="text"
                      placeholder="e.g. Tokyo, Sydney, Reykjavik..."
                      value={searchQuery}
                      onChange={(e) => handleSearchAdd(e.target.value)}
                      style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: 12 }}
                    />
                    {isSearching && <Loader2 size={13} className="loading-spinner" />}
                  </div>
                  <div className="picker-list">
                    {searchResults.map((item) => (
                      <div
                        key={item.id}
                        className="picker-item"
                        onClick={() => addLocation(item)}
                      >
                        <strong>{item.name}</strong>
                        <span>{[item.adminRegion, item.country].filter(Boolean).join(', ')}</span>
                      </div>
                    ))}
                    {searchQuery.trim().length < 2 && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', padding: 6 }}>
                        Type at least 2 characters to search worldwide.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Comparative Charts */}
      <div className="comparison-charts-grid">
        <div className="chart-card ui-card">
          <h4>Suitability Scores Comparison (0–100)</h4>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={scoresChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-medium)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="solarScore" name="Solar Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="windScore" name="Wind Score" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="hybridScore" name="Hybrid Score" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="landScore" name="Land Score" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card ui-card">
          <h4>Annual Estimated Generation (MWh/yr — Shared Sizing)</h4>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={energyChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-medium)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                <Bar dataKey="annualMwh" name="Annual Generation (MWh)" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Comparison Matrix */}
      <div className="matrix-table-container ui-card">
        <div className="table-responsive">
          <table className="compare-matrix-table">
            <thead>
              <tr>
                <th className="feature-col">Comparison Metric ({compareCurrency})</th>
                {analyses.map(({ loc, loading }) => (
                  <th key={loc.id} className="site-col">
                    <div className="col-header-wrap">
                      <div>
                        <span className="th-id">{loc.country}</span>
                        <h4 className="th-name">{loc.name}</h4>
                        <span className="th-sub">
                          {loc.latitude.toFixed(2)}°, {loc.longitude.toFixed(2)}°
                          {loading && ' • Loading...'}
                        </span>
                      </div>
                      {locations.length > 2 && (
                        <button
                          className="th-remove-btn"
                          onClick={() => removeLocation(loc.id)}
                          title="Remove from comparison"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="feature-title">Recommendation</td>
                {analyses.map(({ loc, analysis, loading, error }) => (
                  <td key={loc.id}>
                    {loading ? (
                      <Loader2 size={14} className="loading-spinner" />
                    ) : error ? (
                      <span style={{ color: 'var(--status-danger)', fontSize: 11 }}><AlertCircle size={12} /> {error}</span>
                    ) : analysis ? (
                      <span
                        className={`badge badge-rec ${
                          analysis.decision.recommendation === 'SOLAR'
                            ? 'rec-solar'
                            : analysis.decision.recommendation === 'WIND'
                            ? 'rec-wind'
                            : analysis.decision.recommendation === 'HYBRID'
                            ? 'rec-both'
                            : 'rec-neither'
                        }`}
                      >
                        {analysis.decision.recommendation}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Solar Irradiation (GHI)</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong>
                      {analysis?.solar.ghiKwhM2Day !== null && analysis?.solar.ghiKwhM2Day !== undefined
                        ? `${analysis.solar.ghiKwhM2Day.toFixed(2)} kWh/m²/d`
                        : 'Unavailable'}
                    </strong>
                    <span className="sub-note">Score: {analysis?.solar.solarScore ?? '—'}/100</span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Hub Wind Speed ({unifiedConfig.windHubHeightM}m)</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong>
                      {analysis?.wind.hubHeightWindSpeedMps !== null &&
                      analysis?.wind.hubHeightWindSpeedMps !== undefined
                        ? `${analysis.wind.hubHeightWindSpeedMps.toFixed(1)} m/s`
                        : 'Unavailable'}
                    </strong>
                    <span className="sub-note">Score: {analysis?.wind.windScore ?? '—'}/100</span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Elevation &amp; Slope (DEM)</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong>
                      {analysis?.bundle.elevation.elevationM !== null &&
                      analysis?.bundle.elevation.elevationM !== undefined
                        ? `${analysis.bundle.elevation.elevationM} m`
                        : 'Unavailable'}
                    </strong>
                    <span className="sub-note">
                      Slope:{' '}
                      {analysis?.bundle.elevation.slopeDegrees !== null &&
                      analysis?.bundle.elevation.slopeDegrees !== undefined
                        ? `${analysis.bundle.elevation.slopeDegrees}°`
                        : 'N/A'}
                    </span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Land Suitability / Hybrid Score</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong>{analysis ? `${analysis.land.overallLandScore}/100` : '—'}</strong>
                    <span className="sub-note">Hybrid: {analysis?.decision.hybridScore ?? '—'}/100</span>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Annual Est. Generation</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong className="text-highlight">
                      {analysis
                        ? `${(analysis.profitability.totalAnnualGenerationKwh / 1000).toLocaleString(undefined, {
                            maximumFractionDigits: 0
                          })} MWh/yr`
                        : '—'}
                    </strong>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Estimated CAPEX ({compareCurrency})</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong>
                      {analysis ? formatCurrency(analysis.profitability.totalCapex, compareCurrency) : '—'}
                    </strong>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Simple Payback Period</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    <strong>
                      {analysis?.profitability.simplePaybackYears !== null &&
                      analysis?.profitability.simplePaybackYears !== undefined
                        ? `${analysis.profitability.simplePaybackYears} years`
                        : 'N/A'}
                    </strong>
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Data Confidence &amp; Archive</td>
                {analyses.map(({ loc, analysis }) => (
                  <td key={loc.id}>
                    {analysis ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <strong>{analysis.decision.confidence}</strong>
                        <DataStatusBadge provenance={analysis.bundle.historical.provenance} compact />
                      </div>
                    ) : (
                      '—'
                    )}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="feature-title">Inspect on Map</td>
                {analyses.map(({ loc }) => (
                  <td key={loc.id}>
                    <button
                      className="btn btn-primary btn-sm inspect-btn"
                      onClick={() => {
                        onSelectLocation(loc);
                        onGoToMap();
                      }}
                    >
                      <Compass size={13} />
                      <span>Open in Map Studio</span>
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
