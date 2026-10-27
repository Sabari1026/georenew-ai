# GeoRenew AI — Backend Architecture & Future Roadmap

> **IMPORTANT ARCHITECTURAL NOTICE**:
> GeoRenew AI currently operates purely as a high-performance, deterministic **client-side React application**.
> There is **no active backend server required or running** for this frontend release.
> The files in this `backend/` directory serve solely as illustrative systems architecture documentation and future API contract definitions for Phase 2 production scaling.

---

## 1. Role of Future Backend

When deployed in a full enterprise setting, the future backend will assume responsibility for:
1. **User Authentication & Role-Based Access**: Multi-tenant authorization (Project Developers, EPC Contractors, Financial Underwriters, Government Regulators).
2. **Persistent Assessment Storage**: Cloud-synced site studies, portfolio pipelines, and audit histories.
3. **High-Resolution Geospatial Tile & Raster Serving**: Serving multi-gigabyte satellite datasets, LiDAR elevation models, and cadastral maps.
4. **Server-Side Weather Caching & Ingestion**: High-throughput distributed proxy layer caching Open-Meteo, IMD (India Meteorological Department), and NASA POWER datasets.
5. **Cadastral & Land Record Integration**: Integrating state land records (e.g., Bhulekh, AnyRoR, Tamil Nilam, Bhoomi) via official Gov-tech APIs.
6. **Bankable Financial Modeling Engine**: Running Monte Carlo P50/P90 generation simulations, LCOE debt-service coverage ratios (DSCR), and accelerated depreciation models.
7. **Automated PDF / Dossier Generation**: Headless Chrome rendering of 50-page investment-grade feasibility dossiers.

---

## 2. Recommended Production Stack

- **Runtime / Framework**: Python (FastAPI) or Go for high-concurrency geospatial vector crunching.
- **Database**: PostgreSQL 16+ with **PostGIS** extension for spatial indexing (`ST_DWithin`, `ST_Intersects`, `ST_Contains`).
- **Cache & Message Broker**: Redis 7+ for throttled weather responses, rate-limiting, and Celery / temporal worker queues.
- **Object Storage**: AWS S3 or MinIO for raster DEM tiles (Digital Elevation Models) and generated PDF reports.
- **Geospatial Processing Engine**: GDAL / rasterio / shapely for server-side terrain slope slicing and boundary polygon clipping.

---

## 3. Directory Layout (Phase 2 Future Skeleton)

```
backend/
├── README.md               # This system overview
├── architecture.md         # Microservice diagram and data flow specification
├── api-contracts.md        # OpenAPI / REST API contracts for frontend integration
└── src/
    └── README.md           # Source code conventions and migration guide
```
