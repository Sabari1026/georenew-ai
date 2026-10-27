// src/pages/About.tsx
import React from 'react';
import {
  ShieldCheck,
  Compass,
  Sun,
  Wind,
  Layers,
  FileCheck,
  Radio,
  Database,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';
import './About.css';

export const About: React.FC = () => {
  return (
    <div className="about-page-container">
      <div className="about-hero ui-card">
        <div className="hero-badge">
          <ShieldCheck size={16} />
          <span>GeoRenew AI • Technical Architecture & Methodology</span>
        </div>
        <h2>Intelligent Renewable Energy Site Selection & Profitability Analysis Platform</h2>
        <p className="hero-lead">
          GeoRenew AI is an India-focused geospatial decision-support dashboard designed to assist renewable project developers, EPC engineers, financial underwriters, and public planning agencies in evaluating utility-scale and distributed solar, wind, and hybrid opportunities across all Indian states and Union Territories.
        </p>
      </div>

      <div className="about-grid">
        {/* Core Calculation Methodology */}
        <div className="about-card ui-card">
          <div className="card-title-row">
            <Compass size={18} className="title-icon" />
            <h3>Calculation Engine & Physical Formulas</h3>
          </div>

          <div className="method-section">
            <h4>1. Solar Photovoltaic Generation</h4>
            <p>
              Installed DC capacity is calculated from module count and individual nameplate wattage:
            </p>
            <div className="formula-box">
              <code>Installed Solar (kWp) = (Panel Count × Panel Wattage in W) ÷ 1,000</code>
            </div>
            <p>
              Annual indicative yield is modeled through the Performance Ratio (PR ~0.78 benchmark) applied against the regional Global Horizontal Irradiance (GHI):
            </p>
            <div className="formula-box">
              <code>Annual Solar Energy (kWh) = Installed Solar (kWp) × Specific Yield (kWh/kWp/year)</code>
            </div>
          </div>

          <div className="method-section">
            <h4>2. Wind Turbine Farm Output</h4>
            <p>
              Turbine installed nameplate rating is scaled by unit rating (e.g., 2.0 MW to 3.0 MW models):
            </p>
            <div className="formula-box">
              <code>Installed Wind Capacity (kW) = Number of Turbines × Rated Turbine kW</code>
            </div>
            <p>
              Annual wind generation is derived using hub-height (100m) capacity factors:
            </p>
            <div className="formula-box">
              <code>Annual Wind Energy (kWh) = Installed Wind (kW) × 8,760 hours × Capacity Factor</code>
            </div>
          </div>

          <div className="method-section">
            <h4>3. Capital Economics & Payback</h4>
            <div className="formula-box">
              <code>Annual Cash Flow = Gross Generation × Tariff (₹/kWh) − Annual O&M (1.5% Capex)</code>
              <code>Simple Payback (Years) = Total Capex ÷ Annual Operating Cash Flow</code>
            </div>
          </div>
        </div>

        {/* Data Provenance & Transparency */}
        <div className="about-card ui-card">
          <div className="card-title-row">
            <Radio size={18} className="title-icon" />
            <h3>Data Provenance & Live Integrations</h3>
          </div>

          <div className="provenance-table">
            <div className="prov-row live-row">
              <div className="prov-badge badge badge-live">Genuinely Live</div>
              <div className="prov-details">
                <strong>Open-Meteo Meteorological Telemetry</strong>
                <p>Real-time surface temperature, cloud cover %, relative humidity, 10m wind speed, gusts, and solar irradiance fetched directly per latitude/longitude.</p>
              </div>
            </div>

            <div className="prov-row live-row">
              <div className="prov-badge badge badge-live">Genuinely Live</div>
              <div className="prov-details">
                <strong>OSM Nominatim Geocoding API</strong>
                <p>India-restricted search (<code>countrycodes=in</code>) with request throttling (1.1s debounce) and reverse geocoding for clicked coordinates.</p>
              </div>
            </div>

            <div className="prov-row live-row">
              <div className="prov-badge badge badge-live">Genuinely Live</div>
              <div className="prov-details">
                <strong>OpenStreetMap Cartographic Raster Tiles</strong>
                <p>Global standard cartographic tiles served dynamically for leaflet pan and zoom.</p>
              </div>
            </div>

            <div className="prov-row demo-row">
              <div className="prov-badge badge badge-demo">Demonstration Data</div>
              <div className="prov-details">
                <strong>200 Validated Indian Site Benchmarks</strong>
                <p>Preloaded local dataset spanning all 34 states and union territories with physically realistic GHI, 100m hub-height wind speed, terrain slope, and financial scenarios.</p>
              </div>
            </div>

            <div className="prov-row demo-row">
              <div className="prov-badge badge badge-demo">Demonstration Data</div>
              <div className="prov-details">
                <strong>Simulated Parcel & Cadastral Profiles</strong>
                <p>Indicative land availability and buffers. Does not connect to private land registries or government revenue cadastres.</p>
              </div>
            </div>
          </div>

          {/* Legal / Engineering Disclaimer */}
          <div className="mandatory-disclaimer-box">
            <AlertTriangle size={18} className="alert-ico" />
            <div>
              <strong>Engineering & Legal Disclaimer</strong>
              <p>
                GeoRenew AI outputs are indicative decision-support benchmarks intended for early-stage screening. No calculation generated by this platform constitutes a bankable feasibility study, legal title verification, geotechnical warranty, or environmental clearance. Final investment decisions require on-site meteorological mast campaigns (minimum 12 months for wind), Pyranometer calibration, cadastral demarcation, soil resistivity testing, and statutory state DISCOM connectivity approval.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
