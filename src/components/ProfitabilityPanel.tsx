// src/components/ProfitabilityPanel.tsx
import React from 'react';
import { IndianRupee, DollarSign, Info } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { ProfitabilityResult, UserPlanningConfig } from '../types';
import { formatCurrency } from '../utils/unitConversions';
import { DataStatusBadge } from './DataStatusBadge';
import './ProfitabilityPanel.css';

interface ProfitabilityPanelProps {
  profitability: ProfitabilityResult;
  config: UserPlanningConfig;
}

export const ProfitabilityPanel: React.FC<ProfitabilityPanelProps> = ({
  profitability,
  config
}) => {
  const { currency } = profitability;

  return (
    <div className="profitability-panel-card ui-card">
      <div className="card-header-row">
        <div className="header-title-group">
          {currency === 'INR' ? (
            <IndianRupee size={16} className="section-icon" />
          ) : (
            <DollarSign size={16} className="section-icon" />
          )}
          <h4>Global Profitability ({currency})</h4>
        </div>
        <DataStatusBadge provenance={profitability.provenance} compact />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span className="tariff-tag">
          Tariff: {config.electricityTariffPerKwh} {currency}/kWh{' '}
          {config.isTariffUserEdited ? '(User Input)' : '(Illustrative)'}
        </span>
        {profitability.lcoePerKwh !== null && (
          <span className="tariff-tag">
            LCOE: {profitability.lcoePerKwh} {currency}/kWh
          </span>
        )}
      </div>

      {/* Primary KPI Metrics Grid */}
      <div className="financial-kpi-grid">
        <div className="kpi-box capex-box">
          <span className="kpi-lbl">Estimated CAPEX</span>
          <strong className="kpi-val">{formatCurrency(profitability.totalCapex, currency)}</strong>
          <span className="kpi-sub">Illustrative outlay</span>
        </div>

        <div className="kpi-box cashflow-box">
          <span className="kpi-lbl">Net Annual Cash Flow</span>
          <strong className="kpi-val">{formatCurrency(profitability.netAnnualCashFlow, currency)}</strong>
          <span className="kpi-sub">Rev − OPEX{profitability.annualDebtService > 0 ? ' − Debt' : ''}</span>
        </div>

        <div className="kpi-box payback-box">
          <span className="kpi-lbl">Simple Payback</span>
          <strong className="kpi-val">
            {profitability.simplePaybackYears !== null
              ? `${profitability.simplePaybackYears} yrs`
              : 'N/A'}
          </strong>
          <span className="kpi-sub">
            {profitability.simplePaybackYears !== null ? 'Unlevered recovery' : 'Negative flow'}
          </span>
        </div>

        <div className="kpi-box roi-box">
          <span className="kpi-lbl">{config.projectLifetimeYears}-Yr ROI</span>
          <strong className="kpi-val">
            {profitability.estimatedRoiPercent > 0
              ? `+${profitability.estimatedRoiPercent}%`
              : `${profitability.estimatedRoiPercent}%`}
          </strong>
          <span className="kpi-sub">Lifetime return</span>
        </div>
      </div>

      {/* Financial Breakdown Table */}
      <div className="breakdown-table">
        <div className="table-row">
          <span className="row-label">Annual Gross Revenue</span>
          <strong className="row-value">
            {formatCurrency(profitability.annualGrossRevenue, currency)}
          </strong>
        </div>

        <div className="table-row">
          <span className="row-label">Annual OPEX ({config.annualOmPercent}%)</span>
          <strong className="row-value">
            {formatCurrency(profitability.annualOpex, currency)}
          </strong>
        </div>

        {profitability.annualDebtService > 0 && (
          <div className="table-row">
            <span className="row-label">Annual Debt Service ({config.debtSharePercent}%)</span>
            <strong className="row-value">
              {formatCurrency(profitability.annualDebtService, currency)}
            </strong>
          </div>
        )}
      </div>

      {/* Cumulative Cash Flow Curve */}
      <div className="chart-container-section">
        <div className="chart-header">
          <span className="chart-title">Cumulative Cash-Flow Projection</span>
          <span className="chart-unit">({currency})</span>
        </div>
        <div className="chart-render-area">
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart
              data={profitability.cumulativeCashFlowSeries}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="cfGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="year" tick={{ fontSize: 9 }} stroke="var(--text-subtle)" />
              <YAxis tick={{ fontSize: 9 }} stroke="var(--text-subtle)" />
              <Tooltip
                formatter={(val: number) => [formatCurrency(val, currency, true), 'Cumulative Net']}
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-medium)',
                  fontSize: '11px'
                }}
              />
              <ReferenceLine y={0} stroke="var(--text-subtle)" strokeDasharray="3 3" />
              <Area
                type="monotone"
                dataKey="cumulativeNet"
                stroke="#059669"
                fill="url(#cfGradient)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="unit-clarity-notice" style={{ marginTop: 8 }}>
        <Info size={12} className="info-icon" />
        <span>
          Modelled screening estimate — not a binding EPC quote or bankable PPA offer. Adjust tariff &amp; financing above.
        </span>
      </div>
    </div>
  );
};
