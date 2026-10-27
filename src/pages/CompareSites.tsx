// src/pages/CompareSites.tsx
import React, { useState, useMemo } from 'react';
import {
  BarChart2,
  X,
  Plus,
  Sun,
  Wind,
  Layers,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Compass,
  ArrowRight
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
import { SiteAssessment } from '../types';
import { getAllSites, getSiteById } from '../services/siteAssessmentService';
import './CompareSites.css';

interface CompareSitesProps {
  initialSiteIds: string[];
  onSelectSite: (site: SiteAssessment) => void;
  onGoToMap: () => void;
}

export const CompareSites: React.FC<CompareSitesProps> = ({
  initialSiteIds,
  onSelectSite,
  onGoToMap
}) => {
  const allSites = useMemo(() => getAllSites(), []);

  // Default to 2 top benchmark sites if none passed
  const [comparedIds, setComparedIds] = useState<string[]>(() => {
    if (initialSiteIds && initialSiteIds.length >= 2) return initialSiteIds.slice(0, 4);
    if (initialSiteIds && initialSiteIds.length === 1) {
      // Find a contrasting site
      const alt = allSites.find((s) => s.id !== initialSiteIds[0]);
      return [initialSiteIds[0], alt ? alt.id : 'IN-SITE-002'];
    }
    return ['IN-SITE-011', 'IN-SITE-001']; // Bhadla Solar vs Muppandal Wind
  });

  const [addSelectorOpen, setAddSelectorOpen] = useState(false);

  const comparedSites: SiteAssessment[] = useMemo(() => {
    return comparedIds
      .map((id) => getSiteById(id))
      .filter((s): s is SiteAssessment => s !== undefined);
  }, [comparedIds]);

  const removeSite = (id: string) => {
    if (comparedIds.length <= 2) {
      alert('A minimum of two sites is required for head-to-head comparison.');
      return;
    }
    setComparedIds((prev) => prev.filter((item) => item !== id));
  };

  const addSite = (id: string) => {
    if (comparedIds.includes(id)) return;
    if (comparedIds.length >= 4) {
      alert('You can compare up to 4 sites simultaneously.');
      return;
    }
    setComparedIds((prev) => [...prev, id]);
    setAddSelectorOpen(false);
  };

  // Prepare Comparative Chart Data
  const resourceChartData = comparedSites.map((s) => ({
    name: s.name.length > 14 ? s.name.slice(0, 14) + '...' : s.name,
    solarScore: s.solarSuitabilityScore,
    windScore: s.windSuitabilityScore,
    landScore: s.landSuitabilityScore
  }));

  const energyFinancialChartData = comparedSites.map((s) => ({
    name: s.name.length > 14 ? s.name.slice(0, 14) + '...' : s.name,
    annualGwh: Number((s.totalAnnualGenerationKwh / 1000000).toFixed(1)),
    capexCr: Number((s.estimatedInstallationCostInr / 10000000).toFixed(1))
  }));

  return (
    <div className="compare-page-container">
      <div className="compare-header">
        <div>
          <h2>Multi-Site Comparative Feasibility Benchmarking</h2>
          <p className="compare-sub">
            Evaluate cross-regional resource suitability, land sizing, electricity yield, and capital efficiency
          </p>
        </div>

        {comparedIds.length < 4 && (
          <div className="add-site-picker">
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setAddSelectorOpen(!addSelectorOpen)}
            >
              <Plus size={14} />
              <span>Add Comparison Site</span>
            </button>

            {addSelectorOpen && (
              <div className="picker-flyout ui-card">
                <div className="flyout-title">Select from 200 Benchmarks</div>
                <div className="picker-list">
                  {allSites
                    .filter((s) => !comparedIds.includes(s.id))
                    .slice(0, 15)
                    .map((s) => (
                      <div
                        key={s.id}
                        className="picker-item"
                        onClick={() => addSite(s.id)}
                      >
                        <strong>{s.name}</strong>
                        <span>
                          {s.state} • {s.overallRecommendation}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Comparative Charts Section */}
      <div className="comparison-charts-grid">
        <div className="chart-card ui-card">
          <h4>Suitability Scores Comparison (0–100 Scale)</h4>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={resourceChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-medium)',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="solarScore" name="Solar Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="windScore" name="Wind Score" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="landScore" name="Land Score" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card ui-card">
          <h4>Generation Potential (GWh/yr) vs Capex (₹ Cr)</h4>
          <div className="chart-wrapper">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={energyFinancialChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-medium)',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="annualGwh" name="Annual Output (GWh)" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                <Bar dataKey="capexCr" name="Capex (₹ Cr)" fill="#065f46" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Side-by-Side Detailed Specification Matrix */}
      <div className="matrix-table-container ui-card">
        <div className="table-responsive">
          <table className="compare-matrix-table">
            <thead>
              <tr>
                <th className="feature-col">Comparative Metric</th>
                {comparedSites.map((site) => (
                  <th key={site.id} className="site-col">
                    <div className="col-header-wrap">
                      <div>
                        <span className="th-id">{site.id}</span>
                        <h4 className="th-name">{site.name}</h4>
                        <span className="th-sub">{site.district}, {site.state}</span>
                      </div>
                      <button
                        className="th-remove-btn"
                        onClick={() => removeSite(site.id)}
                        title="Remove from comparison"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Overall Strategy */}
              <tr>
                <td className="feature-title">Strategy Recommendation</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <span className="badge badge-rec rec-both">{s.overallRecommendation}</span>
                  </td>
                ))}
              </tr>

              {/* Solar GHI */}
              <tr>
                <td className="feature-title">Daily Solar GHI (kWh/m²/day)</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong>{s.solarGhiKwhM2Day.toFixed(1)} kWh/m²</strong>
                    <span className="sub-note">Score: {s.solarSuitabilityScore}/100</span>
                  </td>
                ))}
              </tr>

              {/* Wind Speed */}
              <tr>
                <td className="feature-title">Hub Wind Speed (100m hub height)</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong>{s.windSpeed100mMps.toFixed(1)} m/s</strong>
                    <span className="sub-note">Score: {s.windSuitabilityScore}/100</span>
                  </td>
                ))}
              </tr>

              {/* Land Footprint */}
              <tr>
                <td className="feature-title">Indicative Available Area</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong>{s.landAreaHectares} ha</strong>
                    <span className="sub-note">{s.slopeCategory.replace('-', ' ')}</span>
                  </td>
                ))}
              </tr>

              {/* Recommended Capacity */}
              <tr>
                <td className="feature-title">Recommended Capacity</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong>
                      {s.recommendedSolarCapacityKw > 0
                        ? `${(s.recommendedSolarCapacityKw / 1000).toFixed(0)} MW Solar `
                        : ''}
                      {s.recommendedWindCapacityKw > 0
                        ? `${(s.recommendedWindCapacityKw / 1000).toFixed(0)} MW Wind`
                        : ''}
                      {s.recommendedSolarCapacityKw === 0 && s.recommendedWindCapacityKw === 0
                        ? '0 kW (Constrained)'
                        : ''}
                    </strong>
                  </td>
                ))}
              </tr>

              {/* Annual Generation */}
              <tr>
                <td className="feature-title">Est. Annual Generation</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong className="text-highlight">
                      {(s.totalAnnualGenerationKwh / 1000000).toFixed(1)} GWh/year
                    </strong>
                  </td>
                ))}
              </tr>

              {/* Capex */}
              <tr>
                <td className="feature-title">Estimated Capital Outlay (Capex)</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong>
                      ₹{(s.estimatedInstallationCostInr / 10000000).toFixed(2)} Crores
                    </strong>
                  </td>
                ))}
              </tr>

              {/* Annual Cash Flow */}
              <tr>
                <td className="feature-title">Annual Operating Cash Flow</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong className="text-green">
                      ₹{(s.estimatedAnnualOperatingCashFlowInr / 10000000).toFixed(2)} Cr/yr
                    </strong>
                  </td>
                ))}
              </tr>

              {/* Payback Period */}
              <tr>
                <td className="feature-title">Indicative Payback Period</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <strong>
                      {s.indicativePaybackYears !== null ? `${s.indicativePaybackYears} years` : 'N/A'}
                    </strong>
                  </td>
                ))}
              </tr>

              {/* Grid Proximity */}
              <tr>
                <td className="feature-title">Grid Interconnection Distance</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <span>~{s.gridDistanceKm} km</span>
                  </td>
                ))}
              </tr>

              {/* Action Buttons */}
              <tr>
                <td className="feature-title">Inspect on Map</td>
                {comparedSites.map((s) => (
                  <td key={s.id}>
                    <button
                      className="btn btn-primary btn-sm inspect-btn"
                      onClick={() => {
                        onSelectSite(s);
                        onGoToMap();
                      }}
                    >
                      <Compass size={13} />
                      <span>Focus on Map Studio</span>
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
