// src/components/DataStatusBadge.tsx
import React from 'react';
import { DataProvenanceTag, DataStatus } from '../types';

interface DataStatusBadgeProps {
  provenance?: DataProvenanceTag;
  status?: DataStatus;
  cached?: boolean;
  compact?: boolean;
}

function getBadgeClass(status: DataStatus): string {
  switch (status) {
    case 'LIVE DATA':
      return 'badge-live';
    case 'HISTORICAL DATA':
      return 'badge-historical';
    case 'MODELLED ESTIMATE':
      return 'badge-modelled';
    case 'SIMULATED RESULT':
      return 'badge-simulated';
    default:
      return 'badge-unavailable';
  }
}

export const DataStatusBadge: React.FC<DataStatusBadgeProps> = ({
  provenance,
  status,
  cached,
  compact = false
}) => {
  const effectiveStatus = provenance?.status || status || 'UNAVAILABLE';
  const isCached = cached ?? provenance?.cached ?? false;
  const titleParts = [
    provenance?.source ? `Source: ${provenance.source}` : '',
    provenance?.retrievedAt
      ? `Retrieved: ${new Date(provenance.retrievedAt).toLocaleString()}`
      : '',
    provenance?.note || ''
  ].filter(Boolean);

  return (
    <span
      className={`badge ${getBadgeClass(effectiveStatus)}`}
      title={titleParts.join(' | ') || effectiveStatus}
      style={{ fontSize: compact ? '9px' : '10px', padding: compact ? '2px 6px' : '3px 8px' }}
    >
      {effectiveStatus}
      {isCached ? ' • CACHED' : ''}
    </span>
  );
};
