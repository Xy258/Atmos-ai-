import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  CheckCircle2,
  CloudSun,
  Globe2,
  LocateFixed,
  Moon,
  Mountain,
  RefreshCw,
  Search,
  Sun,
  SunMoon,
  X,
} from 'lucide-react';
import {
  Route,
  Switch,
  useLocation as useWouterLocation,
  Router as WouterRouter,
} from 'wouter';
import { useGenerateWeatherInsight, useHealthCheck } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Globe3DModal } from '@/components/Globe3DModal';
import { DynamicWeatherBackdrop } from '@/components/DynamicWeatherBackdrop';
import { AtmosphericAudioSimpleToggle } from '@/components/AtmosphericSoundscapeToggle';
import { MobileBottomNav, Sidebar } from '@/components/Sidebar';
import { TodayView } from '@/components/TodayView';
import { WeekView } from '@/components/WeekView';
import { AirQualityView } from '@/components/AirQualityView';
import { SavedLocationsView } from '@/components/SavedLocationsView';
import { SettingsView } from '@/components/SettingsView';
import { EmptyState, LoadingState, PermissionState } from '@/components/WeatherStates';
import { cleanCityOrVillageName, cleanCountryName } from '@/lib/locationUtils';
import {
  getAqiDetails,
  getDominantPollutant,
  getEffectiveTheme,
  isSameLocation,
  localLabel,
} from '@/lib/weatherUtils';
import {
  detectLocationByIp,
  fuseOpenWeatherWithOpenMeteo,
  getJson,
  getLastFetchServedFromCache,
  resetLastFetchServedFromCache,
  reverseGeocodeCoordinates,
  searchCombinedLocations,
  type OpenWeatherBundleResponse,
} from '@/lib/weatherApi';
import {
  getLastSyncStatus,
  onWeatherSyncCompleted,
  registerPeriodicWeatherSync,
  triggerManualWeatherSync,
  updateServiceWorkerSyncLocation,
  type SyncStatus,
} from '@/services/periodicSync';
import {
  DEFAULT_LOCATIONS,
  DEFAULT_SETTINGS,
  HASH_TO_TAB,
  TAB_HASHES,
  type AirQuality,
  type AppSettings,
  type AppTheme,
  type AqiDetails,
  type Forecast,
  type Location,
  type TabType,
} from '@/types/weather';

// Re-export shared types and utilities for sibling components
export type { Location, Forecast, AirQuality, AqiDetails, AppTheme, AppSettings, TabType };
export {
  getAqiDetails,
  getDominantPollutant,
  getEffectiveTheme,
  TAB_HASHES,
  HASH_TO_TAB,
  cleanCityOrVillageName,
  cleanCountryName,
};

const queryClient = new QueryClient();

function isValidLocationShape(value: unknown): value is Location {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.latitude === 'number' &&
    typeof candidate.longitude === 'number' &&
    Number.isFinite(candidate.latitude) &&
    Number.isFinite(candidate.longitude) &&
    candidate.latitude >= -90 &&
    candidate.latitude <= 90 &&
    candidate.longitude >= -180 &&
    candidate.longitude <= 180
  );
}

function sanitizeStoredSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  const s = raw as Record<string, unknown>;
  const validThemes = new Set<AppTheme>(['auto', 'light', 'dark', 'day', 'night']);
  const validWindUnits = new Set<AppSettings['windUnit']>(['km/h', 'mph', 'm/s', 'kn']);
  const validTones = new Set<AppSettings['briefingTone']>([
    'general',
    'health',
    'commute',
    'outdoor',
    'detailed',
  ]);
  return {
    ...DEFAULT_SETTINGS,
    tempUnit: s.tempUnit === 'F' ? 'F' : 'C',
    windUnit: validWindUnits.has(s.windUnit as AppSettings['windUnit'])
      ? (s.windUnit as AppSettings['windUnit'])
      : DEFAULT_SETTINGS.windUnit,
    precipUnit: s.precipUnit === 'in' ? 'in' : 'mm',
    timeFormat: s.timeFormat === '24h' ? '24h' : '12h',
    theme: validThemes.has(s.theme as AppTheme) ? (s.theme as AppTheme) : DEFAULT_SETTINGS.theme,
    briefingTone: validTones.has(s.briefingTone as AppSettings['briefingTone'])
      ? (s.briefingTone as AppSettings['briefingTone'])
      : DEFAULT_SETTINGS.briefingTone,
    simulateAlert: typeof s.simulateAlert === 'boolean' ? s.simulateAlert : DEFAULT_SETTINGS.simulateAlert,
  };
}

