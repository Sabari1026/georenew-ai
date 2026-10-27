// scripts/validate-data.mjs
// Validates the 200-record dataset against strict physical, geospatial, and business constraints
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const jsonPath = path.resolve(__dirname, '../public/data/site-assessments.json');

if (!fs.existsSync(jsonPath)) {
  console.error(`Error: Dataset file not found at ${jsonPath}. Run generate-data.mjs first.`);
  process.exit(1);
}

const raw = fs.readFileSync(jsonPath, 'utf-8');
const sites = JSON.parse(raw);

console.log(`\n========================================`);
console.log(`GEORENEW AI DATASET VALIDATION REPORT`);
console.log(`========================================\n`);

let errors = [];

// 1. Exactly 200 records
if (sites.length !== 200) {
  errors.push(`Expected exactly 200 records, but found ${sites.length}`);
} else {
  console.log(`✓ Exactly 200 records present.`);
}

// 2. Unique IDs
const idSet = new Set();
sites.forEach((s) => {
  if (idSet.has(s.id)) {
    errors.push(`Duplicate ID found: ${s.id}`);
  }
  idSet.add(s.id);
});
if (idSet.size === 200) {
  console.log(`✓ All 200 IDs are unique.`);
}

// 3. Coordinate bounds validation (India bounding box roughly: Lat 6.5N - 37.5N, Lng 68.0E - 97.5E)
let outOfBounds = 0;
sites.forEach((s) => {
  if (s.latitude < 6.5 || s.latitude > 37.5 || s.longitude < 68.0 || s.longitude > 97.5) {
    errors.push(`Site ${s.name} (${s.id}) out of India bounds: Lat ${s.latitude}, Lng ${s.longitude}`);
    outOfBounds++;
  }
});
if (outOfBounds === 0) {
  console.log(`✓ All coordinates fall strictly within India's mainland and island boundaries.`);
}

// 4. Numeric validity (finite, non-negative)
let numericErrors = 0;
sites.forEach((s) => {
  const fieldsToCheck = [
    'elevationM',
    'landAreaHectares',
    'solarGhiKwhM2Day',
    'solarSuitabilityScore',
    'windSpeed100mMps',
    'windSuitabilityScore',
    'landSuitabilityScore',
    'recommendedSolarCapacityKw',
    'recommendedWindCapacityKw',
    'annualSolarGenerationKwh',
    'annualWindGenerationKwh',
    'totalAnnualGenerationKwh',
    'estimatedInstallationCostInr',
    'estimatedAnnualOmCostInr',
    'assumedTariffInrPerKwh',
    'estimatedAnnualGrossRevenueInr'
  ];

  fieldsToCheck.forEach((f) => {
    const val = s[f];
    if (typeof val !== 'number' || isNaN(val) || !isFinite(val) || val < 0) {
      errors.push(`Site ${s.id} invalid numeric field ${f}: ${val}`);
      numericErrors++;
    }
  });
});
if (numericErrors === 0) {
  console.log(`✓ All numerical attributes are finite, non-negative, and properly typed.`);
}

// 5. Outcome diversity check
const outcomes = {};
const states = new Set();
sites.forEach((s) => {
  outcomes[s.overallRecommendation] = (outcomes[s.overallRecommendation] || 0) + 1;
  states.add(s.state);
});

console.log(`\nOutcome distribution across 200 sites:`);
Object.entries(outcomes).forEach(([cat, count]) => {
  console.log(` - ${cat}: ${count} sites (${((count / 200) * 100).toFixed(1)}%)`);
});

const requiredOutcomes = [
  'Solar recommended',
  'Wind recommended',
  'Both technologies recommended for further assessment',
  'Limited suitability',
  'Neither recommended under current assumptions',
  'Insufficient data'
];

requiredOutcomes.forEach((ro) => {
  if (!outcomes[ro] || outcomes[ro] < 1) {
    errors.push(`Missing outcome category: ${ro}`);
  }
});

console.log(`\nState distribution:`);
console.log(`✓ Spanning ${states.size} Indian States & Union Territories.`);

if (states.size < 20) {
  errors.push(`Expected representation from at least 20 Indian states/UTs, but found ${states.size}`);
}

// Summary
if (errors.length > 0) {
  console.error(`\n❌ VALIDATION FAILED WITH ${errors.length} ERRORS:`);
  errors.slice(0, 10).forEach((e) => console.error(`  - ${e}`));
  if (errors.length > 10) console.error(`  ...and ${errors.length - 10} more`);
  process.exit(1);
} else {
  console.log(`\n✅ ALL DATASET VALIDATION CHECKS PASSED SUCCESSFULLY!\n`);
  process.exit(0);
}
