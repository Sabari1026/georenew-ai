// src/components/ProfitabilityPanel.tsx
import React from 'react';
import {
  IndianRupee,
  TrendingUp,
  Percent,
  Clock,
  AlertCircle,
  BarChart2,
  HelpCircle
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { CalculationResult, UserPlanningConfig } from '../types';
import './ProfitabilityPanel.css';

interface ProfitabilityPanelProps {
  calculation: CalculationResult;
  config: UserPlanningConfig;
}

export const ProfitabilityPanel: React.FC<ProfitabilityPanelProps> = ({
  calculation,
  config
}) => {
  // Generate 10-year cumulative cash-flow projection dataset
  const cashFlowProjection = Array.from({ length: 11 }, (_, year) => {
    if (year === 0) {
      return {
        year: 'Yr 0',
        cumulativeNetInrCr: Number((-calculation.estimatedCapexInr / 10000000).toFixed(2))
      };
    }
    const cumulativeReturn =
      calculation.estimatedAnnualCashFlowInr * year - calculation.estimatedCapexInr;
    return {
      year: `Yr ${year}`,
      cumulativeNetInrCr: Number((cumulativeReturn / 10000000).toFixed(2))
    };
  });

  const formatInrCr = (amountInr: number) => {
    const cr = amountInr / 10000000;
    if (cr >= 1) {
      return `₹${cr.toFixed(2)} Cr`;
    }
    const lakhs = amountInr / 100000;
    return `₹${lakhs.toFixed(1)} Lakh`;
  };

  return (
    <div className="profitability-panel-card ui-card">
      <div className="card-header-row">
        <div className="header-title-group">
          <IndianRupee size={16} className="section-icon" />
          <h4>Profitability & Financial Economics</h4>
        </div>
        <span className="tariff-tag">Tariff: ₹{config.electricityTariffInrPerKwh.toFixed(2)}/kWh</span>
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="financial-kpi-grid">
        <div className="kpi-box capex-box">
          <span className="kpi-lbl">Estimated Capex</span>
          <strong className="kpi-val">{formatInrCr(calculation.estimatedCapexInr)}</strong>
          <span className="kpi-sub">Total Capital Outlay</span>
        </div>

        <div className="kpi-box cashflow-box">
          <span className="kpi-lbl">Annual Cash Flow</span>
          <strong className="kpi-val">{formatInrCr(calculation.estimatedAnnualCashFlowInr)}</strong>
          <span className="kpi-sub">Gross Rev − O&M</span>
        </div>

        <div className="kpi-box payback-box">
          <span className="kpi-lbl">Simple Payback</span>
          <strong className="kpi-val">
            {calculation.simplePaybackYears !== null
              ? `${calculation.simplePaybackYears} yrs`
              : 'N/A'}
          </strong>
          <span className="kpi-sub">
            {calculation.simplePaybackYears !== null ? 'Capex recovery' : 'Negative flow'}
          </span>
        </div>

        <div className="kpi-box roi-box">
          <span className="kpi-lbl">25-Yr Project ROI</span>
          <strong className="kpi-val">
            {calculation.roi25YearPercent > 0 ? `+${calculation.roi25YearPercent}%` : '0%'}
          </strong>
          <span className="kpi-sub">Lifetime Net Gain</span>
        </div>
      </div>

      {/* Financial Breakdown Table */}
      <div className="breakdown-table">
        <div className="table-row">
          <span className="row-label">Installed Renewable Capacity</span>
          <strong className="row-value">
            {calculation.totalInstalledCapacityKw >= 1000
              ? `${(calculation.totalInstalledCapacityKw / 1000).toFixed(2)} MW`
              : `${calculation.totalInstalledCapacityKw} kW`}
          </strong>
        </div>

        <div className="table-row">
          <span className="row-label">Annual Gross Electricity Value</span>
          <strong className="row-value">
            {formatInrCr(calculation.estimatedAnnualGrossRevenueInr)}
          </strong>
        </div>

        <div className="table-row">
          <span className="row-label">Annual Operations & Maintenance (1.5%)</span>
          <strong className="row-value">
            {formatInrCr(calculation.estimatedAnnualOmInr)}
          </strong>
        </div>
      </div>

      {/* 10-Year Cumulative Cash Flow Curve */}
      <div className="chart-container-section">
        <div className="chart-header">
          <span className="chart-title">10-Year Cumulative Cash-Flow Projection</span>
          <span className="chart-unit">(₹ Crores)</span>
        </div>
        <div className="chart-render-area">
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={cashFlowProjection} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="cfGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="year" tick={{ fontSize: 9 }} stroke="var(--text-subtle)" />
              <YAxis tick={{ fontSize: 9 }} stroke="var(--text-subtle)" />
              <Tooltip
                formatter={(val: any) => [`₹${val} Cr`, 'Net Cumulative']}
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-medium)',
                  fontSize: '11px',
                  borderRadius: '6px'
                }}
              />
              <ReferenceLine y={0} stroke="#ef4444" strokeDasharray="3 3" />
              <Area
                type="monotone"
                dataKey="cumulativeNetInrCr"
                stroke="#059669"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#cfGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Financial Assumptions & Bankability Disclaimer */}
      <div className="financial-disclaimer-notice">
        <AlertCircle size={12} className="notice-icon" />
        <p>
          <strong>Illustrative Decision-Support Model:</strong> Gross electricity value assumes 100% of generated power is dispatched or credited under a bilateral PPA / Net-metering scheme. Actual returns depend on grid availability, DISCOM banking charges, wheeling losses, and debt terms.
        </p>
      </div>
    </div>
  );
};
