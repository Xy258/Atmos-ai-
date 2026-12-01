import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Search, Sun, Trash2, X } from 'lucide-react';
import { cleanCityOrVillageName, cleanCountryName } from '@/lib/locationUtils';
import { getJson, searchCombinedLocations } from '@/lib/weatherApi';
import { WEATHER_TEXT, formatTempDisplay, isSameLocation, weatherIcon } from '@/lib/weatherUtils';
import type { AppSettings, Location } from '@/types/weather';

const QUICK_CITIES: Location[] = [
  { id: 2988507, name: 'Paris', latitude: 48.8566, longitude: 2.3522, country: 'France' },
  { id: 1850147, name: 'Tokyo', latitude: 35.6895, longitude: 139.6917, country: 'Japan' },
  { id: 3169070, name: 'Rome', latitude: 41.8919, longitude: 12.5113, country: 'Italy' },
  { id: 2147714, name: 'Sydney', latitude: -33.8688, longitude: 151.2093, country: 'Australia' },
  { id: 5368361, name: 'Los Angeles', latitude: 34.0522, longitude: -118.2437, country: 'United States' },
  { id: 292223, name: 'Dubai', latitude: 25.2048, longitude: 55.2708, country: 'United Arab Emirates' },
];

export function SavedLocationsView({
  savedList,
  activeLocation,
  onSelectLocation,
  onRemoveLocation,
  onAddLocation,
  settings,
}: {
  savedList: Location[];
  activeLocation: Location;
  onSelectLocation: (loc: Location) => void;
  onRemoveLocation: (id: number, name: string) => void;
  onAddLocation: (loc: Location) => void;
  settings: AppSettings;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Location[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchResults([]);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void searchCombinedLocations(searchQuery, controller.signal)
        .then((d) => {
          if (!controller.signal.aborted) {
            setSearchResults(d.slice(0, 6));
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setSearchResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsSearching(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  return (
    <div className="saved-view-container animate-rise">
      <div className="saved-search-panel">
        <div className="section-heading" style={{ marginBottom: 12 }}>
          <div>
            <div className="eyebrow">Location Directory</div>
            <h2 className="section-title" style={{ fontSize: 22, marginTop: 4 }}>
              Add &amp; Manage Saved Cities
            </h2>
          </div>
          {isSearching && (
            <span className="section-note font-mono text-xs">Searching cities...</span>
          )}
        </div>

        <div className="saved-search-row">
          <div className="saved-search-input-wrap" ref={searchWrapRef}>
            <Search size={16} />
            <input
              className="saved-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchResults([]);
                }
              }}
              placeholder="Search world cities to add to your workspace..."
              aria-label="Search city to save"
            />
            {searchQuery.length > 0 && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
                aria-label="Clear saved city search"
              >
                <X size={14} />
              </button>
            )}
            {searchResults.length > 0 && (
              <div className="search-results" style={{ top: 50 }}>
                {searchResults.map((item) => (
                  <button
                    className="search-result"
                    key={item.id}
                    onClick={() => {
                      onAddLocation(item);
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>{cleanCityOrVillageName(item.name)}</span>
                      <Plus size={14} color="hsl(var(--primary))" />
                    </div>
                    <small>
                      {item.admin1 ? `${cleanCityOrVillageName(item.admin1)}, ` : ''}
                      {cleanCityOrVillageName(cleanCountryName(item.country))}
                    </small>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="quick-suggestions">
          <span className="quick-suggestions-label">Popular cities:</span>
          {QUICK_CITIES.map((city) => {
            const alreadySaved = savedList.some((saved) => isSameLocation(saved, city));
            return (
              <button
                type="button"
                className={`quick-chip ${alreadySaved ? 'is-saved' : ''}`}
                key={city.id}
                onClick={() => {
                  if (!alreadySaved) {
                    onAddLocation(city);
                  } else {
                    onSelectLocation(city);
                  }
                }}
                aria-label={alreadySaved ? `View saved ${city.name}` : `Add ${city.name} to saved cities`}
              >
                {alreadySaved ? <Check size={13} /> : <Plus size={13} />}
                <span>{city.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="section-heading">
        <h2 className="section-title tabular-nums">Your Saved Cities ({savedList.length})</h2>
        <span className="section-note">Click any city to switch forecast</span>
      </div>

      {savedList.length === 0 ? (
        <div className="permission-card">
          <Search />
          <h2>No saved cities yet.</h2>
          <p>Search for a city above or tap a quick suggestion to build your personal forecast dashboard.</p>
        </div>
      ) : (
        <div className="saved-grid">
          {savedList.map((loc) => {
            const isActive = isSameLocation(loc, activeLocation);
            return (
              <SavedCityCard
                key={loc.id}
                location={loc}
                isActive={isActive}
                onSelect={() => onSelectLocation(loc)}
                onRemove={() => onRemoveLocation(loc.id, loc.name)}
                settings={settings}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function SavedCityCard({
  location,
  isActive,
  onSelect,
  onRemove,
  settings,
}: {
  location: Location;
  isActive: boolean;
  onSelect: () => void;
  onRemove: () => void;
  settings: AppSettings;
}) {
  const [data, setData] = useState<{ temp: number; code: number; humidity: number; isDay: boolean } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    void getJson<{ current: { temperature_2m: number; weather_code: number; relative_humidity_2m: number; is_day: number } }>(
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,is_day`,
      controller.signal
    )
      .then((res) => {
        if (!controller.signal.aborted && res?.current) {
          setData({
            temp: res.current.temperature_2m,
            code: res.current.weather_code,
            humidity: res.current.relative_humidity_2m,
            isDay: res.current.is_day === 1,
          });
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted && (err as Error)?.name !== 'AbortError') {
          setFailed(true);
        }
      });
    return () => {
      controller.abort();
    };
  }, [location.latitude, location.longitude]);

  const Icon = data ? weatherIcon(data.code, data.isDay) : Sun;

  return (
    <div
      className={`saved-card ${isActive ? 'active-location' : ''}`}
      data-testid={`card-saved-city-${location.id}`}
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-label={`View forecast for ${cleanCityOrVillageName(location.name)}`}
    >
      <div className="saved-card-header">
        <div>
          <div className="saved-city-name">{cleanCityOrVillageName(location.name)}</div>
          <div className="saved-city-sub">
            {location.admin1 ? `${cleanCityOrVillageName(location.admin1)}, ` : ''}
            {cleanCityOrVillageName(cleanCountryName(location.country)) || 'World'}
          </div>
        </div>
      </div>

      <div className="saved-card-body">
        <div className="saved-temp-large tabular-nums">
          {data ? formatTempDisplay(data.temp, settings.tempUnit) : '--°'}
        </div>
        <div className="saved-condition-box">
          <Icon size={32} color="hsl(var(--primary))" />
          <span>{data ? WEATHER_TEXT[data.code] ?? 'Clear' : failed ? 'Offline' : 'Updating'}</span>
        </div>
      </div>

      <div className="saved-card-footer">
        <button
          type="button"
          className="saved-btn-select whitespace-nowrap"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          data-testid={`button-select-city-${location.id}`}
        >
          {isActive ? 'Currently Viewing' : 'View Forecast'}
        </button>
        <button
          type="button"
          className="saved-btn-delete whitespace-nowrap"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          title="Remove from saved"
          aria-label={`Remove ${cleanCityOrVillageName(location.name)}`}
        >
          <Trash2 size={13} />
          <span>Remove</span>
        </button>
      </div>
    </div>
  );
}
