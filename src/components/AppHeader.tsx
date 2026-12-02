// src/components/AppHeader.tsx
import React, { useState } from 'react';
import { Sun, Wind, Bookmark, Moon, SunMedium, Layers, BarChart2, Info, Compass, FileBarChart } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { GlobalLocation, DataStatus } from '../types';
import './AppHeader.css';

export type AppTab = 'map' | 'report' | 'explorer' | 'compare' | 'about';

interface AppHeaderProps {
  currentLocation: GlobalLocation;
  onSelectLocation: (location: GlobalLocation) => void;
  dataStatus: DataStatus;
  savedSitesCount: number;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onOpenSavedDrawer: () => void;
  onOpenPrintReport: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentLocation,
  onSelectLocation,
  dataStatus,
  savedSitesCount,
  activeTab,
  setActiveTab,
  onOpenSavedDrawer,
  onOpenPrintReport
}) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [showProfileModal, setShowProfileModal] = useState(false);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  };

  return (
    <header className="app-header no-print">
      <div className="header-brand-section">
        <div className="brand-logo-container" onClick={() => setActiveTab('map')}>
          <div className="logo-icon-wrapper">
            <Sun className="logo-sun" size={20} />
            <Wind className="logo-wind" size={16} />
          </div>
          <div className="brand-text">
            <div className="brand-title">
              <span>GeoRenew</span> <span className="brand-ai">AI</span>
            </div>
            <div className="brand-subtitle">Global Renewable Energy Intelligence</div>
          </div>
        </div>
      </div>

      <div className="header-search-section">
        <SearchBar onSelectLocation={onSelectLocation} currentLocation={currentLocation} />
      </div>

      <nav className="header-nav-tabs">
        <button
          className={`nav-tab-btn ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => setActiveTab('map')}
          title="Global Interactive Map Studio"
        >
          <Compass size={16} />
          <span>Map Studio</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'report' ? 'active' : ''}`}
          onClick={() => setActiveTab('report')}
          title="12-Section Global Analysis & Charts"
        >
          <FileBarChart size={16} />
          <span>Analytics</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'explorer' ? 'active' : ''}`}
          onClick={() => setActiveTab('explorer')}
          title="Curated Benchmark Atlas & Global Quick Picks"
        >
          <Layers size={16} />
          <span>Atlas</span>
          <span className="tab-pill">200</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'compare' ? 'active' : ''}`}
          onClick={() => setActiveTab('compare')}
          title="Compare Global Locations"
        >
          <BarChart2 size={16} />
          <span>Compare</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'about' ? 'active' : ''}`}
          onClick={() => setActiveTab('about')}
          title="Methodology, Sources & Disclaimers"
        >
          <Info size={16} />
          <span>About</span>
        </button>
      </nav>

      <div className="header-actions-section">
        <div className="status-indicator-pill" title={`Primary Telemetry Feed: ${dataStatus}`}>
          <span
            className={`pulse-dot ${
              dataStatus === 'LIVE DATA'
                ? 'pulse-live'
                : dataStatus === 'UNAVAILABLE'
                ? 'pulse-unavailable'
                : 'pulse-cached'
            }`}
          />
          <span className="status-label">{dataStatus}</span>
        </div>

        <button
          className="header-action-btn"
          onClick={onOpenPrintReport}
          title="Export / Print Feasibility Dossier"
        >
          Dossier
        </button>

        <button
          className="header-action-btn saved-btn"
          onClick={onOpenSavedDrawer}
          title="View Saved Global Locations"
        >
          <Bookmark size={17} />
          {savedSitesCount > 0 && <span className="counter-badge">{savedSitesCount}</span>}
        </button>

        <button
          className="header-action-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? <Moon size={17} /> : <SunMedium size={17} />}
        </button>

        <button
          className="header-profile-btn"
          onClick={() => setShowProfileModal(!showProfileModal)}
          title="Platform Mode & Workspace Info"
        >
          <span className="avatar-initials">GA</span>
        </button>

        {showProfileModal && (
          <div className="profile-popover">
            <div className="popover-header">
              <strong>Global Intelligence Mode</strong>
              <span className="badge badge-live">Frontend Only</span>
            </div>
            <p className="popover-meta">
              Workspace: <em>Worldwide Coordinate Screening</em>
            </p>
            <div className="popover-stats">
              <div>
                <span>Active Location:</span> <strong>{currentLocation.name}</strong>
              </div>
              <div>
                <span>Country:</span> <strong>{currentLocation.country}</strong>
              </div>
              <div>
                <span>Saved Bookmarks:</span> <strong>{savedSitesCount}</strong>
              </div>
            </div>
            <div className="popover-footer">
              <button className="btn btn-sm btn-outline" onClick={() => setShowProfileModal(false)}>
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
