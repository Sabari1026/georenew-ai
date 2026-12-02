# GeoRenew AI — Global Renewable Energy Intelligence Platform

**GeoRenew AI** is a 100% frontend-only React + TypeScript geospatial decision-support platform for worldwide Solar PV, Wind Turbine, and Hybrid renewable energy screening.

## Key Capabilities

- **Worldwide Location Search & Geolocation**: Search any city, region, country, address, or coordinate globally via Open-Meteo Geocoding + OSM Nominatim reverse-geocoding, or detect your browser location (`src/services/geocodingService.ts`).
- **Global Interactive Map (Leaflet)**: Full-world pan/zoom with Street (OSM), Satellite (Esri World Imagery), and Terrain (OpenTopoMap) basemaps, ESA WorldCover 2021 WMS overlay, solar/wind/hybrid screening layers, and click-anywhere coordinate analysis (`src/components/MapView.tsx`).
- **Global Environmental Data Services** (`src/services/`):
  - **Open-Meteo Forecast API**: Live temperature, humidity, cloud cover, precipitation, 10m/80m wind, gusts, direction, and shortwave/direct/diffuse radiation.
  - **Open-Meteo ERA5 Historical Archive**: 12-month reanalysis for daily/monthly GHI (`MJ/m²` → `kWh/m²`), DNI, DHI, sunshine hours, temperature, and 10m/100m wind speeds.
  - **Copernicus DEM 90m (`api.open-meteo.com/v1/elevation`)**: Elevation + 5-point finite-difference terrain slope and aspect.
  - **ESA WorldCover & OSM Overpass**: 11-class land-cover recognition and throttled road/settlement/power/water screening.
- **Modular Analysis & Financial Engines** (`src/engines/`):
  - `solarAnalysisEngine.ts`, `windAnalysisEngine.ts` (log-law shear + Rayleigh power-curve integration), `landSuitabilityEngine.ts` (weighted scoring + hard exclusions), `hybridAnalysisEngine.ts`, `recommendationEngine.ts` (deterministic rule-based `SOLAR` / `WIND` / `HYBRID` / `UNSUITABLE`), and `profitabilityEngine.ts` (`USD`, `EUR`, `INR`, `GBP`, `AED`, `JPY`, `AUD`).
- **12-Section Global Report, 6 Interactive Charts & 2–4 Site Comparison**: Dedicated `Analytics` dashboard (`src/pages/LocationReport.tsx`), global comparison under unified assumptions (`src/pages/CompareSites.tsx`), IndexedDB/localStorage caching (`src/utils/locationCache.ts`), and printable PDF feasibility dossier (`src/pages/PrintReport.tsx`).

## Running Locally

```bash
npm install
npm run dev
npm test
npm run build
```

## Data Status Transparency

Every metric is tagged with one of `LIVE DATA`, `HISTORICAL DATA`, `MODELLED ESTIMATE`, `SIMULATED RESULT`, or `UNAVAILABLE`—never fabricating numbers when an API is unreachable.
