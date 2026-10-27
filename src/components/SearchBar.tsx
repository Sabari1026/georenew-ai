// src/components/SearchBar.tsx
import React, { useState, useEffect, useRef } from 'react';
import { Search, X, MapPin, Navigation, History, Loader2, AlertCircle } from 'lucide-react';
import {
  searchLocationsInIndia,
  GeocodeResult,
  parseCoordinates
} from '../services/geocodingService';
import {
  findMatchingPreloadedSite,
  getRecentSearches,
  addRecentSearch
} from '../services/siteAssessmentService';
import { generateIndicativeAssessmentForCoordinate, isWithinIndiaBounds } from '../data/assessmentEngine';
import { SiteAssessment } from '../types';
import './SearchBar.css';

interface SearchBarProps {
  onSelectSite: (site: SiteAssessment) => void;
  currentSite: SiteAssessment;
}

export const SearchBar: React.FC<SearchBarProps> = ({ onSelectSite, currentSite }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentList, setRecentList] = useState<string[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<any>(null);

  useEffect(() => {
    setRecentList(getRecentSearches());
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setErrorMsg(null);
    setActiveIndex(-1);

    if (val.trim().length < 2) {
      setResults([]);
      setIsOpen(true);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsLoading(true);
    setIsOpen(true);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const matches = await searchLocationsInIndia(val);
        setResults(matches);
        if (matches.length === 0) {
          setErrorMsg(`No locations matching "${val}" found within India bounds.`);
        }
      } catch (err: any) {
        setErrorMsg(err.message || 'Geocoding request failed. Please check your query.');
        setResults([]);
      } finally {
        setIsLoading(false);
      }
    }, 400); // 400ms UI debounce (backend geocoding service enforces strict 1.1s rate limiting)
  };

  const handleSelectResult = (item: GeocodeResult) => {
    if (!isWithinIndiaBounds(item.latitude, item.longitude)) {
      setErrorMsg('Selected location falls outside India boundaries. GeoRenew AI is restricted to India.');
      return;
    }

    addRecentSearch(item.name || item.displayName);
    setRecentList(getRecentSearches());

    // 1. Check if an exact preloaded site exists at this coordinate
    const preloaded = findMatchingPreloadedSite(item.latitude, item.longitude);
    if (preloaded) {
      onSelectSite(preloaded);
    } else {
      // 2. Generate an explicitly labeled indicative assessment
      const assessment = generateIndicativeAssessmentForCoordinate(
        item.latitude,
        item.longitude,
        item.name || item.displayName
      );
      onSelectSite(assessment);
    }

    setQuery('');
    setIsOpen(false);
    setErrorMsg(null);
  };

  const handleSelectRecent = async (text: string) => {
    setQuery(text);
    setIsLoading(true);
    setIsOpen(true);
    try {
      const matches = await searchLocationsInIndia(text);
      setResults(matches);
      if (matches.length > 0) {
        handleSelectResult(matches[0]);
      }
    } catch (err: any) {
      setErrorMsg(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < results.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) {
        handleSelectResult(results[activeIndex]);
      } else if (results.length > 0) {
        handleSelectResult(results[0]);
      } else if (query.trim()) {
        // Direct coordinates search check
        const coords = parseCoordinates(query);
        if (coords) {
          if (isWithinIndiaBounds(coords.lat, coords.lng)) {
            handleSelectResult({
              displayName: `Point (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
              name: `Point (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`,
              latitude: coords.lat,
              longitude: coords.lng,
              source: 'Coordinate Input'
            });
          } else {
            setErrorMsg('Coordinates outside India boundaries (Lat 6.5N - 37.5N, Lon 68E - 97.5E).');
          }
        }
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clearSearch = () => {
    setQuery('');
    setResults([]);
    setErrorMsg(null);
    setIsOpen(false);
  };

  return (
    <div className="search-bar-container" ref={containerRef}>
      <div className="search-input-wrapper">
        <Search className="search-icon" size={16} />
        <input
          type="text"
          className="search-input"
          placeholder="Search Indian city, district, village or Lat, Long..."
          value={query}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          aria-label="Search location across India"
        />
        {isLoading && <Loader2 className="loading-spinner" size={16} />}
        {query && !isLoading && (
          <button className="clear-btn" onClick={clearSearch} aria-label="Clear search">
            <X size={15} />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="search-dropdown-menu">
          {errorMsg && (
            <div className="search-error-banner">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}

          {results.length > 0 && (
            <div className="search-results-group">
              <div className="dropdown-section-title">Matching Locations in India</div>
              {results.map((item, idx) => (
                <div
                  key={`${item.latitude}-${item.longitude}-${idx}`}
                  className={`search-result-item ${activeIndex === idx ? 'active' : ''}`}
                  onClick={() => handleSelectResult(item)}
                >
                  <MapPin className="result-pin-icon" size={15} />
                  <div className="result-details">
                    <div className="result-name">{item.name}</div>
                    <div className="result-sub">
                      {item.district ? `${item.district}, ` : ''}
                      {item.state || 'India'} • {item.latitude.toFixed(3)}°N, {item.longitude.toFixed(3)}°E
                    </div>
                  </div>
                  <span className="result-source-tag">{item.source}</span>
                </div>
              ))}
            </div>
          )}

          {query.trim().length < 2 && recentList.length > 0 && (
            <div className="search-recent-group">
              <div className="dropdown-section-title">
                <History size={12} />
                <span>Recent Searches</span>
              </div>
              <div className="recent-chips-container">
                {recentList.map((rec) => (
                  <button
                    key={rec}
                    className="recent-chip"
                    onClick={() => handleSelectRecent(rec)}
                  >
                    <Navigation size={11} />
                    <span>{rec}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="search-footer-hint">
            <span>Current site: <strong>{currentSite.name}</strong> ({currentSite.state})</span>
            <span className="hint-tag">India Only</span>
          </div>
        </div>
      )}
    </div>
  );
};