function Home() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const stored = localStorage.getItem('atmos_settings');
      return stored ? sanitizeStoredSettings(JSON.parse(stored)) : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [savedList, setSavedList] = useState<Location[]>(() => {
    try {
      const stored = localStorage.getItem('atmos_saved_locations');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const validItems = parsed.filter(isValidLocationShape).map((item) =>
            item.name === 'My Location'
              ? DEFAULT_LOCATIONS[0]
              : {
                  ...item,
                  id: typeof item.id === 'number' && Number.isFinite(item.id)
                    ? item.id
                    : Math.round(Math.abs(item.latitude * 10000 + item.longitude * 100)),
                  name: cleanCityOrVillageName(item.name),
                  admin1: typeof item.admin1 === 'string' ? cleanCityOrVillageName(item.admin1) : undefined,
                  country: typeof item.country === 'string' ? cleanCityOrVillageName(cleanCountryName(item.country)) : undefined,
                }
          );
          if (validItems.length > 0) return validItems;
        }
      }
      return DEFAULT_LOCATIONS;
    } catch {
      return DEFAULT_LOCATIONS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('atmos_saved_locations', JSON.stringify(savedList));
    } catch {
      // ignore storage quota errors
    }
  }, [savedList]);

  const [location, setLocation] = useState<Location>(() => {
    try {
      const stored = localStorage.getItem('atmos_current_location');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (isValidLocationShape(parsed) && parsed.name !== 'My Location') {
          return {
            ...parsed,
            id: typeof parsed.id === 'number' && Number.isFinite(parsed.id)
              ? parsed.id
              : Math.round(Math.abs(parsed.latitude * 10000 + parsed.longitude * 100)),
            name: cleanCityOrVillageName(parsed.name),
            admin1: typeof parsed.admin1 === 'string' ? cleanCityOrVillageName(parsed.admin1) : undefined,
            country: typeof parsed.country === 'string' ? cleanCityOrVillageName(cleanCountryName(parsed.country)) : undefined,
          };
        }
      }
      return savedList[0] || DEFAULT_LOCATIONS[0];
    } catch {
      return DEFAULT_LOCATIONS[0];
    }
  });

  const locationRef = useRef(location);
  locationRef.current = location;

  useEffect(() => {
    try {
      localStorage.setItem('atmos_current_location', JSON.stringify(location));
    } catch {
      // ignore storage quota errors
    }
    updateServiceWorkerSyncLocation(location);
  }, [location]);

  const [activeTab, setActiveTab] = useState<TabType>(() => {
    if (typeof window !== 'undefined') {
      const cleanHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (cleanHash && HASH_TO_TAB[cleanHash]) {
        return HASH_TO_TAB[cleanHash];
      }
    }
    return 'Today';
  });

  const [envMode, setEnvMode] = useState<'air' | 'water'>(() => {
    if (typeof window !== 'undefined') {
      const cleanHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (cleanHash === 'water-quality' || cleanHash === 'water') {
        return 'water';
      }
    }
    return 'air';
  });

  useEffect(() => {
    const targetHash =
      activeTab === 'Air Quality' && envMode === 'water'
        ? 'water-quality'
        : TAB_HASHES[activeTab] || 'today';
    const currentHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (currentHash !== targetHash) {
      window.history.replaceState(null, '', `#/${targetHash}`);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const mainFrame = document.querySelector('.main-frame');
    if (mainFrame) {
      mainFrame.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [activeTab, envMode]);

  useEffect(() => {
    const handleHashChange = () => {
      const cleanHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (cleanHash === 'water-quality' || cleanHash === 'water') {
        setEnvMode('water');
      } else if (cleanHash === 'air-quality' || cleanHash === 'air') {
        setEnvMode('air');
      }
      if (cleanHash && HASH_TO_TAB[cleanHash] && HASH_TO_TAB[cleanHash] !== activeTab) {
        setActiveTab(HASH_TO_TAB[cleanHash]);
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [activeTab]);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Location[]>([]);
  const [activeSearchIdx, setActiveSearchIdx] = useState(-1);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [air, setAir] = useState<AirQuality | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [permission, setPermission] = useState<'idle' | 'requesting' | 'denied'>('idle');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isViewingCached, setIsViewingCached] = useState(false);
  const [isDualSourceActive, setIsDualSourceActive] = useState(false);
  const [isGlobeModalOpen, setIsGlobeModalOpen] = useState(false);
  const [lastSyncStatus, setLastSyncStatus] = useState<SyncStatus | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const isActualDaylight = forecast?.current ? forecast.current.is_day === 1 : true;
  const effectiveTheme = getEffectiveTheme(settings.theme, isActualDaylight);

  useEffect(() => {
    try {
      localStorage.setItem('atmos_settings', JSON.stringify(settings));
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (effectiveTheme === 'dark') {
        document.documentElement.classList.add('dark');
        if (metaThemeColor) metaThemeColor.setAttribute('content', '#070c18');
      } else {
        document.documentElement.classList.remove('dark');
        if (metaThemeColor) metaThemeColor.setAttribute('content', '#e0f2fe');
      }
    } catch {
      // ignore storage/DOM errors
    }
  }, [settings, effectiveTheme]);

  const cycleTheme = useCallback(() => {
    setSettings((prev) => {
      let nextTheme: AppTheme = 'auto';
      if (prev.theme === 'auto') {
        nextTheme = 'light';
      } else if (prev.theme === 'light' || prev.theme === 'day') {
        nextTheme = 'dark';
      } else {
        nextTheme = 'auto';
      }

      const nextEffective = getEffectiveTheme(nextTheme, isActualDaylight);
      const msg =
        nextTheme === 'auto'
          ? `Auto Theme (synced to ${nextEffective === 'light' ? 'Light' : 'Dark'} from local weather)`
          : nextTheme === 'light'
          ? 'Light Theme'
          : 'Dark Theme';
      showToast(msg);
      return { ...prev, theme: nextTheme };
    });
  }, [isActualDaylight, showToast]);

  const health = useHealthCheck();
  const insight = useGenerateWeatherInsight();

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('[data-testid="input-search-city"]')?.focus();
        return;
      }
      if (!isTyping && !event.metaKey && !event.ctrlKey && !event.altKey && event.key === '/') {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('[data-testid="input-search-city"]')?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const lastFetchedTimeRef = useRef<number>(Date.now());
  const forecastRef = useRef<Forecast | null>(null);
  forecastRef.current = forecast;
  const weatherAbortRef = useRef<AbortController | null>(null);
  const weatherReqIdRef = useRef<number>(0);

  const loadWeather = useCallback(async (next: Location, isRefresh = false) => {
    weatherAbortRef.current?.abort();
    const controller = new AbortController();
    weatherAbortRef.current = controller;
    const reqId = ++weatherReqIdRef.current;

    setError('');
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      resetLastFetchServedFromCache();
      const isDeviceOffline = typeof navigator !== 'undefined' && !navigator.onLine;

      const params = `latitude=${next.latitude}&longitude=${next.longitude}&timezone=auto`;
      const forecastUrl = `https://api.open-meteo.com/v1/forecast?${params}&forecast_days=7&current=temperature_2m,relative_humidity_2m,apparent_temperature,surface_pressure,dew_point_2m,is_day,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index&hourly=temperature_2m,apparent_temperature,surface_pressure,dew_point_2m,precipitation_probability,weather_code,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,wind_speed_10m_max,uv_index_max`;
      const airQualityUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?${params}&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,aerosol_optical_depth,dust,european_aqi&hourly=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,european_aqi`;
      const owmUrl = `/api/weather/openweather?latitude=${next.latitude}&longitude=${next.longitude}`;

      const [rawForecast, rawAir, owmPayload] = await Promise.all([
        getJson<Forecast>(forecastUrl, controller.signal, isRefresh),
        getJson<AirQuality>(airQualityUrl, controller.signal, isRefresh),
        isDeviceOffline
          ? Promise.resolve(null)
          : fetch(owmUrl, { signal: controller.signal })
              .then((r) => (r.ok ? (r.json() as Promise<OpenWeatherBundleResponse>) : null))
              .catch(() => null),
      ]);

      if (controller.signal.aborted || reqId !== weatherReqIdRef.current) return;

      const { forecast: nextForecast, air: nextAir, fused } = fuseOpenWeatherWithOpenMeteo(
        rawForecast,
        rawAir,
        owmPayload
      );
      setIsDualSourceActive(fused);

      lastFetchedTimeRef.current = Date.now();
      setIsViewingCached(isDeviceOffline || getLastFetchServedFromCache());

      let finalName = next.name;
      if (
        next.name === 'My Location' ||
        next.name === 'Detected Location' ||
        next.name === 'Current Location'
      ) {
        const stationCity =
          owmPayload?.available && owmPayload.stationName
            ? cleanCityOrVillageName(owmPayload.stationName)
            : '';
        const timezoneCity = nextForecast.timezone?.split('/')[1]?.replace(/_/g, ' ');
        if (stationCity) {
          finalName = stationCity;
        } else if (timezoneCity) {
          finalName = timezoneCity;
        }
      }

      if (finalName !== next.name || (nextForecast.elevation != null && next.elevation !== nextForecast.elevation)) {
        setLocation((prev) => {
          if (prev.latitude === next.latitude && prev.longitude === next.longitude) {
            return {
              ...prev,
              name: finalName,
              elevation: nextForecast.elevation ?? prev.elevation,
            };
          }
          return prev;
        });
      }

      setForecast(nextForecast);
      setAir(nextAir);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || controller.signal.aborted || reqId !== weatherReqIdRef.current) {
        return;
      }
      if (forecastRef.current) {
        setIsViewingCached(true);
      }
      setError(err instanceof Error ? err.message : 'Unable to load weather data.');
    } finally {
      if (reqId === weatherReqIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast('Internet restored · Re-syncing live weather...');
      void loadWeather(locationRef.current, true);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setIsViewingCached(true);
      showToast('You are offline · Displaying cached weather data');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadWeather, showToast]);

  useEffect(() => {
    void loadWeather(location);
  }, [location.latitude, location.longitude, loadWeather]);

  useEffect(() => {
    return () => {
      weatherAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    void registerPeriodicWeatherSync().then(() => {
      updateServiceWorkerSyncLocation(locationRef.current);
    });
    void getLastSyncStatus().then((status) => {
      if (status) setLastSyncStatus(status);
    });

    const unsubscribe = onWeatherSyncCompleted((data) => {
      setLastSyncStatus({
        timestamp: data.timestamp,
        source: data.source,
        updatedCount: data.updatedCount,
        success: true,
      });
      void loadWeather(locationRef.current, false);
    });

    return unsubscribe;
  }, [loadWeather]);

  useEffect(() => {
    const REFRESH_INTERVAL_MS = 60 * 1000;

    const checkAndRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      const elapsed = Date.now() - lastFetchedTimeRef.current;
      if (elapsed >= REFRESH_INTERVAL_MS) {
        void loadWeather(locationRef.current, true);
      }
    };

    const intervalId = window.setInterval(checkAndRefresh, REFRESH_INTERVAL_MS);
    document.addEventListener('visibilitychange', checkAndRefresh);
    window.addEventListener('focus', checkAndRefresh);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', checkAndRefresh);
      window.removeEventListener('focus', checkAndRefresh);
    };
  }, [loadWeather]);

  useEffect(() => {
    setActiveSearchIdx(-1);
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      void searchCombinedLocations(query, controller.signal)
        .then((items) => {
          if (!controller.signal.aborted) {
            setResults(items);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setResults([]);
          }
        });
    }, 280);
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    if (results.length === 0) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) {
        setResults([]);
        setActiveSearchIdx(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [results.length]);

  const pickLocation = useCallback(
    (next: Location, skipToast = false) => {
      const cleanedNext: Location = {
        ...next,
        name: cleanCityOrVillageName(next.name),
        admin1: next.admin1 ? cleanCityOrVillageName(next.admin1) : next.admin1,
        country: next.country ? cleanCityOrVillageName(cleanCountryName(next.country)) : next.country,
      };
      setQuery('');
      setResults([]);
      setLocation(cleanedNext);
      setActiveTab('Today');
      if (!skipToast) {
        showToast(`Switched location to ${cleanedNext.name}`);
      }
    },
    [showToast]
  );

  const addSavedLocation = useCallback(
    (loc: Location) => {
      const cleanedLoc: Location = {
        ...loc,
        name: cleanCityOrVillageName(loc.name),
        admin1: loc.admin1 ? cleanCityOrVillageName(loc.admin1) : loc.admin1,
        country: loc.country ? cleanCityOrVillageName(cleanCountryName(loc.country)) : loc.country,
      };
      if (!savedList.some((item) => isSameLocation(item, cleanedLoc))) {
        setSavedList((prev) => [cleanedLoc, ...prev]);
        showToast(`Added ${cleanedLoc.name} to saved locations`);
      } else {
        showToast(`${cleanedLoc.name} is already in your saved list`);
      }
    },
    [savedList, showToast]
  );

  const removeSavedLocation = useCallback(
    (id: number, name: string) => {
      setSavedList((prev) => prev.filter((item) => item.id !== id));
      showToast(`Removed ${name} from saved locations`);
    },
    [showToast]
  );

  const useCurrentLocation = useCallback(
    (isInitialAutoDetect?: boolean | React.SyntheticEvent) => {
      const isAuto = isInitialAutoDetect === true;

      if (!navigator.geolocation) {
        void detectLocationByIp().then((ipLoc) => {
          if (ipLoc) {
            pickLocation(ipLoc, isAuto);
          } else if (!isAuto) {
            setPermission('denied');
            showToast('Geolocation is not supported by your browser');
          }
        });
        return;
      }

      setPermission('requesting');
      if (!isAuto) {
        showToast('Detecting your city location...');
      }

      const requestPosition = (highAccuracy: boolean) => {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude, altitude } = position.coords;
            try {
              const resolvedLocation = await reverseGeocodeCoordinates(latitude, longitude);
              if (altitude !== null && altitude !== undefined && resolvedLocation.elevation == null) {
                resolvedLocation.elevation = Math.round(altitude);
              }
              pickLocation(resolvedLocation, isAuto);
              if (!isAuto) {
                showToast(`Location set to ${resolvedLocation.name}`);
              }
            } catch {
              pickLocation(
                {
                  id: Math.round(Math.abs(latitude * 10000 + longitude * 100)),
                  name: 'Detected Location',
                  latitude,
                  longitude,
                  elevation: altitude !== null && altitude !== undefined ? Math.round(altitude) : undefined,
                },
                isAuto
              );
            } finally {
              setPermission('idle');
            }
          },
          async (err) => {
            if (highAccuracy && err.code === err.TIMEOUT) {
              requestPosition(false);
              return;
            }
            const ipLoc = await detectLocationByIp();
            if (ipLoc) {
              pickLocation(ipLoc, isAuto);
              setPermission('idle');
            } else {
              setPermission('denied');
              if (!isAuto) {
                showToast('Location permission was denied');
              }
            }
          },
          {
            timeout: highAccuracy ? 5000 : 10000,
            enableHighAccuracy: highAccuracy,
            maximumAge: 300000,
          }
        );
      };

      requestPosition(true);
    },
    [pickLocation, showToast]
  );

  useEffect(() => {
    const hasStoredLocation = Boolean(localStorage.getItem('atmos_current_location'));
    if (!hasStoredLocation) {
      if (typeof navigator !== 'undefined' && navigator.permissions && navigator.permissions.query) {
        navigator.permissions
          .query({ name: 'geolocation' as PermissionName })
          .then((perm) => {
            if (perm.state === 'granted') {
              useCurrentLocation(true);
            } else {
              void detectLocationByIp().then((ipLoc) => {
                if (ipLoc) pickLocation(ipLoc, true);
              });
            }
          })
          .catch(() => {
            void detectLocationByIp().then((ipLoc) => {
              if (ipLoc) pickLocation(ipLoc, true);
            });
          });
      } else {
        void detectLocationByIp().then((ipLoc) => {
          if (ipLoc) pickLocation(ipLoc, true);
        });
      }
    }
  }, [pickLocation, useCurrentLocation]);

  const hourlyStart = useMemo(() => {
    if (!forecast) return 0;
    const currentHour = `${forecast.current.time.slice(0, 13)}:00`;
    const index = forecast.hourly.time.findIndex((item) => item === currentHour);
    return index >= 0 ? index : 0;
  }, [forecast]);

  const current = forecast?.current;
  const daily = forecast?.daily;
  const airQuality = air?.current;
  const altitudeValue = forecast?.elevation ?? location.elevation;
  const visibilityKm = forecast?.hourly.visibility[hourlyStart]
    ? forecast.hourly.visibility[hourlyStart] / 1000
    : 0;

  const requestedInsightRef = useRef<string>('');

  const generateInsight = useCallback(
    (overrideFocus?: AppSettings['briefingTone']) => {
      if (!forecast || !air || !current || !daily) return;
      const focusToUse = overrideFocus || settings.briefingTone || 'general';
      insight.mutate({
        data: {
          location: `${cleanCityOrVillageName(location.name)}${
            location.country ? `, ${cleanCityOrVillageName(cleanCountryName(location.country))}` : ''
          }`,
          localTime: localLabel(forecast.timezone, settings.timeFormat),
          current: {
            temperature: current.temperature_2m,
            apparentTemperature: current.apparent_temperature,
            weatherCode: current.weather_code,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            precipitationProbability: forecast.hourly.precipitation_probability[hourlyStart] ?? 0,
            uvIndex: current.uv_index,
          },
          airQuality: { usAqi: air.current.us_aqi, pm2_5: air.current.pm2_5 },
          upcoming: daily.time.slice(0, 5).map((date, index) => ({
            date,
            weatherCode: daily.weather_code[index],
            high: daily.temperature_2m_max[index],
            low: daily.temperature_2m_min[index],
            precipitationProbability: daily.precipitation_probability_max[index],
          })),
          focus: focusToUse,
          latitude: location.latitude,
          longitude: location.longitude,
        },
      });
    },
    [
      forecast,
      air,
      location.name,
      location.country,
      location.latitude,
      location.longitude,
      settings.timeFormat,
      settings.briefingTone,
      current,
      hourlyStart,
      daily,
      insight.mutate,
    ]
  );

  useEffect(() => {
    if (forecast && air && current && daily && !insight.isPending) {
      const key = `${location.latitude}_${location.longitude}_${current.time}_${settings.briefingTone}`;
      if (requestedInsightRef.current !== key) {
        requestedInsightRef.current = key;
        generateInsight();
      }
    }
  }, [forecast, air, current, daily, location.latitude, location.longitude, settings.briefingTone, insight.isPending, generateInsight]);

  if (permission === 'denied' && !forecast) return <PermissionState onRetry={useCurrentLocation} />;

  return (
    <div className="atmos-app">
      <DynamicWeatherBackdrop
        weatherCode={current?.weather_code ?? 0}
        isDay={effectiveTheme === 'light'}
        windSpeed={current?.wind_speed_10m ?? 12}
        windDirection={current?.wind_direction_10m ?? 180}
        cloudCover={current?.cloud_cover ?? 20}
        precipitation={current?.precipitation ?? 0}
      />
      <div className="atmos-shell">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          location={location}
          savedList={savedList}
          pickLocation={pickLocation}
          healthOk={health.isSuccess}
          isOnline={isOnline}
          isViewingCached={isViewingCached}
        />
        <main className="main-frame">
          <header className="topbar">
            <div className="mobile-brand">
              <div className="brand-symbol">
                <CloudSun size={18} />
              </div>
              <span className="brand-name">atmos</span>
            </div>
            <div className="search-wrap" ref={searchWrapRef}>
              <Search size={16} />
              <input
                className="search-input"
                data-testid="input-search-city"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setResults([]);
                    setActiveSearchIdx(-1);
                    return;
                  }
                  if (results.length === 0) return;
                  if (event.key === 'ArrowDown') {
                    event.preventDefault();
                    setActiveSearchIdx((idx) => (idx + 1) % results.length);
                  } else if (event.key === 'ArrowUp') {
                    event.preventDefault();
                    setActiveSearchIdx((idx) => (idx <= 0 ? results.length - 1 : idx - 1));
                  } else if (event.key === 'Enter' && activeSearchIdx >= 0 && results[activeSearchIdx]) {
                    event.preventDefault();
                    pickLocation(results[activeSearchIdx]);
                  }
                }}
                placeholder="Search a city (e.g. Kyoto, Chicago, Madrid)..."
                aria-label="Search a city"
                aria-expanded={results.length > 0}
                aria-autocomplete="list"
              />
              {query.length > 0 ? (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setActiveSearchIdx(-1);
                  }}
                  aria-label="Clear city search"
                  title="Clear search"
                >
                  <X size={14} />
                </button>
              ) : (
                <span className="search-hint">Ctrl K</span>
              )}
              {results.length > 0 && (
                <div className="search-results" role="listbox">
                  {results.map((result, idx) => (
                    <button
                      type="button"
                      role="option"
                      aria-selected={idx === activeSearchIdx}
                      className={`search-result ${idx === activeSearchIdx ? 'keyboard-active' : ''}`}
                      data-testid={`button-result-${result.id}`}
                      key={result.id}
                      onClick={() => pickLocation(result)}
                    >
                      {cleanCityOrVillageName(result.name)}
                      <small>
                        {result.admin1 ? `${cleanCityOrVillageName(result.admin1)}, ` : ''}
                        {cleanCityOrVillageName(cleanCountryName(result.country))}
                      </small>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="top-actions">
              {forecast && (
                <button
                  type="button"
                  className="icon-btn shrink-0"
                  data-testid="button-open-3d-globe-topbar"
                  onClick={() => setIsGlobeModalOpen(true)}
                  aria-label="Open 3D Earth Globe"
                  title="Open 3D Earth Globe"
                >
                  <Globe2 size={16} />
                </button>
              )}
              <button
                className="icon-btn theme-toggle-btn shrink-0"
                data-testid="button-toggle-theme"
                onClick={cycleTheme}
                aria-label={`Current theme: ${settings.theme}`}
                title={`Theme: ${
                  settings.theme === 'auto'
                    ? `Auto (${effectiveTheme === 'light' ? 'Light' : 'Dark'} from local weather)`
                    : settings.theme === 'light' || settings.theme === 'day'
                    ? 'Light'
                    : 'Dark'
                } · Click to cycle Auto / Light / Dark`}
              >
                {settings.theme === 'auto' ? (
                  <SunMoon size={16} />
                ) : effectiveTheme === 'light' ? (
                  <Sun size={16} />
                ) : (
                  <Moon size={16} />
                )}
              </button>
              <button
                className={`icon-btn shrink-0 ${refreshing ? 'refreshing' : ''}`}
                data-testid="button-refresh-weather"
                onClick={() => void loadWeather(location, true)}
                aria-label="Refresh weather"
                title="Refresh live data"
              >
                <RefreshCw size={16} />
              </button>
              <button
                className="locate-btn whitespace-nowrap shrink-0"
                data-testid="button-use-location"
                onClick={useCurrentLocation}
                title="Detect weather at my coordinates"
              >
                <LocateFixed size={15} />
                <span>Use my location</span>
              </button>
              <AtmosphericAudioSimpleToggle
                weatherCode={current?.weather_code ?? 0}
                isDay={isActualDaylight}
                windSpeedKmh={current?.wind_speed_10m ?? 12}
              />
            </div>
          </header>

          <div className="content">
            <div className="heading-row animate-rise">
              <div>
                <div className="eyebrow" data-testid="text-conditions-eyebrow">
                  <span>Live conditions / {forecast?.timezone?.replace('_', ' ') ?? 'Local time'}</span>
                </div>
                <h1 className="location-title" data-testid="text-location-name">
                  {cleanCityOrVillageName(location.name)}
                  {location.admin1 || location.country ? (
                    <span className="location-region-sub">
                      {[
                        cleanCityOrVillageName(location.admin1),
                        cleanCityOrVillageName(cleanCountryName(location.country)),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  ) : null}
                </h1>
                <div className="local-time tabular-nums" data-testid="text-local-time">
                  {forecast
                    ? localLabel(forecast.timezone, settings.timeFormat)
                    : 'Connecting to the sky...'}
                </div>
                <div
                  className={`updated-note feed-under-time ${!isOnline || isViewingCached ? 'is-cached' : 'is-live'}`}
                  data-testid="status-feed-indicator"
                  title={
                    !isOnline
                      ? 'Offline: You are viewing cached weather and air quality records from your previous sync.'
                      : isViewingCached
                      ? 'Live feed unreachable: Viewing cached weather data.'
                      : isDualSourceActive
                      ? 'Online: Dual-source telemetry active (OpenWeatherMap live station + Open-Meteo gridded forecast).'
                      : 'Online: Live high-resolution meteorological feed active from Open-Meteo.'
                  }
                >
                  <span
                    className={`signal-dot ${
                      !isOnline
                        ? 'signal-dot-offline'
                        : isViewingCached
                        ? 'signal-dot-cached'
                        : 'signal-dot-live'
                    }`}
                    data-testid="signal-dot-indicator"
                    style={{ marginRight: 0 }}
                    aria-label={
                      !isOnline
                        ? 'Offline - cached data'
                        : isViewingCached
                        ? 'Viewing cached data'
                        : 'Live weather feed'
                    }
                  />
                  <span className="feed-source-name font-medium">
                    {isDualSourceActive && isOnline && !isViewingCached
                      ? 'OpenWeather + Open-Meteo'
                      : 'Open-Meteo'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`feed-status-subtext ${
                      !isOnline || isViewingCached ? 'text-amber-600 dark:text-amber-400 font-medium' : ''
                    }`}
                  >
                    {refreshing
                      ? 'Refreshing...'
                      : !isOnline
                      ? 'Offline (Cached)'
                      : isViewingCached
                      ? 'Cached snapshot'
                      : isDualSourceActive
                      ? 'Dual-source live sync'
                      : 'Live meteorological feed'}
                  </span>
                </div>
              </div>
              <div className="heading-corner-group">
                {altitudeValue != null && (
                  <div
                    className="altitude-stat tabular-nums"
                    data-testid="badge-location-altitude"
                    title={`Physical Altitude / Terrain Elevation: ${Math.round(altitudeValue)} m (${Math.round(altitudeValue * 3.28084)} ft) above sea level`}
                  >
                    <Mountain size={13} className="shrink-0 text-emerald-700 dark:text-emerald-400" />
                    <span>
                      Elevation {Math.round(altitudeValue)} m
                      {settings.tempUnit === 'F' ? ` (${Math.round(altitudeValue * 3.28084)} ft)` : ''}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="error-card" data-testid="status-weather-error">
                <span>{error}</span>
                <button data-testid="button-retry-weather" onClick={() => void loadWeather(location)}>
                  Try again
                </button>
              </div>
            )}

            {loading && !forecast ? (
              <LoadingState />
            ) : forecast && current && daily ? (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  className="tab-page-container w-full"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'Today' ? (
                    <TodayView
                      forecast={forecast}
                      daily={daily}
                      current={current}
                      air={airQuality}
                      visibilityKm={visibilityKm}
                      hourlyStart={hourlyStart}
                      insight={insight}
                      onGenerateInsight={generateInsight}
                      onNavigateToAirQuality={() => {
                        setEnvMode('air');
                        setActiveTab('Air Quality');
                      }}
                      onNavigateToWaterQuality={() => {
                        setEnvMode('water');
                        setActiveTab('Air Quality');
                      }}
                      settings={settings}
                      onUpdateSettings={setSettings}
                      location={location}
                    />
                  ) : activeTab === 'Week' ? (
                    <WeekView
                      forecast={forecast}
                      daily={daily}
                      settings={settings}
                      locationName={cleanCityOrVillageName(location.name)}
                    />
                  ) : activeTab === 'Air Quality' ? (
                    <AirQualityView
                      air={air}
                      location={location}
                      forecast={forecast}
                      visibilityKm={visibilityKm}
                      settings={settings}
                      onOpenGlobe={() => setIsGlobeModalOpen(true)}
                      envMode={envMode}
                      onChangeEnvMode={setEnvMode}
                    />
                  ) : activeTab === 'Saved' ? (
                    <SavedLocationsView
                      savedList={savedList}
                      activeLocation={location}
                      onSelectLocation={pickLocation}
                      onRemoveLocation={removeSavedLocation}
                      onAddLocation={addSavedLocation}
                      settings={settings}
                    />
                  ) : (
                    <SettingsView
                      settings={settings}
                      setSettings={setSettings}
                      effectiveTheme={effectiveTheme}
                      isActualDaylight={isActualDaylight}
                      locationName={cleanCityOrVillageName(location.name)}
                      weatherCode={current?.weather_code ?? 0}
                      windSpeedKmh={current?.wind_speed_10m ?? 12}
                      lastSyncStatus={lastSyncStatus}
                      onSyncNow={async () => {
                        updateServiceWorkerSyncLocation(location);
                        const triggered = await triggerManualWeatherSync();
                        showToast(
                          triggered
                            ? 'Background weather cache synced for offline access'
                            : 'Offline cache refreshed from live feed'
                        );
                        void loadWeather(location, true);
                      }}
                      onReset={() => {
                        setSettings(DEFAULT_SETTINGS);
                        setSavedList(DEFAULT_LOCATIONS);
                        showToast('Settings and saved locations reset to default');
                      }}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            ) : !error ? (
              <EmptyState
                onSearch={() =>
                  document.querySelector<HTMLInputElement>('[data-testid="input-search-city"]')?.focus()
                }
              />
            ) : null}
          </div>
        </main>
      </div>

      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {isGlobeModalOpen && forecast && (
        <Globe3DModal
          location={location}
          forecast={forecast}
          airQuality={air}
          tempUnit={settings.tempUnit}
          windUnit={settings.windUnit}
          precipUnit={settings.precipUnit}
          onClose={() => setIsGlobeModalOpen(false)}
        />
      )}

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            className="toast-popup"
            data-testid="toast-notification"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={() => setToastMessage(null)}
            title="Click to dismiss"
          >
            <CheckCircle2 size={15} className="shrink-0 text-emerald-500" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useWouterLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/index.html" component={Home} />
        <Route path="/today" component={Home} />
        <Route path="/forecast" component={Home} />
        <Route path="/air-quality" component={Home} />
        <Route path="/settings" component={Home} />
        <Route component={Home} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
