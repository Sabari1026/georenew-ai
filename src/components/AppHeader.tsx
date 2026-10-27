// src/components/AppHeader.tsx
import React, { useState } from 'react';
import { Sun, Wind, MapPin, Bookmark, Moon, SunMedium, Layers, BarChart2, Info, Compass } from 'lucide-react';
import { SearchBar } from './SearchBar';
import { SiteAssessment, DataFreshnessStatus } from '../types';
import './AppHeader.css';

interface AppHeaderProps {
  currentSite: SiteAssessment;
  onSelectSite: (site: SiteAssessment) => void;
  weatherStatus: DataFreshnessStatus;
  savedSitesCount: number;
  activeTab: 'map' | 'explorer' | 'compare' | 'about';
  setActiveTab: (tab: 'map' | 'explorer' | 'compare' | 'about') => void;
  onOpenSavedDrawer: () => void;
  onOpenPrintReport: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentSite,
  onSelectSite,
  weatherStatus,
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
            <div className="brand-subtitle">India Renewable Energy Intelligence</div>
          </div>
        </div>
      </div>

      <div className="header-search-section">
        <SearchBar onSelectSite={onSelectSite} currentSite={currentSite} />
      </div>

      <nav className="header-nav-tabs">
        <button
          className={`nav-tab-btn ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => setActiveTab('map')}
          title="Interactive Map Studio"
        >
          <Compass size={16} />
          <span>Map Studio</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'explorer' ? 'active' : ''}`}
          onClick={() => setActiveTab('explorer')}
          title="200 Sites Explorer"
        >
          <Layers size={16} />
          <span>Site Explorer</span>
          <span className="tab-pill">200</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'compare' ? 'active' : ''}`}
          onClick={() => setActiveTab('compare')}
          title="Compare Multiple Sites"
        >
          <BarChart2 size={16} />
          <span>Compare</span>
        </button>

        <button
          className={`nav-tab-btn ${activeTab === 'about' ? 'active' : ''}`}
          onClick={() => setActiveTab('about')}
          title="Methodology & Disclaimers"
        >
          <Info size={16} />
          <span>About</span>
        </button>
      </nav>

      <div className="header-actions-section">
        {/* Weather data status indicator */}
        <div className="status-indicator-pill" title={`Data Feed Status: ${weatherStatus}`}>
          <span className={`pulse-dot pulse-${weatherStatus.toLowerCase()}`}></span>
          <span className="status-label">{weatherStatus === 'Live' ? 'Live API' : weatherStatus}</span>
        </div>

        {/* Print Feasibility Report */}
        <button
          className="header-action-btn"
          onClick={onOpenPrintReport}
          title="Export / Print Site Feasibility Dossier"
        >
          Dossier
        </button>

        {/* Saved sites bookmark */}
        <button
          className="header-action-btn saved-btn"
          onClick={onOpenSavedDrawer}
          title="View Saved Sites"
        >
          <Bookmark size={17} />
          {savedSitesCount > 0 && <span className="counter-badge">{savedSitesCount}</span>}
        </button>

        {/* Theme toggle */}
        <button
          className="header-action-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? <Moon size={17} /> : <SunMedium size={17} />}
        </button>

        {/* User profile demo */}
        <button
          className="header-profile-btn"
          onClick={() => setShowProfileModal(!showProfileModal)}
          title="Developer / Analyst Profile"
        >
          <span className="avatar-initials">GA</span>
        </button>

        {showProfileModal && (
          <div className="profile-popover">
            <div className="popover-header">
              <strong>Energy Analyst Mode</strong>
              <span className="badge badge-live">Verified</span>
            </div>
            <p className="popover-meta">
              Workspace: <em>India National Grid Corridor</em>
            </p>
            <div className="popover-stats">
              <div>
                <span>Preloaded Sites:</span> <strong>200</strong>
              </div>
              <div>
                <span>Saved Sites:</span> <strong>{savedSitesCount}</strong>
              </div>
              <div>
                <span>Current Focus:</span> <strong>{currentSite.name}</strong>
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
