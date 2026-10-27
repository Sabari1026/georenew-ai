// Land Assessment Service: Demonstrates land-cover analysis, terrain evaluation, & provenance disclaimers
import { SiteAssessment } from '../types';

export interface LandAssessmentReport {
  availableAreaHa: number;
  terrainType: string;
  slopeCategory: string;
  slopeDegreesEstimated: string;
  landCoverClass: string;
  builtUpBufferDistanceKm: number;
  protectedAreaProximityKm: number;
  gridInterconnectionProximityKm: number;
  cadastralStatus: 'Simulated Indicative Plot' | 'Ground Survey Required';
  confidence: 'High' | 'Moderate' | 'Preliminary' | 'Low';
  dataSource: string;
  disclaimer: string;
}

export function getLandAssessment(site: SiteAssessment): LandAssessmentReport {
  let slopeText = '< 2° (Near-horizontal terrain)';
  if (site.slopeCategory === 'gentle-2-5deg') slopeText = '2° - 5° (Gentle slope, ideal drainage)';
  else if (site.slopeCategory === 'moderate-5-10deg') slopeText = '5° - 10° (Moderate slope, grading needed)';
  else if (site.slopeCategory === 'steep-over-10deg') slopeText = '> 10° (Steep slope, structural constraints)';

  let coverDescription = 'Barren rocky wasteland';
  if (site.landCover === 'scrubland') coverDescription = 'Open scrubland / uncultivated';
  else if (site.landCover === 'fallow-cropland') coverDescription = 'Single-crop / seasonal fallow land';
  else if (site.landCover === 'coastal-saline') coverDescription = 'Coastal saline / non-agricultural flat';
  else if (site.landCover === 'semi-arid-wasteland') coverDescription = 'Semi-arid degraded scrub';
  else if (site.landCover === 'settlement-fringe') coverDescription = 'Peri-urban buffer / settlement edge';
  else if (site.landCover === 'forested-hills') coverDescription = 'Hilly forest border / ecological sensitivity';

  return {
    availableAreaHa: site.landAreaHectares,
    terrainType: site.siteType.replace('-', ' ').toUpperCase(),
    slopeCategory: site.slopeCategory,
    slopeDegreesEstimated: slopeText,
    landCoverClass: coverDescription,
    builtUpBufferDistanceKm: site.siteType === 'urban-periphery' ? 0.8 : 4.5,
    protectedAreaProximityKm: site.protectedAreaBufferKm,
    gridInterconnectionProximityKm: site.gridDistanceKm,
    cadastralStatus: 'Simulated Indicative Plot',
    confidence: site.landConfidence,
    dataSource: site.sourceType || 'GeoRenew Spatial Land Model v1.0',
    disclaimer:
      'Indicative estimate — field verification, cadastral survey, environmental impact clearance, and title verification required prior to project sanction.'
  };
}
