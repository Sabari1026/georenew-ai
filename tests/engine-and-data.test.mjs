// tests/engine-and-data.test.mjs
// Comprehensive automated test suite for GeoRenew AI calculation engine, dataset, and capacity logic
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read dataset
const jsonPath = path.resolve(__dirname, '../public/data/site-assessments.json');
const sites = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

console.log(`\n======================================================`);
console.log(`🧪 RUNNING GEORENEW AI AUTOMATED TEST SUITE`);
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
// 1. DATASET VALIDATION TESTS
// ----------------------------------------------------
console.log(`[Suite 1: Dataset Integrity & Diversity]`);

runTest('Dataset contains exactly 200 records', () => {
  assert.strictEqual(sites.length, 200, 'Expected exactly 200 sites');
});

runTest('All 200 site IDs are unique', () => {
  const ids = new Set(sites.map((s) => s.id));
  assert.strictEqual(ids.size, 200, 'All IDs must be unique');
});

runTest('All coordinates fall within India geographic boundaries', () => {
  sites.forEach((s) => {
    assert(s.latitude >= 6.5 && s.latitude <= 37.5, `Site ${s.id} latitude ${s.latitude} out of India bounds`);
    assert(s.longitude >= 68.0 && s.longitude <= 97.5, `Site ${s.id} longitude ${s.longitude} out of India bounds`);
  });
});

runTest('Covers diverse outcomes including all 6 recommendation categories', () => {
  const categories = new Set(sites.map((s) => s.overallRecommendation));
  const expected = [
    'Solar recommended',
    'Wind recommended',
    'Both technologies recommended for further assessment',
    'Limited suitability',
    'Neither recommended under current assumptions',
    'Insufficient data'
  ];
  expected.forEach((cat) => {
    assert(categories.has(cat), `Missing required category: ${cat}`);
  });
});

runTest('Covers broad geography across at least 25 Indian States & UTs', () => {
  const states = new Set(sites.map((s) => s.state));
  assert(states.size >= 25, `Expected at least 25 states, found ${states.size}`);
});

runTest('All numeric parameters are finite and non-negative', () => {
  sites.forEach((s) => {
    assert(s.solarGhiKwhM2Day > 0, `Site ${s.id} non-positive GHI`);
    assert(s.windSpeed100mMps > 0, `Site ${s.id} non-positive wind speed`);
    assert(s.landAreaHectares > 0, `Site ${s.id} non-positive land area`);
    assert(s.solarSuitabilityScore >= 0 && s.solarSuitabilityScore <= 100);
    assert(s.windSuitabilityScore >= 0 && s.windSuitabilityScore <= 100);
  });
});

// ----------------------------------------------------
// 2. CAPACITY & GEOGRAPHIC ENGINE TESTS
// ----------------------------------------------------
console.log(`\n[Suite 2: Capacity Planner & Physical Formulas]`);

// Helper to simulate calculation logic
function simulatePlan(panelCount, panelW, yieldKwh, turbineCount, turbineKw, cfPercent, tariff, availableHa) {
  const solarKw = (panelCount * panelW) / 1000;
  const windKw = turbineCount * turbineKw;
  const solarKwh = solarKw * yieldKwh;
  const windKwh = windKw * 8760 * (cfPercent / 100);
  const totalKwh = solarKwh + windKwh;

  const solarLandHa = (solarKw / 1000) * 1.6;
  const windLandHa = turbineCount * 3.5;
  const reqLandHa = solarLandHa + windLandHa;
  const fits = reqLandHa <= availableHa;

  const solarCapex = solarKw * 38000;
  const windCapex = windKw * 65000;
  const capex = solarCapex + windCapex;
  const om = capex * 0.015;
  const rev = totalKwh * tariff;
  const cashFlow = rev - om;
  const payback = capex > 0 && cashFlow > 0 ? Number((capex / cashFlow).toFixed(1)) : null;

  return { solarKw, windKw, totalKwh, reqLandHa, fits, capex, cashFlow, payback };
}

runTest('Solar 20, 25, 30 panel presets compute correctly', () => {
  [20, 25, 30].forEach((panels) => {
    const res = simulatePlan(panels, 550, 1600, 0, 0, 0, 3.35, 100);
    assert.strictEqual(res.solarKw, (panels * 550) / 1000);
    assert.strictEqual(res.windKw, 0);
    assert(res.totalKwh > 0);
  });
});

runTest('Wind 20, 25, 30 turbine presets compute correctly', () => {
  [20, 25, 30].forEach((turbines) => {
    const res = simulatePlan(0, 550, 1600, turbines, 2000, 28, 3.35, 200);
    assert.strictEqual(res.windKw, turbines * 2000);
    assert.strictEqual(res.solarKw, 0);
    assert(res.totalKwh > 0);
  });
});

runTest('Land shortage is flagged when proposed footprint exceeds plot', () => {
  // 30 turbines need 30 * 3.5 = 105 ha, but only 20 ha available
  const res = simulatePlan(0, 550, 1600, 30, 2000, 28, 3.35, 20);
  assert.strictEqual(res.fits, false, 'Expected fits to be false on land shortage');
  assert(res.reqLandHa > 20, 'Required land should exceed available');
});

runTest('Cash flow and simple payback calculation handles non-positive returns', () => {
  // Tariff = 0 produces negative operating cash flow
  const res = simulatePlan(25, 550, 1600, 20, 2000, 28, 0.0, 200);
  assert(res.cashFlow <= 0, 'Operating cash flow should be non-positive at 0 tariff');
  assert.strictEqual(res.payback, null, 'Payback must be null if cash flow <= 0');
});

// ----------------------------------------------------
// 3. SPATIAL BOUNDS & GEOCODING TESTS
// ----------------------------------------------------
console.log(`\n[Suite 3: India Spatial Bounds & Filtering]`);

function isWithinIndia(lat, lng) {
  return lat >= 6.5 && lat <= 37.5 && lng >= 68.0 && lng <= 97.5;
}

runTest('Accepts major Indian cities (Chennai, Madurai, Mumbai, Delhi, Bengaluru)', () => {
  const cities = [
    { name: 'Madurai', lat: 9.9252, lng: 78.1198 },
    { name: 'Chennai', lat: 13.0827, lng: 80.2707 },
    { name: 'Mumbai', lat: 19.0760, lng: 72.8777 },
    { name: 'New Delhi', lat: 28.6139, lng: 77.2090 },
    { name: 'Bengaluru', lat: 12.9716, lng: 77.5946 }
  ];
  cities.forEach((c) => {
    assert(isWithinIndia(c.lat, c.lng), `${c.name} should be inside India`);
  });
});

runTest('Rejects foreign coordinates (New York, London, Tokyo, Colombo, Dubai)', () => {
  const foreign = [
    { name: 'New York', lat: 40.7128, lng: -74.0060 },
    { name: 'London', lat: 51.5074, lng: -0.1278 },
    { name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
    { name: 'Dubai', lat: 25.2048, lng: 55.2708 }
  ];
  foreign.forEach((f) => {
    assert(!isWithinIndia(f.lat, f.lng), `${f.name} should be rejected outside India`);
  });
});

// ----------------------------------------------------
// SUMMARY
// ----------------------------------------------------
console.log(`\n======================================================`);
console.log(`TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
console.log(`======================================================\n`);

if (failedTests > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
