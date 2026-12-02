// src/components/GlobalAnalysisCharts.tsx
import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import { GlobalSiteAnalysis } from '../types';
import { formatCurrency } from '../utils/unitConversions';
import { DataStatusBadge } from './DataStatusBadge';

interface GlobalAnalysisChartsProps {
  analysis: GlobalSiteAnalysis;
  compact?: boolean;
}

export const GlobalAnalysisCharts: React.FC<GlobalAnalysisChartsProps> = ({
  analysis,
  compact = false
}) => {
  const { bundle, solar, wind, land, decision, profitability } = analysis;
  const chartHeight = compact ? 180 : 230;

  const monthlySeries = bundle.historical.months.map((m, idx) => ({
    month: m.month,
    solarGhi: m.solarGhiKwhM2Day,
    wind10m: m.windSpeed10mMps,
    wind100m: m.windSpeed100mMps,
    tempC: m.tempMeanC,
    solarMwh: solar.monthlyEnergyKwh[idx] !== null ? Number(((solar.monthlyEnergyKwh[idx] as number) / 1000).toFixed(1)) : null,
    windMwh: wind.monthlyEnergyKwh[idx] !== null ? Number(((wind.monthlyEnergyKwh[idx] as number) / 1000).toFixed(1)) : null
  }));

  const comparisonData = [
    {
      metric: 'Resource Score',
      Solar: solar.solarScore,
      Wind: wind.windScore
    },
    {
      metric: 'Land Suitability',
      Solar: land.solarLandScore,
      Wind: land.windLandScore
    },
    {
      metric: 'Weighted Overall',
      Solar: decision.solarWeightedScore,
      Wind: decision.windWeightedScore
    }
  ];

  const tooltipStyle = {
    backgroundColor: 'var(--bg-surface)',
    borderColor: 'var(--border-medium)',
    fontSize: '12px',
    borderRadius: '8px'
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: compact ? '1fr' : 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '16px'
      }}
    >
      {/* 1. Monthly Solar Irradiation */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontSize: 13 }}>Monthly Solar Irradiation (kWh/m²/day)</h4>
          <DataStatusBadge provenance={bundle.historical.provenance} compact />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <AreaChart data={monthlySeries} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area
              type="monotone"
              dataKey="solarGhi"
              name="GHI (kWh/m²/d)"
              stroke="#d97706"
              fill="#fbbf24"
              fillOpacity={0.3}
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* 2. Monthly Wind Speed */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontSize: 13 }}>Monthly Wind Speed: 10m vs 100m (m/s)</h4>
          <DataStatusBadge provenance={bundle.historical.provenance} compact />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <LineChart data={monthlySeries} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="wind100m" name="100m Hub (m/s)" stroke="#0284c7" strokeWidth={2} dot={false} connectNulls />
            <Line type="monotone" dataKey="wind10m" name="10m Surface (m/s)" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 3" dot={false} connectNulls />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* 3. Temperature Variation */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontSize: 13 }}>Monthly Mean Temperature (°C)</h4>
          <DataStatusBadge provenance={bundle.historical.provenance} compact />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <AreaChart data={monthlySeries} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Area
              type="monotone"
              dataKey="tempC"
              name="Mean Temp (°C)"
              stroke="#dc2626"
              fill="#f87171"
              fillOpacity={0.2}
              connectNulls
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* 4. Estimated Monthly Electricity Generation */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontSize: 13 }}>Estimated Monthly Generation (MWh)</h4>
          <DataStatusBadge status="MODELLED ESTIMATE" compact />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart data={monthlySeries} margin={{ top: 6, right: 10, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="solarMwh" name="Solar PV (MWh)" fill="#f59e0b" radius={[3, 3, 0, 0]} />
            <Bar dataKey="windMwh" name="Wind Farm (MWh)" fill="#0284c7" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 5. Solar vs Wind Comparison */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontSize: 13 }}>Solar vs Wind Suitability Breakdown (0–100)</h4>
          <DataStatusBadge status="MODELLED ESTIMATE" compact />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <BarChart data={comparisonData} margin={{ top: 6, right: 10, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
            <XAxis dataKey="metric" tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Bar dataKey="Solar" fill="#eab308" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Wind" fill="#0284c7" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 6. Estimated Cumulative Investment Return */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h4 style={{ fontSize: 13 }}>Cumulative Investment Return ({profitability.currency})</h4>
          <DataStatusBadge provenance={profitability.provenance} compact />
        </div>
        <ResponsiveContainer width="100%" height={chartHeight}>
          <AreaChart data={profitability.cumulativeCashFlowSeries} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-light)" />
            <XAxis dataKey="year" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              formatter={(val: number) => [formatCurrency(val, profitability.currency, true), 'Cumulative Net']}
              contentStyle={tooltipStyle}
            />
            <ReferenceLine y={0} stroke="var(--text-subtle)" strokeDasharray="3 3" />
            <Area
              type="monotone"
              dataKey="cumulativeNet"
              name="Cumulative Cash Flow"
              stroke="#059669"
              fill="#10b981"
              fillOpacity={0.25}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
