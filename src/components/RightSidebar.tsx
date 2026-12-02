// src/components/RightSidebar.tsx
import React from 'react';
import { Printer, BarChart3 } from 'lucide-react';
import { GlobalLocation, GlobalSiteAnalysis, UserPlanningConfig } from '../types';
import { FeasibilityCard } from './FeasibilityCard';
import { CapacityPlanner } from './CapacityPlanner';
import { EnergyComparison } from './EnergyComparison';
import { ProfitabilityPanel } from './ProfitabilityPanel';
import './RightSidebar.css';

interface RightSidebarProps {
  location: GlobalLocation;
  config: UserPlanningConfig;
  analysis: GlobalSiteAnalysis | null;
  isAnalyzing: boolean;
  onChangeConfig: (newConfig: UserPlanningConfig) => void;
  onOpenPrintReport: () => void;
  onOpenFullReport: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  location,
  config,
  analysis,
  isAnalyzing,
  onChangeConfig,
  onOpenPrintReport,
  onOpenFullReport
}) => {
  if (isAnalyzing && !analysis) {
    return (
      <aside className="right-sidebar-container no-print">
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="skeleton-pulse" style={{ height: 24, width: '70%' }} />
          <div className="skeleton-pulse" style={{ height: 64, width: '100%' }} />
          <div className="skeleton-pulse" style={{ height: 110, width: '100%' }} />
          <div className="skeleton-pulse" style={{ height: 140, width: '100%' }} />
        </div>
      </aside>
    );
  }

  if (!analysis) {
    return (
      <aside className="right-sidebar-container no-print">
        <div className="ui-card">
          <h4>Select Any Global Location</h4>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
            Search a city, country, or coordinate, or click anywhere on the world map to compute solar, wind, land, and financial intelligence.
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside className="right-sidebar-container no-print">
      <FeasibilityCard decision={analysis.decision} />

      <CapacityPlanner
        location={location}
        config={config}
        analysis={analysis}
        onChangeConfig={onChangeConfig}
      />

      <EnergyComparison analysis={analysis} config={config} />

      <ProfitabilityPanel profitability={analysis.profitability} config={config} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="btn btn-primary dossier-btn" onClick={onOpenFullReport}>
          <BarChart3 size={15} />
          <span>Open 12-Section Global Report &amp; Charts</span>
        </button>

        <button className="btn btn-outline dossier-btn" onClick={onOpenPrintReport}>
          <Printer size={15} />
          <span>Export / Print Feasibility Dossier</span>
        </button>
      </div>
    </aside>
  );
};
