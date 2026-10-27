// src/pages/PrintReport.tsx
import React from 'react';
import {
  Printer,
  X,
  ShieldCheck,
  Sun,
  Wind,
  Layers,
  MapPin,
  Calendar,
  AlertTriangle
} from 'lucide-react';
import { SiteAssessment, UserPlanningConfig, CalculationResult, WeatherData } from '../types';
import './PrintReport.css';

interface PrintReportProps {
  site: SiteAssessment;
  config: UserPlanningConfig;
  calculation: CalculationResult;
  weather: WeatherData | null;
  onClose: () => void;
}

export const PrintReport: React.FC<PrintReportProps> = ({
  site,
  config,
  calculation,
  weather,
  onClose
}) => {
  const handlePrint = () => {
    window.print();
  };

  const today = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="print-report-modal-overlay">
      <div className="print-report-modal-container">
        {/* Top Action Bar (hidden in print) */}
        <div className="print-modal-header no-print">
          <div className="header-info">
            <span className="badge badge-live">Print Ready Dossier</span>
            <strong>Investment Feasibility Summary — {site.name}</strong>
          </div>
          <div className="action-buttons">
            <button className="btn btn-primary btn-sm" onClick={handlePrint}>
              <Printer size={15} />
              <span>Print / Save as PDF</span>
            </button>
            <button className="btn btn-outline btn-sm" onClick={onClose}>
              <X size={15} />
              <span>Close Dossier</span>
            </button>
          </div>
        </div>

        {/* Printable Document Paper */}
        <div className="printable-report-sheet">
          {/* Header */}
          <div className="doc-header">
            <div className="brand-header-left">
              <h1>GeoRenew AI</h1>
              <span className="doc-subtitle">
                Intelligent Renewable Energy Site Assessment & Profitability Report
              </span>
            </div>
            <div className="brand-header-right">
              <span className="doc-id">REF: {site.id}</span>
              <span className="doc-date">Generated: {today}</span>
            </div>
          </div>

          <div className="doc-divider"></div>

          {/* Section 1: Site Location & Geographic Coordinates */}
          <div className="doc-section">
            <h2 className="section-title">1. Location Identification & Geospatial Telemetry</h2>
            <table className="doc-data-table">
              <tbody>
                <tr>
                  <th>Site Name</th>
                  <td>{site.name}</td>
                  <th>District / State</th>
                  <td>{site.district}, {site.state}</td>
                </tr>
                <tr>
                  <th>Geographic Coordinates</th>
                  <td>{site.latitude.toFixed(4)}°N, {site.longitude.toFixed(4)}°E</td>
                  <th>Elevation (MSL)</th>
                  <td>{site.elevationM} meters</td>
                </tr>
                <tr>
                  <th>Site Classification</th>
                  <td>{site.siteType.replace('-', ' ').toUpperCase()}</td>
                  <th>Data Confidence Level</th>
                  <td>{site.dataConfidence} (Source: {site.sourceType})</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 2: Executive Feasibility Determination */}
          <div className="doc-section">
            <h2 className="section-title">2. Executive Feasibility Recommendation</h2>
            <div className="recommendation-callout-box">
              <div className="callout-main">
                <span className="callout-lbl">Synthesized Recommendation:</span>
                <h3 className="callout-val">{site.overallRecommendation}</h3>
              </div>
              <div className="callout-scores">
                <div>Solar Score: <strong>{site.solarSuitabilityScore}/100</strong></div>
                <div>Wind Score: <strong>{site.windSuitabilityScore}/100</strong></div>
                <div>Land Score: <strong>{site.landSuitabilityScore}/100</strong></div>
              </div>
            </div>

            <div className="bullet-columns-grid">
              <div className="bullet-col">
                <h4>Main Suitability Reasons</h4>
                <ul>
                  {site.suitabilityReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="bullet-col">
                <h4>Main Limitations & Screening Constraints</h4>
                <ul>
                  {site.limitations.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Section 3: Technical Sizing & Land Requirements */}
          <div className="doc-section">
            <h2 className="section-title">3. Proposed Installation Capacity & Land Footprint</h2>
            <table className="doc-data-table">
              <thead>
                <tr>
                  <th>Technology Selected</th>
                  <th>Installed Capacity</th>
                  <th>Quantity & Sizing Scenario</th>
                  <th>Required Land</th>
                  <th>Available Plot</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>{config.technology.replace('-', ' ').toUpperCase()}</strong>
                  </td>
                  <td>
                    <strong>
                      {(calculation.totalInstalledCapacityKw / 1000).toFixed(2)} MW
                      ({calculation.totalInstalledCapacityKw.toLocaleString()} kW)
                    </strong>
                  </td>
                  <td>
                    {config.technology.includes('solar') && (
                      <div>Solar: {config.solarPanelCount.toLocaleString()} × {config.solarPanelWattageW}W panels</div>
                    )}
                    {config.technology.includes('wind') && (
                      <div>Wind: {config.windTurbineCount} × {config.windTurbineRatedKw}kW turbines</div>
                    )}
                  </td>
                  <td>
                    <strong>{calculation.requiredLandHa} Hectares</strong>
                  </td>
                  <td>
                    <strong>{calculation.availableLandHa} Hectares</strong>{' '}
                    <span className={calculation.fitsLand ? 'text-green' : 'text-red'}>
                      ({calculation.fitsLand ? 'Fits' : 'Shortage'})
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 4: Expected Electricity Generation */}
          <div className="doc-section">
            <h2 className="section-title">4. Electricity Generation: Baseline vs Weather Adjusted</h2>
            <table className="doc-data-table">
              <thead>
                <tr>
                  <th>Resource Segment</th>
                  <th>Baseline Long-Term Annual Yield</th>
                  <th>Current Weather Adjusted Estimate</th>
                  <th>Variance (%)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Solar Photovoltaic</td>
                  <td>{(calculation.baselineAnnualSolarKwh / 1000).toFixed(0)} MWh/yr</td>
                  <td>{(calculation.currentAdjustedSolarKwh / 1000).toFixed(0)} MWh/yr</td>
                  <td>{calculation.solarDeltaPercent}%</td>
                </tr>
                <tr>
                  <td>Wind Turbines</td>
                  <td>{(calculation.baselineAnnualWindKwh / 1000).toFixed(0)} MWh/yr</td>
                  <td>{(calculation.currentAdjustedWindKwh / 1000).toFixed(0)} MWh/yr</td>
                  <td>{calculation.windDeltaPercent}%</td>
                </tr>
                <tr className="highlight-row">
                  <th>Total Annual Output</th>
                  <th>{(calculation.baselineTotalAnnualKwh / 1000).toFixed(0)} MWh/yr</th>
                  <th>{(calculation.currentAdjustedTotalKwh / 1000).toFixed(0)} MWh/yr</th>
                  <th>{calculation.totalDeltaPercent}%</th>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 5: Indicative Financial Projections */}
          <div className="doc-section">
            <h2 className="section-title">5. Indicative Financial Economics & Returns</h2>
            <table className="doc-data-table">
              <tbody>
                <tr>
                  <th>Estimated Capital Outlay (Capex)</th>
                  <td>₹{(calculation.estimatedCapexInr / 10000000).toFixed(2)} Crores</td>
                  <th>Annual O&M Budget (1.5%)</th>
                  <td>₹{(calculation.estimatedAnnualOmInr / 100000).toFixed(1)} Lakhs/yr</td>
                </tr>
                <tr>
                  <th>Assumed Power Tariff</th>
                  <td>₹{config.electricityTariffInrPerKwh.toFixed(2)} per kWh</td>
                  <th>Annual Gross Revenue</th>
                  <td>₹{(calculation.estimatedAnnualGrossRevenueInr / 10000000).toFixed(2)} Crores/yr</td>
                </tr>
                <tr>
                  <th>Annual Operating Cash Flow</th>
                  <td>₹{(calculation.estimatedAnnualCashFlowInr / 10000000).toFixed(2)} Crores/yr</td>
                  <th>Simple Payback Period</th>
                  <td>
                    <strong>
                      {calculation.simplePaybackYears !== null
                        ? `${calculation.simplePaybackYears} Years`
                        : 'No positive simple payback'}
                    </strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 6: Engineering Disclaimers & Signoff */}
          <div className="doc-section doc-footer-section">
            <div className="mandatory-legal-box">
              <AlertTriangle size={16} className="disclaimer-ico" />
              <div>
                <strong>Professional Engineering Validation Requirement</strong>
                <p>
                  This report is an indicative pre-feasibility decision-support synthesis generated by GeoRenew AI. Final project sanction requires detailed on-site pyranometer/LiDAR meteorological campaigns, geotechnical soil testing, state DISCOM grid evacuation feasibility studies, and legal cadastral title clearance.
                </p>
              </div>
            </div>

            <div className="signature-blocks-row">
              <div className="sig-block">
                <div className="sig-line"></div>
                <span>Prepared by: GeoRenew AI Automated GIS Engine</span>
              </div>
              <div className="sig-block">
                <div className="sig-line"></div>
                <span>Reviewed by: Lead Renewable Project Engineer</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
