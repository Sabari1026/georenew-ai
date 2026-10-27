// src/components/RightSidebar.tsx
import React from 'react';
import { FileText, Printer } from 'lucide-react';
import { SiteAssessment, UserPlanningConfig, CalculationResult } from '../types';
import { FeasibilityCard } from './FeasibilityCard';
import { CapacityPlanner } from './CapacityPlanner';
import { EnergyComparison } from './EnergyComparison';
import { ProfitabilityPanel } from './ProfitabilityPanel';
import './RightSidebar.css';

interface RightSidebarProps {
  site: SiteAssessment;
  config: UserPlanningConfig;
  calculation: CalculationResult;
  onChangeConfig: (newConfig: UserPlanningConfig) => void;
  onOpenPrintReport: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  site,
  config,
  calculation,
  onChangeConfig,
  onOpenPrintReport
}) => {
  return (
    <aside className="right-sidebar-container no-print">
      {/* 1. Feasibility & Recommendation Card */}
      <FeasibilityCard site={site} />

      {/* 2. Interactive Capacity Planner */}
      <CapacityPlanner
        site={site}
        config={config}
        calculation={calculation}
        onChangeConfig={onChangeConfig}
      />

      {/* 3. Before vs Current Energy Comparison */}
      <EnergyComparison calculation={calculation} config={config} />

      {/* 4. Profitability & Financial Economics */}
      <ProfitabilityPanel calculation={calculation} config={config} />

      {/* 5. Dossier Export Button */}
      <button className="btn btn-outline dossier-btn" onClick={onOpenPrintReport}>
        <Printer size={15} />
        <span>Export Investment Feasibility Dossier</span>
      </button>
    </aside>
  );
};
