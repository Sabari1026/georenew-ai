// src/App.tsx — Global GeoRenew AI Root Application
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  GlobalLocation,
  GlobalEnvironmentalBundle,
  GlobalSiteAnalysis,
  UserPlanningConfig,
  DataStatus
} from './types';
import { fetchGlobalEnvironmentalBundle } from './services/globalDataService';
import {
  buildDefaultPlanningConfig,
  evaluateGlobalSite
} from './engines/globalAnalysisCoordinator';
import { getSavedSites } from './services/siteAssessmentService';

import { AppHeader, AppTab } from './components/AppHeader';
import { LeftSidebar } from './components/LeftSidebar';
import { MapView } from './components/MapView';
import { RightSidebar } from './components/RightSidebar';
import { SavedSitesDrawer } from './components/SavedSitesDrawer';
import { LocationReport } from './pages/LocationReport';
import { SiteExplorer } from './pages/SiteExplorer';
import { CompareSites } from './pages/CompareSites';
import { About } from './pages/About';
import { PrintReport } from './pages/PrintReport';

import './styles/global.css';
import './App.css';

const INITIAL_GLOBAL_LOCATION: GlobalLocation = {
  id: 'GLOBAL-MADURAI',
  name: 'Madurai',
  displayName: 'Madurai, Tamil Nadu, India',
  country: 'India',
  countryCode: 'IN',
  adminRegion: 'Tamil Nadu',
  district: 'Madurai',
  latitude: 9.9252,
  longitude: 78.1198,
  source: 'Global Default Starter'
};

