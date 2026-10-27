# GeoRenew AI — Future Systems Architecture Specification

## 1. High-Level Systems Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Layer (Current React + Vite SPA)"]
        UI["React 18 Dashboard UI"]
        LeafletMap["Leaflet GIS Map Engine"]
        Planner["Capacity Planner & Financial Model"]
        LocalCache["LocalStorage / Client Cache"]
    end

    subgraph API_Gateway ["API Gateway & Edge Layer (Future)"]
        Gateway["Cloudflare / NGINX Gateway"]
        AuthService["Auth & JWT Validator (OAuth2 / OIDC)"]
        RateLimiter["Redis Token Bucket Rate Limiter"]
    end

    subgraph Microservices ["Microservices Core (Future)"]
        GeoService["Geospatial & Site Assessment Service (FastAPI)"]
        WeatherProxy["Weather Aggregator & Ingestion Worker"]
        LandService["Cadastral Land & Regulatory Service"]
        FinanceEngine["P50/P90 Financial Monte Carlo Engine"]
        ReportWorker["Headless Report Generator (Chromium Worker)"]
    end

    subgraph Data_Storage ["Data Persistence Layer (Future)"]
        PostgresPostGIS[("PostgreSQL 16 + PostGIS\n- Spatial Polygons\n- 200+ Benchmark Sites\n- User Projects")]
        RedisCache[("Redis Distributed Cache\n- Weather Responses\n- Geocode Lookups")]
        S3Storage[("S3 Object Store\n- DEM GeoTIFFs\n- Feasibility PDFs")]
    end

    subgraph External_APIs ["External Public & Commercial Providers"]
        OpenMeteo["Open-Meteo Weather API"]
        IMD["IMD National Radar & Mesonet"]
        Bhoonidhi["ISRO Bhuvan / Bhoonidhi Satellite Data"]
        OSM_Nominatim["OSM Nominatim Geocoding"]
    end

    UI --> Gateway
    Gateway --> RateLimiter
    RateLimiter --> AuthService
    AuthService --> GeoService
    AuthService --> WeatherProxy
    AuthService --> LandService
    AuthService --> FinanceEngine
    AuthService --> ReportWorker

    GeoService --> PostgresPostGIS
    LandService --> PostgresPostGIS
    FinanceEngine --> PostgresPostGIS

    WeatherProxy --> RedisCache
    WeatherProxy --> OpenMeteo
    WeatherProxy --> IMD

    GeoService --> OSM_Nominatim
    GeoService --> S3Storage
    LandService --> Bhoonidhi

    ReportWorker --> S3Storage
```

---

## 2. Data Flow Lifecycle (Planned Backend)

1. **Location Query**:
   - Client sends coordinate `(lat, lon)` or search string.
   - Gateway authenticates token and invokes `GeoService`.
   - `GeoService` performs spatial query using PostGIS:
     ```sql
     SELECT id, name, state, ghi_kwh_m2_day, wind_speed_100m,
            ST_Distance(geom, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326)::geography) AS dist_meters
     FROM renewable_sites_benchmarks
     ORDER BY dist_meters ASC LIMIT 5;
     ```
2. **Weather Enrichment**:
   - `WeatherProxy` checks Redis key `weather:{lat_rounded}:{lon_rounded}`.
   - If cache miss, requests upstream Open-Meteo or IMD hourly solar and wind profiles, caching for 60 minutes.
3. **Land & Terrain Slicing**:
   - `LandService` queries Digital Elevation Models (SRTM 30m / Cartosat-1) to compute local slope gradient and aspect angle.
   - Checks proximity to eco-sensitive buffer zones (ESZ) and national park polygons.
4. **Feasibility Synthesis**:
   - Returns structured JSON payload complying with OpenAPI contracts.
