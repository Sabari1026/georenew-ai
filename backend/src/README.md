# Backend Source Code Placeholder

This directory is reserved for Phase 2 backend service implementations.

Currently, **GeoRenew AI operates purely on the client-side** using deterministic algorithms, bundled Indian geospatial benchmarks (200 validated sites), and direct public APIs (Open-Meteo, OSM Nominatim).

### Future Service Architecture (Phase 2 Roadmap)
- `services/assessment-engine/`: Python FastAPI service utilizing PostGIS and GDAL.
- `services/weather-collector/`: Celery scheduled worker ingesting satellite data.
- `services/auth-service/`: OIDC compliant token issuer for corporate accounts.
- `services/report-generator/`: Puppeteer / WeasyPrint microservice for report downloads.