export const App: React.FC = () => {
  const [currentLocation, setCurrentLocation] = useState<GlobalLocation>(INITIAL_GLOBAL_LOCATION);
  const [activeTab, setActiveTab] = useState<AppTab>('map');
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [printReportOpen, setPrintReportOpen] = useState(false);
  const [compareLocations, setCompareLocations] = useState<GlobalLocation[]>([]);
  const [savedSitesCount, setSavedSitesCount] = useState<number>(0);

  const [planningConfig, setPlanningConfig] = useState<UserPlanningConfig>(() =>
    buildDefaultPlanningConfig(INITIAL_GLOBAL_LOCATION)
  );

  const [environmentalBundle, setEnvironmentalBundle] = useState<GlobalEnvironmentalBundle | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const refreshSavedCount = useCallback(() => {
    setSavedSitesCount(getSavedSites().length);
  }, []);

  useEffect(() => {
    refreshSavedCount();
  }, [refreshSavedCount]);

  // Fetch worldwide environmental datasets whenever location changes (with AbortController cancellation)
  const loadGlobalData = useCallback(async (location: GlobalLocation) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsAnalyzing(true);
    try {
      const bundle = await fetchGlobalEnvironmentalBundle(location, controller.signal);
      if (!controller.signal.aborted) {
        setEnvironmentalBundle(bundle);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.error('Failed loading global environmental bundle:', err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsAnalyzing(false);
      }
    }
  }, []);

  useEffect(() => {
    loadGlobalData(currentLocation);
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [currentLocation, loadGlobalData]);

  // Handle selecting any worldwide location (search, map click, geolocation, atlas, bookmarks)
  const handleSelectLocation = useCallback((nextLoc: GlobalLocation) => {
    setCurrentLocation(nextLoc);
    setPlanningConfig((prev) => {
      const defaults = buildDefaultPlanningConfig(nextLoc);
      return {
        ...prev,
        solarTiltDeg: defaults.solarTiltDeg,
        solarAzimuthDeg: defaults.solarAzimuthDeg,
        currency: defaults.currency,
        electricityTariffPerKwh: defaults.electricityTariffPerKwh,
        electricityTariffInrPerKwh: defaults.electricityTariffPerKwh,
        isTariffUserEdited: false
      };
    });
  }, []);

  // Recompute deterministic solar, wind, land, decision & financial engines reactively
  const globalAnalysis: GlobalSiteAnalysis | null = useMemo(() => {
    if (!environmentalBundle) return null;
    if (environmentalBundle.location.id !== currentLocation.id) return null;
    return evaluateGlobalSite(environmentalBundle, planningConfig);
  }, [environmentalBundle, currentLocation.id, planningConfig]);

  // Auto-sync technology mode when a new location finishes analyzing and user hasn't locked technology
  const lastAutoTechLocationId = useRef<string | null>(null);
  useEffect(() => {
    if (globalAnalysis && lastAutoTechLocationId.current !== currentLocation.id) {
      lastAutoTechLocationId.current = currentLocation.id;
      const rec = globalAnalysis.decision.recommendation;
      const nextTech =
        rec === 'SOLAR'
          ? 'solar-only'
          : rec === 'WIND'
          ? 'wind-only'
          : 'solar-wind-combined';
      setPlanningConfig((prev) => (prev.technology === nextTech ? prev : { ...prev, technology: nextTech }));
    }
  }, [globalAnalysis, currentLocation.id]);

  const handleOpenCompare = useCallback((locs: GlobalLocation[]) => {
    setCompareLocations(locs);
    setActiveTab('compare');
  }, []);

  const primaryDataStatus: DataStatus =
    environmentalBundle?.weather.status === 'Unavailable'
      ? 'UNAVAILABLE'
      : environmentalBundle?.weather.provenanceStatus || 'LIVE DATA';

  return (
    <div className="app-root">
      <AppHeader
        currentLocation={currentLocation}
        onSelectLocation={handleSelectLocation}
        dataStatus={primaryDataStatus}
        savedSitesCount={savedSitesCount}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSavedDrawer={() => setSavedDrawerOpen(true)}
        onOpenPrintReport={() => setPrintReportOpen(true)}
      />

      <main className="app-workspace-body">
        {activeTab === 'map' && (
          <div className="three-column-dashboard-layout">
            {!isMapExpanded && (
              <LeftSidebar
                location={currentLocation}
                analysis={globalAnalysis}
                isAnalyzing={isAnalyzing}
                onRefreshData={() => loadGlobalData(currentLocation)}
                onSavedChange={refreshSavedCount}
              />
            )}

            <section className="center-map-column">
              <MapView
                currentLocation={currentLocation}
                analysis={globalAnalysis}
                isAnalyzing={isAnalyzing}
                onSelectLocation={handleSelectLocation}
                isMapExpanded={isMapExpanded}
                onToggleExpand={() => setIsMapExpanded(!isMapExpanded)}
              />
            </section>

            {!isMapExpanded && (
              <RightSidebar
                location={currentLocation}
                config={planningConfig}
                analysis={globalAnalysis}
                isAnalyzing={isAnalyzing}
                onChangeConfig={setPlanningConfig}
                onOpenPrintReport={() => setPrintReportOpen(true)}
                onOpenFullReport={() => setActiveTab('report')}
              />
            )}
          </div>
        )}

        {activeTab === 'report' && (
          <LocationReport
            analysis={globalAnalysis}
            config={planningConfig}
            isAnalyzing={isAnalyzing}
            onGoToMap={() => setActiveTab('map')}
            onOpenPrintReport={() => setPrintReportOpen(true)}
          />
        )}

        {activeTab === 'explorer' && (
          <SiteExplorer
            onSelectLocation={handleSelectLocation}
            onGoToMap={() => setActiveTab('map')}
            onCompareLocations={handleOpenCompare}
          />
        )}

        {activeTab === 'compare' && (
          <CompareSites
            initialLocations={compareLocations}
            sharedConfig={planningConfig}
            onSelectLocation={handleSelectLocation}
            onGoToMap={() => setActiveTab('map')}
          />
        )}

        {activeTab === 'about' && <About />}
      </main>

      <SavedSitesDrawer
        isOpen={savedDrawerOpen}
        onClose={() => {
          setSavedDrawerOpen(false);
          refreshSavedCount();
        }}
        onSelectLocation={handleSelectLocation}
        onCompareLocations={handleOpenCompare}
      />

      {printReportOpen && (
        <PrintReport
          analysis={globalAnalysis}
          config={planningConfig}
          onClose={() => setPrintReportOpen(false)}
        />
      )}
    </div>
  );
};

export default App;
