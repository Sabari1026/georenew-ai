// src/pages/PrintReport.tsx — Global Printable Investment Feasibility Dossier
import React from 'react';
import { Printer, X, AlertTriangle } from 'lucide-react';
import { GlobalSiteAnalysis, UserPlanningConfig } from '../types';
import { formatCoordinateDisplay } from '../utils/dataValidation';
import { formatCurrency } from '../utils/unitConversions';
import './PrintReport.css';

interface PrintReportProps {
  analysis: GlobalSiteAnalysis | null;
  config: UserPlanningConfig;
  onClose: () => void;
}

export const PrintReport: React.FC<PrintReportProps> = ({ analysis, config, onClose }) => {
  if (!analysis) {
    return (
      <div className="print-report-modal-overlay">
        <div className="print-report-modal-container" style={{ maxWidth: 460 }}>
          <div className="print-modal-header no-print">
            <strong>Feasibility Dossier</strong>
            <button className="btn btn-outline btn-sm" onClick={onClose}>
              <X size={15} />
              <span>Close</span>
            </button>
          </div>
          <div style={{ padding: 24, fontSize: 13, color: 'var(--text-muted)' }}>
            Environmental analysis is still loading or no location is active. Please wait a moment and reopen the dossier.
          </div>
        </div>
      </div>
    );
  }

  const { location, bundle, solar, wind, land, decision, profitability } = analysis;
  const today = new Date().toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="print-report-modal-overlay">
      <div className="print-report-modal-container">
        <div className="print-modal-header no-print">
          <div className="header-info">
            <span className="badge badge-live">Print-Ready Global Dossier</span>
            <strong>Feasibility Dossier — {location.name}, {location.country}</strong>
          </div>
          <div className="action-buttons">
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={15} />
              <span>Print / Save as PDF</span>
            </button>
            <button className="btn btn-outline btn-sm" onClick={onClose}>
              <X size={15} />
              <span>Close</span>
            </button>
          </div>
        </div>

        <div className="printable-report-sheet">
          <div className="doc-header">
            <div className="brand-header-left">
              <h1>GeoRenew AI</h1>
              <span className="doc-subtitle">
                Global Renewable Energy Site Intelligence &amp; Profitability Feasibility Dossier
              </span>
            </div>
            <div className="brand-header-right">
              <span className="doc-id">ID: {location.id}</span>
              <span className="doc-date">Generated: {today}</span>
            </div>
          </div>

          <div className="doc-divider" />

          {/* Section 1: Location & Telemetry */}
          <div className="doc-section">
            <h2 className="section-title">1. Location Identification &amp; Environmental Baseline</h2>
            <table className="doc-data-table">
              <tbody>
                <tr>
                  <th>Location</th>
                  <td>{location.displayName}</td>
                  <th>Country / Region</th>
                  <td>{[location.adminRegion, location.country].filter(Boolean).join(', ')}</td>
                </tr>
                <tr>
                  <th>Coordinates</th>
                  <td>{formatCoordinateDisplay(location.latitude, location.longitude)}</td>
                  <th>Elevation / Slope (DEM)</th>
                  <td>
                    {bundle.elevation.elevationM !== null ? `${bundle.elevation.elevationM} m MSL` : 'Unavailable'} •{' '}
                    {bundle.elevation.slopeDegrees !== null ? `${bundle.elevation.slopeDegrees}°` : 'Slope N/A'}
                  </td>
                </tr>
                <tr>
                  <th>Land Cover</th>
                  <td>{bundle.landCover.primaryClass}</td>
                  <th>Data Confidence</th>
                  <td>{decision.confidence} ({bundle.historical.provenance.status})</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 2: Decision Engine */}
          <div className="doc-section">
            <h2 className="section-title">2. Rule-Based Feasibility Recommendation</h2>
            <div className="recommendation-callout-box">
              <div className="callout-main">
                <span className="callout-lbl">Recommended Strategy ({decision.engineTypeLabel}):</span>
                <h3 className="callout-val">{decision.recommendation}</h3>
              </div>
              <div className="callout-scores">
                <div>Solar Score: <strong>{solar.solarScore}/100</strong></div>
                <div>Wind Score: <strong>{wind.windScore}/100</strong></div>
                <div>Land Score: <strong>{land.overallLandScore}/100</strong></div>
              </div>
            </div>
            <p style={{ fontSize: 12, margin: '8px 0 10px' }}>{decision.whyRecommended}</p>

            <div className="bullet-columns-grid">
              <div className="bullet-col">
                <h4>Positive Indicators</h4>
                <ul>
                  {decision.positiveIndicators.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              <div className="bullet-col">
                <h4>Limitations &amp; Missing Data</h4>
                <ul>
                  {[...decision.environmentalLimitations, ...decision.negativeIndicators, ...decision.missingInformation].map(
                    (l, i) => <li key={i}>{l}</li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          {/* Section 3: Technical Sizing */}
          <div className="doc-section">
            <h2 className="section-title">3. System Sizing &amp; Generation Forecast</h2>
            <table className="doc-data-table">
              <thead>
                <tr>
                  <th>Technology</th>
                  <th>Installed Capacity</th>
                  <th>Annual Generation</th>
                  <th>Required / Available Land</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>{config.technology.replace('-', ' ').toUpperCase()}</strong></td>
                  <td>
                    {profitability.totalInstalledKw.toLocaleString()} kW ({profitability.installedSolarKw} kWp Solar / {profitability.installedWindKw} kW Wind)
                  </td>
                  <td>
                    <strong>
                      {(profitability.totalAnnualGenerationKwh / 1000).toLocaleString(undefined, { maximumFractionDigits: 0 })} MWh/yr
                    </strong>
                  </td>
                  <td>
                    {profitability.requiredLandHa} ha / {profitability.availableLandHa} ha ({profitability.fitsLand ? 'Fits' : 'Shortage'})
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 4: Financials */}
          <div className="doc-section">
            <h2 className="section-title">4. Financial Model ({profitability.currency} — Illustrative Screening)</h2>
            <table className="doc-data-table">
              <tbody>
                <tr>
                  <th>Estimated CAPEX</th>
                  <td>{formatCurrency(profitability.totalCapex, profitability.currency, false)}</td>
                  <th>Annual OPEX ({config.annualOmPercent}%)</th>
                  <td>{formatCurrency(profitability.annualOpex, profitability.currency, false)}/yr</td>
                </tr>
                <tr>
                  <th>Electricity Price</th>
                  <td>{config.electricityTariffPerKwh} {profitability.currency}/kWh</td>
                  <th>Annual Gross Revenue</th>
                  <td>{formatCurrency(profitability.annualGrossRevenue, profitability.currency, false)}/yr</td>
                </tr>
                <tr>
                  <th>Net Annual Cash Flow</th>
                  <td>{formatCurrency(profitability.netAnnualCashFlow, profitability.currency, false)}/yr</td>
                  <th>Simple Payback / LCOE</th>
                  <td>
                    <strong>
                      {profitability.simplePaybackYears !== null ? `${profitability.simplePaybackYears} yrs` : 'N/A'} •{' '}
                      {profitability.lcoePerKwh !== null ? `${profitability.lcoePerKwh} ${profitability.currency}/kWh` : 'N/A'}
                    </strong>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Section 5: Disclaimers */}
          <div className="doc-section doc-footer-section">
            <div className="mandatory-legal-box">
              <AlertTriangle size={16} className="disclaimer-ico" />
              <div>
                <strong>Engineering, Data &amp; Financial Disclaimer</strong>
                <p>
                  This dossier is generated entirely client-side from public geospatial &amp; meteorological APIs (Open-Meteo Forecast &amp; Archive, Copernicus DEM 90m, ESA WorldCover/OSM Overpass) and deterministic engineering/financial models. Results are indicative regional pre-feasibility estimates—not bankable quotations, legal title verifications, or certified resource campaigns.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
