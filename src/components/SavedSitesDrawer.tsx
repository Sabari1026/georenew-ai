// src/components/SavedSitesDrawer.tsx
import React, { useState, useEffect } from 'react';
import { X, Trash2, ArrowUpRight, Bookmark, MapPin } from 'lucide-react';
import { SavedSiteItem, GlobalLocation } from '../types';
import {
  getSavedSites,
  getSiteById,
  removeSavedSiteById,
  siteToGlobalLocation
} from '../services/siteAssessmentService';
import { formatCoordinateDisplay } from '../utils/dataValidation';
import './SavedSitesDrawer.css';

interface SavedSitesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (location: GlobalLocation) => void;
  onCompareLocations?: (locations: GlobalLocation[]) => void;
}

export const SavedSitesDrawer: React.FC<SavedSitesDrawerProps> = ({
  isOpen,
  onClose,
  onSelectLocation,
  onCompareLocations
}) => {
  const [savedSites, setSavedSites] = useState<SavedSiteItem[]>([]);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSavedSites(getSavedSites());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const resolveGlobalLocation = (item: SavedSiteItem): GlobalLocation => {
    if (item.locationSnapshot) return item.locationSnapshot;
    const benchmark = getSiteById(item.id);
    if (benchmark) return siteToGlobalLocation(benchmark);
    return {
      id: item.id,
      name: item.name,
      displayName: [item.name, item.state, item.country].filter(Boolean).join(', '),
      country: item.country || 'International',
      adminRegion: item.state,
      latitude: item.latitude,
      longitude: item.longitude,
      source: 'Saved Bookmark'
    };
  };

  const handleRemove = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = removeSavedSiteById(id);
    setSavedSites(updated);
    setSelectedForCompare((prev) => prev.filter((item) => item !== id));
  };

  const handleSelect = (item: SavedSiteItem) => {
    onSelectLocation(resolveGlobalLocation(item));
    onClose();
  };

  const toggleCompareCheckbox = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedForCompare((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id].slice(0, 4)
    );
  };

  const handleLaunchCompare = () => {
    if (!onCompareLocations) return;
    const locs = savedSites
      .filter((s) => selectedForCompare.includes(s.id))
      .map(resolveGlobalLocation);
    if (locs.length >= 2) {
      onCompareLocations(locs);
      onClose();
    }
  };

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div className="drawer-title-group">
            <Bookmark size={18} className="drawer-icon" />
            <h3>Bookmarked Global Locations</h3>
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
              <h4>No Locations Bookmarked Yet</h4>
              <p>
                Click the bookmark icon on any global site card to save it locally in your browser for quick reloading and comparison.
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
                    onClick={() => handleSelect(item)}
                  >
                    <div className="card-top-row">
                      <div className="card-name-group">
                        <MapPin size={13} className="pin" />
                        <strong className="name">{item.name}</strong>
                      </div>
                      <button
                        className="delete-btn"
                        onClick={(e) => handleRemove(item.id, e)}
                        title="Remove from saved locations"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    <div className="card-meta-row">
                      <span className="state-badge">{item.country || item.state}</span>
                      <span className="rec-text">{item.overallRecommendation}</span>
                    </div>

                    <div className="card-scores-row">
                      <span>Solar: <strong>{item.solarScore}/100</strong></span>
                      <span>Wind: <strong>{item.windScore}/100</strong></span>
                      <span>{formatCoordinateDisplay(item.latitude, item.longitude)}</span>
                    </div>

                    <div className="card-footer-actions">
                      <button
                        className={`compare-toggle-btn ${isChecked ? 'active' : ''}`}
                        onClick={(e) => toggleCompareCheckbox(item.id, e)}
                      >
                        {isChecked ? '✓ Selected to Compare' : '+ Select to Compare'}
                      </button>
                      <span className="open-link">
                        Open <ArrowUpRight size={12} />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedForCompare.length >= 2 && onCompareLocations && (
          <div className="drawer-footer">
            <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleLaunchCompare}>
              Compare {selectedForCompare.length} Selected Locations
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
