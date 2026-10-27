// src/components/SavedSitesDrawer.tsx
import React, { useState, useEffect } from 'react';
import { X, Trash2, ArrowUpRight, Bookmark, MapPin, ExternalLink } from 'lucide-react';
import { SavedSiteItem, SiteAssessment } from '../types';
import { getSavedSites, getSiteById } from '../services/siteAssessmentService';
import './SavedSitesDrawer.css';

interface SavedSitesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSite: (site: SiteAssessment) => void;
  onCompareSites?: (siteIds: string[]) => void;
}

export const SavedSitesDrawer: React.FC<SavedSitesDrawerProps> = ({
  isOpen,
  onClose,
  onSelectSite,
  onCompareSites
}) => {
  const [savedSites, setSavedSites] = useState<SavedSiteItem[]>([]);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSavedSites(getSavedSites());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = savedSites.filter((s) => s.id !== id);
    setSavedSites(updated);
    localStorage.setItem('georenew_saved_sites_v1', JSON.stringify(updated));
    setSelectedForCompare((prev) => prev.filter((item) => item !== id));
  };

  const handleSelect = (id: string) => {
    const fullSite = getSiteById(id);
    if (fullSite) {
      onSelectSite(fullSite);
      onClose();
    }
  };

  const toggleCompareCheckbox = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedForCompare((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 4)
    );
  };

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-group">
            <Bookmark size={18} className="drawer-icon" />
            <h3>Saved Assessment Sites</h3>
            <span className="count-badge">{savedSites.length}</span>
          </div>
          <button className="drawer-close-btn" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {savedSites.length === 0 ? (
            <div className="empty-drawer-state">
              <Bookmark size={36} className="empty-icon" />
              <h4>No Sites Saved Yet</h4>
              <p>
                Click the bookmark icon on any site assessment card to save it locally for rapid access and cross-comparison.
              </p>
            </div>
          ) : (
            <div className="saved-items-list">
              {savedSites.map((item) => {
                const isChecked = selectedForCompare.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`saved-site-card ${isChecked ? 'selected-for-compare' : ''}`}
                    onClick={() => handleSelect(item.id)}
                  >
                    <div className="card-top-row">
                      <div className="card-name-group">
                        <MapPin size={13} className="pin" />
                        <strong className="name">{item.name}</strong>
                      </div>
                      <button
                        className="delete-btn"
                        onClick={(e) => handleRemove(item.id, e)}
                        title="Remove from saved sites"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="card-meta-row">
                      <span className="state-badge">{item.state}</span>
                      <span className="rec-text">{item.overallRecommendation}</span>
                    </div>

                    <div className="card-scores-row">
                      <span>Solar: <strong>{item.solarScore}/100</strong></span>
                      <span>Wind: <strong>{item.windScore}/100</strong></span>
                      <span>Cap: <strong>{(item.installedCapacityKw / 1000).toFixed(1)} MW</strong></span>
                    </div>

                    <div className="card-footer-actions">
                      <button
                        className={`compare-toggle-btn ${isChecked ? 'active' : ''}`}
                        onClick={(e) => toggleCompareCheckbox(item.id, e)}
                      >
                        {isChecked ? '✓ Selected to Compare' : '+ Select to Compare'}
                      </button>

                      <span className="view-link">
                        Open <ArrowUpRight size={12} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedForCompare.length >= 2 && onCompareSites && (
          <div className="drawer-footer">
            <button
              className="btn btn-primary compare-now-btn"
              onClick={() => {
                onCompareSites(selectedForCompare);
                onClose();
              }}
            >
              Compare {selectedForCompare.length} Selected Sites Side-by-Side →
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
