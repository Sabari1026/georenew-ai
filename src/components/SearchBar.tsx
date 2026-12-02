// src/components/SearchBar.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  MapPin,
  Navigation,
  History,
  Loader2,
  AlertCircle,
  LocateFixed,
  Globe
} from 'lucide-react';
import {
  searchLocationsGlobal,
  GeocodeResult,
  parseCoordinates,
  geocodeResultToGlobalLocation,
  detectCurrentBrowserLocation,
  reverseGeocodeGlobal
} from '../services/geocodingService';
import {
  getRecentSearches,
  addRecentSearch
} from '../services/siteAssessmentService';
import { GlobalLocation } from '../types';
import { formatCoordinateDisplay } from '../utils/dataValidation';
import './SearchBar.css';

interface SearchBarProps {
  onSelectLocation: (location: GlobalLocation) => void;
  currentLocation: GlobalLocation;
}

export const SearchBar: React.FC<SearchBarProps> = ({ onSelectLocation, currentLocation }) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDetectingGeo, setIsDetectingGeo] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentList, setRecentList] = useState<string[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setRecentList(getRecentSearches());
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      abortControllerRef.current?.abort();
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const executeSearch = async (searchText: string) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorMsg(null);

    try {
      const matches = await searchLocationsGlobal(searchText, controller.signal);
      if (controller.signal.aborted) return;
      setResults(matches);
      if (matches.length === 0) {
        setErrorMsg(`No global locations matching "${searchText}". Try a city, country, or lat, lon.`);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setErrorMsg(err?.message || 'Geocoding search failed. Please check your query or try coordinates.');
      setResults([]);
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    setErrorMsg(null);
    setActiveIndex(-1);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (val.trim().length < 2) {
      abortControllerRef.current?.abort();
      setResults([]);
      setIsLoading(false);
      setIsOpen(true);
      return;
    }

    setIsLoading(true);
    setIsOpen(true);

    debounceTimerRef.current = setTimeout(() => {
      executeSearch(val);
    }, 350);
  };

  const handleSelectResult = (item: GeocodeResult) => {
    const labelForHistory = [item.name, item.country].filter(Boolean).join(', ');
    addRecentSearch(labelForHistory || item.displayName);
    setRecentList(getRecentSearches());

    const location = geocodeResultToGlobalLocation(item);
    onSelectLocation(location);

    setQuery('');
    setIsOpen(false);
    setErrorMsg(null);
  };

  const handleSelectRecent = async (text: string) => {
    setQuery(text);
    setIsOpen(true);
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setErrorMsg(null);
    try {
      const matches = await searchLocationsGlobal(text, controller.signal);
      if (controller.signal.aborted) return;
      setResults(matches);
      if (matches.length > 0) {
        handleSelectResult(matches[0]);
      } else {
        setErrorMsg(`Could not resolve "${text}".`);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setErrorMsg(err?.message || 'Failed to resolve location.');
      }
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  };

  const handleDetectMyLocation = async () => {
    setIsDetectingGeo(true);
    setErrorMsg(null);
    try {
      const detected = await detectCurrentBrowserLocation();
      addRecentSearch(`${detected.name}, ${detected.country}`);
      setRecentList(getRecentSearches());
      onSelectLocation(detected);
      setIsOpen(false);
      setQuery('');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to detect browser location.');
      setIsOpen(true);
    } finally {
      setIsDetectingGeo(false);
    }
  };

  const handleKeyDown = async (e: React.KeyboardEvent) => {
    if (!isOpen && e.key !== 'Enter') return;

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
        const coords = parseCoordinates(query);
        if (coords) {
          setIsLoading(true);
          try {
            const rev = await reverseGeocodeGlobal(coords.lat, coords.lng);
            handleSelectResult({
              id: `COORD-${coords.lat.toFixed(4)}-${coords.lng.toFixed(4)}`,
              displayName: rev.displayName,
              name: rev.name,
              country: rev.country,
              countryCode: rev.countryCode,
              adminRegion: rev.adminRegion,
              district: rev.district,
              latitude: coords.lat,
              longitude: coords.lng,
              source: 'Coordinate Input'
            });
          } finally {
            setIsLoading(false);
          }
        } else {
          executeSearch(query);
        }
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const clearSearch = () => {
    abortControllerRef.current?.abort();
    setQuery('');
    setResults([]);
    setErrorMsg(null);
    setIsLoading(false);
    setIsOpen(false);
  };

  return (
    <div className="search-bar-container" ref={containerRef}>
      <div className="search-input-wrapper">
        <Search className="search-icon" size={16} />
        <input
          type="text"
          className="search-input"
          placeholder="Search any city, country, address or lat, lon worldwide..."
          value={query}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          aria-label="Global location search"
        />
        {isLoading && <Loader2 className="loading-spinner" size={16} />}
        {query && !isLoading && (
          <button className="clear-btn" onClick={clearSearch} aria-label="Clear search">
            <X size={15} />
          </button>
        )}
        <button
          className="geo-detect-btn"
          onClick={handleDetectMyLocation}
          disabled={isDetectingGeo}
          title="Use my current browser location"
          aria-label="Detect current location"
        >
          {isDetectingGeo ? <Loader2 className="loading-spinner" size={15} /> : <LocateFixed size={15} />}
        </button>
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
              <div className="dropdown-section-title">
                <Globe size={12} />
                <span>Global Search Results</span>
              </div>
              {results.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className={`search-result-item ${activeIndex === idx ? 'active' : ''}`}
                  onClick={() => handleSelectResult(item)}
                >
                  <MapPin className="result-pin-icon" size={15} />
                  <div className="result-details">
                    <div className="result-name">{item.name}</div>
                    <div className="result-sub">
                      {[item.district, item.adminRegion, item.country].filter(Boolean).join(', ')} •{' '}
                      {formatCoordinateDisplay(item.latitude, item.longitude)}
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
                <span>Recent & Global Quick Picks</span>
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
            <span>
              Active: <strong>{currentLocation.name}</strong> ({currentLocation.country})
            </span>
            <span className="hint-tag">Global Coverage</span>
          </div>
        </div>
      )}
    </div>
  );
};
