export type Location = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  elevation?: number;
};

export type Forecast = {
  latitude: number;
  longitude: number;
  timezone: string;
  elevation?: number;
  current: {
    time: string;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    surface_pressure?: number;
    dew_point_2m?: number;
    is_day: number;
    precipitation: number;
    rain: number;
    weather_code: number;
    cloud_cover: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    wind_gusts_10m?: number;
    uv_index: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature?: number[];
    surface_pressure?: number[];
    dew_point_2m?: number[];
    precipitation_probability: number[];
    weather_code: number[];
    relative_humidity_2m: number[];
    wind_speed_10m: number[];
    wind_direction_10m?: number[];
    wind_gusts_10m?: number[];
    uv_index: number[];
    visibility: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    sunrise: string[];
    sunset: string[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
  };
};

export type AirQuality = {
  current: {
    time?: string;
    us_aqi: number;
    pm2_5: number;
    pm10?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
    aerosol_optical_depth?: number;
    dust?: number;
    european_aqi?: number;
  };
  hourly?: {
    time: string[];
    us_aqi?: number[];
    pm2_5?: number[];
    pm10?: number[];
    ozone?: number[];
    nitrogen_dioxide?: number[];
    sulphur_dioxide?: number[];
    carbon_monoxide?: number[];
    european_aqi?: number[];
  };
};

export type AqiDetails = {
  level: string;
  category: 'good' | 'moderate' | 'sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
  color: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
  summary: string;
  healthAdvice: string;
  exerciseAdvice: string;
  ventilationAdvice: string;
  maskAdvice: string;
};

export type AppTheme = 'auto' | 'day' | 'night' | 'light' | 'dark';

export type AppSettings = {
  tempUnit: 'C' | 'F';
  windUnit: 'km/h' | 'mph' | 'm/s' | 'kn';
  precipUnit: 'mm' | 'in';
  timeFormat: '12h' | '24h';
  briefingTone: 'general' | 'health' | 'commute' | 'outdoor' | 'detailed';
  theme: AppTheme;
  simulateAlert?: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  tempUnit: 'C',
  windUnit: 'km/h',
  precipUnit: 'mm',
  timeFormat: '12h',
  briefingTone: 'general',
  theme: 'auto',
  simulateAlert: false,
};

export const DEFAULT_LOCATIONS: Location[] = [
  { id: 5391959, name: 'San Francisco', latitude: 37.7749, longitude: -122.4194, country: 'United States', admin1: 'California' },
  { id: 5128581, name: 'New York', latitude: 40.7128, longitude: -74.006, country: 'United States', admin1: 'New York' },
  { id: 2643743, name: 'London', latitude: 51.5072, longitude: -0.1276, country: 'United Kingdom', admin1: 'England' },
  { id: 1850147, name: 'Tokyo', latitude: 35.6895, longitude: 139.6917, country: 'Japan', admin1: 'Tokyo' },
  { id: 2988507, name: 'Paris', latitude: 48.8566, longitude: 2.3522, country: 'France', admin1: 'Île-de-France' },
];

export type TabType = 'Today' | 'Week' | 'Air Quality' | 'Saved' | 'Settings';

export const TAB_HASHES: Record<TabType, string> = {
  Today: 'today',
  Week: 'week',
  'Air Quality': 'air-quality',
  Saved: 'saved',
  Settings: 'settings',
};

export const HASH_TO_TAB: Record<string, TabType> = {
  today: 'Today',
  week: 'Week',
  'air-quality': 'Air Quality',
  air: 'Air Quality',
  'water-quality': 'Air Quality',
  water: 'Air Quality',
  saved: 'Saved',
  settings: 'Settings',
};
