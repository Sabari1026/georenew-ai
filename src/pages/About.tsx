// src/pages/About.tsx — Global Architecture, Methodology & Data Provenance
import React from 'react';
import { ShieldCheck, Compass, Radio, AlertTriangle } from 'lucide-react';
import './About.css';

export const About: React.FC = () => {
  return (
    <div className="about-page-container">
      <div className="about-hero ui-card">
        <div className="hero-badge">
          <ShieldCheck size={16} />
          <span>GeoRenew AI • Global Renewable Intelligence Architecture</span>
        </div>
        <h2>Worldwide Frontend-Only Geospatial &amp; Renewable Energy Feasibility Platform</h2>
        <p className="hero-lead">
          GeoRenew AI evaluates solar PV, wind turbine, and hybrid potential for any location on Earth using public meteorological, elevation, land-cover, and OpenStreetMap services—running 100% client-side with IndexedDB/localStorage caching.
        </p>
      </div>

      <div className="about-grid">
        <div className="about-card ui-card">
          <div className="card-title-row">
            <Compass size={18} className="title-icon" />
            <h3>Engineering &amp; Financial Methodology</h3>
          </div>

          <div className="method-section">
            <h4>1. Solar Intelligence Engine</h4>
            <p>
              Uses 12-month historical daily solar irradiation (<code>shortwave_radiation_sum</code> converted from MJ/m² to kWh/m²/day via ÷3.6), DNI/DHI, sunshine hours, cloud impact, and plane-of-array tilt/orientation factors:
            </p>
            <div className="formula-box">
              <code>Annual Energy (kWh) = Installed Capacity (kWp) × Annual Equivalent Peak Sun Hours × Effective PR</code>
            </div>
          </div>

          <div className="method-section">
            <h4>2. Wind Intelligence Engine</h4>
            <p>
              Distinguishes modelled 100m ERA5 reanalysis wind speeds from log-law extrapolated hub-height estimates and integrates a pitch-regulated turbine power curve (cut-in, rated, cut-out) over a Rayleigh wind distribution (not a linear speed-power formula).
            </p>
          </div>

          <div className="method-section">
            <h4>3. Rule-Based Decision &amp; Land Screening</h4>
            <p>
              Combines resource potential (45%), terrain slope/elevation (20%), ESA WorldCover/land class (25%), and OSM road/grid proximity (10%) with hard ecological/water/slope exclusions. Output categories (<code>SOLAR</code>, <code>WIND</code>, <code>HYBRID</code>, <code>UNSUITABLE</code>) come from a deterministic rule-based engine—never claiming trained ML inference.
            </p>
          </div>

          <div className="method-section">
            <h4>4. Multi-Currency Profitability</h4>
            <p>
              Supports <code>USD</code>, <code>EUR</code>, <code>INR</code>, <code>GBP</code>, <code>AED</code>, <code>JPY</code>, and <code>AUD</code> with editable tariffs, O&amp;M, project lifetime, discount rate, debt financing, LCOE, and cumulative cash-flow projections.
            </p>
          </div>
        </div>

        <div className="about-card ui-card">
          <div className="card-title-row">
            <Radio size={18} className="title-icon" />
            <h3>Global Data Sources &amp; Provenance Labels</h3>
          </div>

          <div className="provenance-table">
            <div className="prov-row live-row">
              <div className="prov-badge badge badge-live">LIVE DATA</div>
              <div className="prov-details">
                <strong>Open-Meteo Forecast &amp; Geocoding + OSM</strong>
                <p>Real-time weather, instantaneous solar radiation, 10m/80m wind, worldwide place search, and Overpass infrastructure queries.</p>
              </div>
            </div>

            <div className="prov-row live-row">
              <div className="prov-badge badge badge-historical">HISTORICAL DATA</div>
              <div className="prov-details">
                <strong>Open-Meteo ERA5 Archive (12 Months)</strong>
                <p>Daily &amp; hourly reanalysis time series for solar GHI/DNI/DHI, sunshine hours, temperature, and 10m/100m wind seasonality.</p>
              </div>
            </div>

            <div className="prov-row demo-row">
              <div className="prov-badge badge badge-modelled">MODELLED ESTIMATE</div>
              <div className="prov-details">
                <strong>Copernicus DEM 90m, ESA WorldCover &amp; Yield/Finance Models</strong>
                <p>5-point slope/aspect gradients, land-cover screening, power-curve energy yields, and illustrative CAPEX/OPEX/LCOE projections.</p>
              </div>
            </div>

            <div className="prov-row demo-row">
              <div className="prov-badge badge badge-unavailable">UNAVAILABLE</div>
              <div className="prov-details">
                <strong>Transparent Failure Handling</strong>
                <p>If any upstream API fails or is rate-limited and no cache exists, metrics are explicitly marked Unavailable rather than fabricated.</p>
              </div>
            </div>
          </div>

          <div className="mandatory-disclaimer-box">
            <AlertTriangle size={18} className="alert-ico" />
            <div>
              <strong>Regional Screening Disclaimer</strong>
              <p>
                GeoRenew AI provides regional early-stage screening. It does not replace on-site pyranometer/LiDAR campaigns, geotechnical soil testing, cadastral boundary/title clearance, or statutory grid connection studies.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
