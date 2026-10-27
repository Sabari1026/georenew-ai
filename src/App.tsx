// src/App.tsx
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { SiteAssessment, UserPlanningConfig, WeatherData, DataFreshnessStatus } from './types';
import { siteAssessmentsData } from './data/siteAssessmentsData';
import { calculateRenewablePlan } from './data/assessmentEngine';
import { fetchLiveWeather } from './services/weatherService';
import { getSavedSites } from './services/siteAssessmentService';

import { AppHeader } from './components/AppHeader';
import { LeftSidebar } from './components/LeftSidebar';
import { MapView } from './components/MapView';
import { RightSidebar } from './components/RightSidebar';
import { SavedSitesDrawer } from './components/SavedSitesDrawer';
import { SiteExplorer } from './pages/SiteExplorer';
import { CompareSites } from './pages/CompareSites';
import { About } from './pages/About';
import { PrintReport } from './pages/PrintReport';

import './styles/global.css';
import './App.css';

export const App: React.FC = () => {
  // 1. Core State
  // Default to Bhadla Solar Basin (IN-SITE-011) or Muppandal (IN-SITE-001)
  const [currentSite, setCurrentSite] = useState<SiteAssessment>(() => siteAssessmentsData[10] || siteAssessmentsData[0]);
  const [activeTab, setActiveTab] = useState<'map' | 'explorer' | 'compare' | 'about'>('map');
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [printReportOpen, setPrintReportOpen] = useState(false);
  const [compareSiteIds, setCompareSiteIds] = useState<string[]>(['IN-SITE-011', 'IN-SITE-001']);
  const [savedSitesCount, setSavedSitesCount] = useState<number>(0);

  // 2. Weather State
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState<boolean>(false);
  const [weatherStatus, setWeatherStatus] = useState<DataFreshnessStatus>('Demo');

  // Update saved sites count
  const refreshSavedCount = useCallback(() => {
    setSavedSitesCount(getSavedSites().length);
  }, []);

  useEffect(() => {
    refreshSavedCount();
  }, [refreshSavedCount]);

  // 3. User Capacity Planner Configuration
  const [planningConfig, setPlanningConfig] = useState<UserPlanningConfig>(() => ({
    technology:
      currentSite.primaryTechnology === 'Wind'
        ? 'wind-only'
        : currentSite.primaryTechnology === 'Both'
        ? 'solar-wind-combined'
        : 'solar-only',
    solarPanelCount: 25,
    solarPanelWattageW: 550,
    solarSpecificYieldKwhPerKwp: Math.round(currentSite.solarGhiKwhM2Day * 365 * 0.78),
    solarLandRequirementHaPerMw: 1.6,
    windTurbineCount: 20,
    windTurbineRatedKw: 2000,
    windCapacityFactorPercent: Math.round(
      Math.max(20, Math.min(42, ((currentSite.windSpeed100mMps - 3.5) / 5.5) * 22 + 20))
    ),
    windLandRequirementHaPerTurbine: 3.5,
    userAvailableLandHa: currentSite.landAreaHectares,
    electricityTariffInrPerKwh: currentSite.assumedTariffInrPerKwh || 3.35,
    projectLifetimeYears: 25
  }));

  // Synchronize planner defaults when selected site changes
  const handleSelectSite = useCallback((site: SiteAssessment) => {
    setCurrentSite(site);
    setPlanningConfig((prev) => ({
      ...prev,
      technology:
        site.primaryTechnology === 'Wind'
          ? 'wind-only'
          : site.primaryTechnology === 'Both'
          ? 'solar-wind-combined'
          : 'solar-only',
      solarSpecificYieldKwhPerKwp: Math.round(site.solarGhiKwhM2Day * 365 * 0.78),
      windCapacityFactorPercent: Math.round(
        Math.max(20, Math.min(42, ((site.windSpeed100mMps - 3.5) / 5.5) * 22 + 20))
      ),
      userAvailableLandHa: site.landAreaHectares,
      electricityTariffInrPerKwh: site.assumedTariffInrPerKwh || 3.35
    }));
  }, []);

  // Fetch live meteorological telemetry for the selected site
  const loadWeatherData = useCallback(async (lat: number, lng: number, ghi: number, wind: number) => {
    setIsLoadingWeather(true);
    try {
      const data = await fetchLiveWeather(lat, lng, ghi, wind);
      setWeather(data);
      setWeatherStatus(data.status);
    } catch {
      setWeatherStatus('Unavailable');
    } finally {
      setIsLoadingWeather(false);
    }
  }, []);

  useEffect(() => {
    loadWeatherData(
      currentSite.latitude,
      currentSite.longitude,
      currentSite.solarGhiKwhM2Day,
      currentSite.windSpeed10mMps
    );
  }, [currentSite, loadWeatherData]);

  // 4. Reactive Renewable & Financial Calculation Engine
  const calculationResult = useMemo(() => {
    return calculateRenewablePlan(currentSite, planningConfig, weather);
  }, [currentSite, planningConfig, weather]);

  const handleOpenCompare = (siteIds: string[]) => {
    setCompareSiteIds(siteIds);
    setActiveTab('compare');
  };

  return (
    <div className="app-root">
      {/* Top Application Header */}
      <AppHeader
        currentSite={currentSite}
        onSelectSite={handleSelectSite}
        weatherStatus={weatherStatus}
        savedSitesCount={savedSitesCount}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSavedDrawer={() => setSavedDrawerOpen(true)}
        onOpenPrintReport={() => setPrintReportOpen(true)}
      />

      {/* Main Workspace Body */}
      <main className="app-workspace-body">
        {activeTab === 'map' && (
          <div className="three-column-dashboard-layout">
            {/* Column A: Left Sidebar — Weather & Land Intelligence */}
            {!isMapExpanded && (
              <LeftSidebar
                site={currentSite}
                weather={weather}
                isLoadingWeather={isLoadingWeather}
                onRefreshWeather={() =>
                  loadWeatherData(
                    currentSite.latitude,
                    currentSite.longitude,
                    currentSite.solarGhiKwhM2Day,
                    currentSite.windSpeed10mMps
                  )
                }
                onSavedChange={refreshSavedCount}
              />
            )}

            {/* Column B: Center Interactive Leaflet GIS Map */}
            <section className="center-map-column">
              <MapView
                currentSite={currentSite}
                onSelectSite={handleSelectSite}
                isMapExpanded={isMapExpanded}
                onToggleExpand={() => setIsMapExpanded(!isMapExpanded)}
              />
            </section>

            {/* Column C: Right Sidebar — Feasibility & Recommendation Panel */}
            {!isMapExpanded && (
              <RightSidebar
                site={currentSite}
                config={planningConfig}
                calculation={calculationResult}
                onChangeConfig={setPlanningConfig}
                onOpenPrintReport={() => setPrintReportOpen(true)}
              />
            )}
          </div>
        )}

        {/* Tab 2: 200 Sites Explorer & Multi-Criteria Filtering */}
        {activeTab === 'explorer' && (
          <SiteExplorer
            onSelectSite={handleSelectSite}
            onGoToMap={() => setActiveTab('map')}
            onCompareSites={handleOpenCompare}
          />
        )}

        {/* Tab 3: Comparative Benchmarking Matrix */}
        {activeTab === 'compare' && (
          <CompareSites
            initialSiteIds={compareSiteIds}
            onSelectSite={handleSelectSite}
            onGoToMap={() => setActiveTab('map')}
          />
        )}

        {/* Tab 4: Methodology & Disclaimers */}
        {activeTab === 'about' && <About />}
      </main>

      {/* Slide-out Drawer for Saved Sites */}
      <SavedSitesDrawer
        isOpen={savedDrawerOpen}
        onClose={() => {
          setSavedDrawerOpen(false);
          refreshSavedCount();
        }}
        onSelectSite={handleSelectSite}
        onCompareSites={handleOpenCompare}
      />

      {/* Printable Feasibility Dossier Modal */}
      {printReportOpen && (
        <PrintReport
          site={currentSite}
          config={planningConfig}
          calculation={calculationResult}
          weather={weather}
          onClose={() => setPrintReportOpen(false)}
        />
      )}
    </div>
  );
};

export default App;
