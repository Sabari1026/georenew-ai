# GeoRenew AI — Future REST API Contracts (OpenAPI Specification Draft)

The following contract definitions govern the prospective endpoints to be implemented in a dedicated backend server.

---

### 1. `GET /api/v1/sites`
Retrieve curated site assessments with filtering and geospatial bounds.

**Query Parameters:**
- `bbox`: `minLon,minLat,maxLon,maxLat` (e.g., `72.0,18.0,80.0,26.0`)
- `technology`: `solar` | `wind` | `hybrid`
- `state`: e.g., `Rajasthan`
- `min_solar_score`: integer (0-100)
- `min_wind_score`: integer (0-100)
- `page`: integer (default: 1)
- `limit`: integer (default: 50, max: 200)

**Response `200 OK`:**
```json
{
  "total": 200,
  "page": 1,
  "limit": 50,
  "sites": [
    {
      "id": "IN-SITE-001",
      "name": "Muppandal Wind Basin",
      "state": "Tamil Nadu",
      "district": "Kanyakumari",
      "latitude": 8.2589,
      "longitude": 77.5458,
      "solarSuitabilityScore": 76,
      "windSuitabilityScore": 96,
      "overallRecommendation": "Wind recommended",
      "recommendedSolarCapacityKw": 0,
      "recommendedWindCapacityKw": 50000,
      "estimatedInstallationCostInr": 3250000000
    }
  ]
}
```

---

### 2. `POST /api/v1/assessments/evaluate-point`
Perform on-the-fly multi-criteria evaluation for any arbitrary geographic coordinate.

**Request Body:**
```json
{
  "latitude": 13.0827,
  "longitude": 80.2707,
  "requestedCapacityKw": {
    "solar": 5000,
    "wind": 2000
  },
  "landAreaHectares": 25.0
}
```

**Response `200 OK`:**
```json
{
  "coordinate": { "latitude": 13.0827, "longitude": 80.2707 },
  "nearestBenchmarkSiteId": "IN-SITE-008",
  "solarScore": 72,
  "windScore": 58,
  "landScore": 65,
  "overallRecommendation": "Solar recommended",
  "projectFeasibility": {
    "fitsLand": true,
    "requiredLandHa": 8.0,
    "availableLandHa": 25.0,
    "indicativePaybackYears": 5.4,
    "annualGenerationKwh": 8250000
  },
  "provenance": {
    "dataSource": "GeoRenew Spatial Engine",
    "disclaimer": "Simulated evaluation. Field verification required."
  }
}
```

---

### 3. `GET /api/v1/weather/live`
Proxy and cache real-time meteorological conditions for a site.

**Query Parameters:**
- `lat`: float
- `lon`: float

**Response `200 OK`:**
```json
{
  "timestamp": "2026-03-15T08:00:00Z",
  "status": "Live",
  "temperatureC": 31.4,
  "cloudCoverPercent": 12,
  "windSpeedMps": 6.8,
  "windGustsMps": 8.9,
  "globalHorizontalIrradianceWm2": 820,
  "cacheExpirySeconds": 1800
}
```

---

### 4. `POST /api/v1/reports/export-pdf`
Queue a background job to render an investment-grade feasibility PDF.

**Request Body:**
```json
{
  "siteId": "IN-SITE-011",
  "customPlan": {
    "solarPanelCount": 25,
    "solarPanelWattageW": 550,
    "windTurbineCount": 20,
    "tariffInrPerKwh": 3.40
  }
}
```

**Response `202 Accepted`:**
```json
{
  "jobId": "job_exp_89124",
  "status": "Processing",
  "pollUrl": "/api/v1/reports/jobs/job_exp_89124"
}
```
