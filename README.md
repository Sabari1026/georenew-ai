# GeoRenew AI — Intelligent Renewable Energy Site Selection & Profitability Platform

[![Built with React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react)](https://react.dev/)
[![Bundled with Vite](https://img.shields.io/badge/Vite-5.2-646CFF?logo=vite)](https://vitejs.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Leaflet GIS](https://img.shields.io/badge/Leaflet-1.9.4-199900?logo=leaflet)](https://leafletjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](https://opensource.org/licenses/MIT)

**GeoRenew AI** is an India-focused geospatial decision-support platform designed to evaluate where solar panels, wind turbines, or co-located hybrid renewable systems can be viably deployed. The system models solar irradiance, hub-height wind shear, indicative cadastral land availability, weather attenuation, capacity planning scenarios, and financial profitability across **200 validated benchmark locations** spanning **34 Indian States & Union Territories**.

---

## 🌟 Key Capabilities & Features

### 1. Interactive Geospatial Map Studio (Leaflet GIS)
- **India Geographic Focus**: Centered on India with bounded coordinates (Lat 6.5°N–37.5°N, Lon 68.0°E–97.5°E).
- **Interactive Map Clicks**: Click any arbitrary coordinate in India (interior districts, rural villages, mountain valleys) to generate an on-the-fly, explicitly labeled indicative assessment.
- **Dynamic Suitability Layers**:
  - Standard OpenStreetMap cartographic view.
  - Solar Resource Suitability (GHI scale in kWh/m²/day).
  - Wind Resource Suitability (100m hub-height wind speed in m/s).
  - Combined Solar-Wind Feasibility.
  - Land Availability & Slope Gradient screening.
- **Custom Visual Markers**: SVG DivIcons color-coded by recommendation category with animated pulse indicator on active site.

### 2. Live Weather Telemetry & Solar/Wind Intelligence
- **Genuine Live Open-Meteo API**: Fetches real-time temperature, feels-like, cloud cover %, relative humidity %, precipitation, 10m surface wind speed, gusts, direction, and instantaneous solar irradiance ($W/m^2$).
- **Data Freshness Engine**: Distinctly tags telemetry as `LIVE`, `CACHED` (30-min TTL), `DEMO`, or `UNAVAILABLE`.
- **Atmospheric Shear Warning**: Explicitly distinguishes 10m meteorological surface wind from 100m–140m commercial turbine hub-height wind speeds.
- **Solar Unit Clarity**: Clearly demarcates instantaneous power ($W/m^2$) from daily energy yield ($kWh/m^2/\text{day}$).

### 3. Interactive Capacity Planner & Land Constraints
- **Technology Modes**: Solar PV only, Wind Turbines only, or Co-located Solar + Wind Hybrid.
- **One-Click Presets**:
  - Solar: 20 panels, 25 panels, 30 panels (550W high-efficiency bifacial benchmark).
  - Wind: 20 turbines, 25 turbines, 30 turbines (2.0 MW utility-scale benchmark).
  - Custom panel/turbine counts and customizable module wattages.
- **Real-Time Land Footprint Verification**:
  - Evaluates module row spacing, maintenance corridors, inverters, and turbine spacing buffers against available plot hectares.
  - Flags land shortages and calculates the largest feasible installation size for the plot.

### 4. Before-versus-Current Production Comparison
- Compares baseline annual energy generation with current weather-adjusted estimates.
- Applies cloud-cover attenuation models for solar and cubic aerodynamic speed scaling for wind turbines.
- Emphasizes that current weather fluctuations reflect short-term operational variations rather than permanent resource degradation.

### 5. Bankable Profitability & Financial Model
- Calculates total Capital Expenditure (Capex) in INR (₹ Crores / Lakhs).
- Models annual Operations & Maintenance (1.5% Capex benchmark).
- Realized tariff modeling in ₹/kWh.
- Annual gross revenue and operating cash flow.
- Simple Payback Period in years and 25-Year cumulative Return on Investment (ROI).
- **10-Year Cumulative Cash-Flow Curve** rendered via Recharts.

### 6. Pan-India 200 Sites Explorer & Multi-Criteria Filtering
- Filter across all 200 sites by state, recommendation strategy, minimum plot size, and confidence.
- Sort by Suitability Score, Solar GHI, Wind Speed, Annual Energy Output, or Payback Period.
- Dynamic aggregated KPI metrics (Total sites, Solar-favorable, Wind-favorable, Hybrid, Portfolio GWh, Capex scale) calculated reactively from the dataset.

### 7. Multi-Site Head-to-Head Comparison
- Benchmarks 2 to 4 sites side-by-side.
- Side-by-side comparative bar charts and detailed technical/economic specification matrix.

### 8. Investment Feasibility Dossier (Print / Export PDF)
- Printable dossier view formatted with `@media print` for browser PDF export.
- Includes location metadata, executive recommendation, technical capacity table, generation breakdown, financial returns, and engineering sign-off disclaimers.

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Framework** | React 18.3.1, TypeScript 5.4 |
| **Build Tool & Bundler**| Vite 5.2 (optimized code-splitting) |
| **Styling & Design** | Pure CSS3, Custom CSS Variables, Dark/Light Mode (No Tailwind CSS) |
| **Interactive Map** | Leaflet 1.9.4, React Leaflet 4.2.1 |
| **Data Visualization** | Recharts 2.12.7 (Area Charts, Bar Charts) |
| **Iconography** | Lucide React |
| **Live Weather API** | Open-Meteo Public Forecast API |
| **Live Geocoding** | OpenStreetMap Nominatim API (1.1s rate-limited debounce, India-restricted) |
| **Local Persistence** | Web Storage API (LocalStorage for saved sites and search history) |

---

## 📂 Project Structure

```
georenew-ai/
├── public/
│   ├── data/
│   │   ├── site-assessments.json         # Exactly 200 validated Indian benchmark sites
│   │   ├── state-boundaries.json        # Renewable state registry metadata
│   │   └── sample-weather-history.json  # 12-month climatology reference curves
│   └── assets/
├── src/
│   ├── components/
│   │   ├── AppHeader.tsx                # Navigation, search bar, theme toggle, profile
│   │   ├── SearchBar.tsx                # Autocomplete, Nominatim throttling, recent searches
│   │   ├── MapView.tsx                  # Leaflet map, custom DivIcons, click evaluator
│   │   ├── MapControls.tsx              # Layer selector, recenter, reset to India
│   │   ├── StatusLegend.tsx             # Color scales for Solar GHI & Wind Speed
│   │   ├── LeftSidebar.tsx              # Weather, Solar profile, Wind profile, Land report
│   │   ├── RightSidebar.tsx             # Feasibility card, Planner, Comparison, Financials
│   │   ├── WeatherReport.tsx            # Live Open-Meteo telemetry & status indicators
│   │   ├── LandReport.tsx               # Slope, cover, hectares, and disclaimer
│   │   ├── FeasibilityCard.tsx          # Primary recommendation decision card
│   │   ├── CapacityPlanner.tsx          # 20/25/30 presets, custom sizing, land checks
│   │   ├── EnergyComparison.tsx         # Baseline vs current weather-adjusted generation
│   │   ├── ProfitabilityPanel.tsx       # Capex, cash flow, payback, Recharts curve
│   │   └── SavedSitesDrawer.tsx         # LocalStorage saved sites & comparison launcher
│   ├── pages/
│   │   ├── SiteExplorer.tsx             # 200 Sites portfolio dashboard & advanced filters
│   │   ├── CompareSites.tsx             # 2–4 site head-to-head benchmarking matrix
│   │   ├── About.tsx                    # Mathematical formulas, methodology, provenance
│   │   └── PrintReport.tsx              # Investment dossier for browser print / PDF export
│   ├── data/
│   │   ├── assessmentEngine.ts          # Deterministic renewable energy & financial engine
│   │   └── siteAssessmentsData.ts       # TypeScript export of 200 benchmark sites
│   ├── services/
│   │   ├── weatherService.ts            # Open-Meteo API client with 30-min cache
│   │   ├── geocodingService.ts          # Nominatim search & reverse geocoding
│   │   ├── landAssessmentService.ts     # Cadastral model & terrain assessment
│   │   └── siteAssessmentService.ts     # Site lookups, LocalStorage, aggregated KPI stats
│   ├── styles/
│   │   ├── variables.css                # Forest green, emerald, status colors, dark mode
│   │   └── global.css                   # Typography, resets, scrollbars, print rules
│   ├── types/
│   │   └── index.ts                     # Strict TypeScript interfaces & definitions
│   ├── App.tsx                          # Root application layout
│   └── main.tsx                         # React 18 DOM mount
├── backend/                             # Architecture documentation & future placeholders
│   ├── README.md                        # Systems overview & backend scope notice
│   ├── architecture.md                  # Microservice architecture diagram & PostGIS flow
│   ├── api-contracts.md                 # OpenAPI REST contracts for Phase 2
│   └── src/README.md                    # Backend code placeholder
├── scripts/
│   ├── generate-data.mjs                # Deterministic 200-record dataset generator
│   └── validate-data.mjs                # Dataset constraint & boundary validator
├── tests/
│   └── engine-and-data.test.mjs         # 12 automated test cases for calculations & data
├── .env.example                         # Optional configuration documentation
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## ⚡ How to Run Locally

### 1. Prerequisites
- **Node.js**: v18.0 or higher (Tested on Node v24.14.1)
- **npm**: v9.0 or higher

### 2. Installation
```bash
# Clone or navigate to the directory
cd "georenew-ai"

# Install dependencies
npm install
```

### 3. Start Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Execute Automated Test Suite
```bash
npm test
```
Runs 12 unit tests validating physical formulas, land constraints, 200-record uniqueness, India boundary checks, and financial returns.

### 5. Validate the 200 Benchmark Dataset
```bash
npm run validate-data
```
Confirms exactly 200 records, unique IDs, non-negative numbers, state diversity, and presence of all 6 recommendation categories.

### 6. Production Build
```bash
npm run build
```
Type-checks TypeScript and compiles minified, code-split production bundles in `dist/`.

---

## 🌐 Data Provenance & Transparency Disclosure

| Feature | Data Source | Classification | Description |
| :--- | :--- | :--- | :--- |
| **Live Weather Telemetry** | Open-Meteo API | **Genuinely Live** | Fetches live temperature, humidity, cloud cover, 10m wind speed, and solar irradiance. |
| **India Place Search** | OSM Nominatim API | **Genuinely Live** | Real-time geocoding restricted to India with 1.1s rate limiting and local fallback. |
| **Interactive Map Tiles** | OpenStreetMap | **Genuinely Live** | Standard cartographic raster tiles for India and surrounding waters. |
| **200 Site Assessments** | Local Dataset | **Demonstration Data** | Curated benchmarks across 34 states/UTs with physical climatology and financial estimates. |
| **Cadastral Land Parcels**| Land Model Engine | **Demonstration Data** | Simulated parcel hectares and terrain gradients. Ground cadastral verification required. |

---

## ⚖️ Engineering & Legal Disclaimer

GeoRenew AI is designed as an indicative decision-support platform for early-stage screening. No calculation generated by this platform constitutes a bankable financial forecast, legal title verification, geotechnical warranty, or statutory permit. Utility-scale project sanction requires on-site pyranometer and LiDAR wind mast campaigns, geotechnical boring, cadastral title clearance, and state grid evacuation approval.
