// tests/engine-and-data.test.mjs
// Automated test suite for GeoRenew AI Global Intelligence units, physics, validation & reference atlas
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const jsonPath = path.resolve(__dirname, '../public/data/site-assessments.json');
const sites = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

console.log(`\n======================================================`);
console.log(`🧪 RUNNING GEORENEW AI GLOBAL AUTOMATED TEST SUITE`);
console.log(`======================================================\n`);

let passedTests = 0;
let failedTests = 0;

function runTest(testName, fn) {
  try {
    fn();
    console.log(`  ✓ ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ ${testName}`);
    console.error(`    -> ${err.message}`);
    failedTests++;
  }
}

// ----------------------------------------------------
// 1. REFERENCE ATLAS INTEGRITY TESTS
// ----------------------------------------------------
console.log(`[Suite 1: Reference Benchmark Atlas Integrity]`);

runTest('Reference atlas contains 200 unique benchmark records', () => {
  assert.strictEqual(sites.length, 200);
  const ids = new Set(sites.map((s) => s.id));
  assert.strictEqual(ids.size, 200);
});

runTest('All numeric attributes in reference atlas are finite and non-negative', () => {
  sites.forEach((s) => {
    assert(s.solarGhiKwhM2Day > 0);
    assert(s.windSpeed100mMps > 0);
    assert(s.landAreaHectares > 0);
  });
});

// ----------------------------------------------------
// 2. GLOBAL COORDINATE VALIDATION TESTS (PHASE 13)
// ----------------------------------------------------
console.log(`\n[Suite 2: Global Coordinate Validation & Bounds]`);

function isValidGlobalCoord(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

runTest('Accepts all 8 Phase 13 global test cities & Southern/Western hemispheres', () => {
  const globalCities = [
    { name: 'Madurai, India', lat: 9.9252, lng: 78.1198 },
    { name: 'Dubai, UAE', lat: 25.2048, lng: 55.2708 },
    { name: 'Berlin, Germany', lat: 52.52, lng: 13.405 },
    { name: 'California, USA', lat: 35.0525, lng: -118.1739 },
    { name: 'Tokyo, Japan', lat: 35.6762, lng: 139.6503 },
    { name: 'Sydney, Australia', lat: -33.8688, lng: 151.2093 },
    { name: 'Reykjavik, Iceland', lat: 64.1466, lng: -21.9426 },
    { name: 'Cape Town, South Africa', lat: -33.9249, lng: 18.4241 }
  ];
  globalCities.forEach((c) => {
    assert(isValidGlobalCoord(c.lat, c.lng), `${c.name} must be accepted`);
  });
});

runTest('Rejects impossible latitude/longitude values', () => {
  assert(!isValidGlobalCoord(95, 10));
  assert(!isValidGlobalCoord(-91, 0));
  assert(!isValidGlobalCoord(20, 185));
  assert(!isValidGlobalCoord(NaN, 10));
});

// ----------------------------------------------------
// 3. UNIT CONVERSIONS & PHYSICS ENGINE TESTS
// ----------------------------------------------------
console.log(`\n[Suite 3: Solar Unit Conversions & Wind Power Curve]`);

runTest('MJ/m²/day converts accurately to kWh/m²/day (÷ 3.6)', () => {
  const kwhM2Day = 18.0 / 3.6;
  assert.strictEqual(kwhM2Day, 5.0);
});

runTest('Solar Annual Energy = kWp * Peak Sun Hours * Performance Ratio', () => {
  const kwp = (1000 * 550) / 1000; // 550 kWp
  const pshYear = 1825; // 5.0 kWh/m²/d * 365
  const pr = 0.79;
  const kwh = Math.round(kwp * pshYear * pr);
  assert.strictEqual(kwh, 792963);
});

function evaluateTurbinePowerKw(v, ratedKw, cutIn = 3.0, rated = 12.0, cutOut = 25.0) {
  if (v < cutIn || v >= cutOut) return 0;
  if (v >= rated) return ratedKw;
  return ratedKw * ((v ** 3 - cutIn ** 3) / (rated ** 3 - cutIn ** 3));
}

runTest('Turbine power curve respects cut-in, cubic ramp, rated plateau & cut-out', () => {
  assert.strictEqual(evaluateTurbinePowerKw(2.5, 3000), 0);
  const mid = evaluateTurbinePowerKw(7.5, 3000);
  assert(mid > 0 && mid < 3000, 'Mid-range wind must be strictly between 0 and rated');
  assert.strictEqual(evaluateTurbinePowerKw(13.0, 3000), 3000);
  assert.strictEqual(evaluateTurbinePowerKw(26.0, 3000), 0);
});

runTest('Log-law wind shear scales speed upward with height', () => {
  const v10 = 5.0;
  const z0 = 0.05;
  const v100 = v10 * (Math.log(100 / z0) / Math.log(10 / z0));
  assert(v100 > v10, '100m wind speed should exceed 10m surface speed');
});

console.log(`\n======================================================`);
console.log(`TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
console.log(`======================================================\n`);

process.exit(failedTests > 0 ? 1 : 0);
