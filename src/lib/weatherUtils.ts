import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { cleanCityOrVillageName, cleanCountryName } from '@/lib/locationUtils';
import type { AirQuality, AppTheme, AqiDetails, Location } from '@/types/weather';

export function getAqiDetails(usAqi: number): AqiDetails {
  if (usAqi <= 50) {
    return {
      level: 'Good',
      category: 'good',
      color: '#22c55e',
      textColor: 'var(--aqi-good)',
      bgColor: 'rgba(34, 197, 94, 0.13)',
      borderColor: 'rgba(34, 197, 94, 0.5)',
      summary: 'Air quality is satisfactory and atmospheric pollutants pose minimal risk.',
      healthAdvice: 'Ideal condition for all outdoor physical recreation and walks.',
      exerciseAdvice: 'Perfect time for outdoor sports, marathon runs, and cycling.',
      ventilationAdvice: 'Open windows to bring clean natural airflow indoors.',
      maskAdvice: 'No protective mask required outdoors.',
    };
  }
  if (usAqi <= 100) {
    return {
      level: 'Moderate',
      category: 'moderate',
      color: '#eab308',
      textColor: 'var(--aqi-moderate)',
      bgColor: 'rgba(234, 179, 8, 0.13)',
      borderColor: 'rgba(234, 179, 8, 0.52)',
      summary: 'Air quality is acceptable; unusually sensitive individuals should observe symptoms.',
      healthAdvice: 'People with acute respiratory sensitivities or asthma may notice mild throat irritation.',
      exerciseAdvice: 'Safe for general workouts; sensitive individuals should moderate intensity.',
      ventilationAdvice: 'Windows can be opened; keep shut if dust or pollen is elevated.',
      maskAdvice: 'Generally not needed unless sensitive to dust and pollen.',
    };
  }
  if (usAqi <= 150) {
    return {
      level: 'Unhealthy for Sensitive Groups',
      category: 'sensitive',
      color: '#f97316',
      textColor: 'var(--aqi-sensitive)',
      bgColor: 'rgba(249, 115, 22, 0.14)',
      borderColor: 'rgba(249, 115, 22, 0.52)',
      summary: 'Members of sensitive groups (asthma, heart disease, elderly, children) may experience health effects.',
      healthAdvice: 'Active children and adults with respiratory diseases should limit prolonged outdoor exertion.',
      exerciseAdvice: 'Reduce intense outdoor exertion; shift endurance training indoors.',
      ventilationAdvice: 'Keep windows closed during peak traffic hours; use indoor air filtering.',
      maskAdvice: 'Sensitive individuals should consider wearing an N95/KN95 mask outdoors.',
    };
  }
  if (usAqi <= 200) {
    return {
      level: 'Unhealthy',
      category: 'unhealthy',
      color: '#ef4444',
      textColor: 'var(--aqi-unhealthy)',
      bgColor: 'rgba(239, 68, 68, 0.14)',
      borderColor: 'rgba(239, 68, 68, 0.52)',
      summary: 'Everyone may begin to experience health effects; sensitive groups may feel serious effects.',
      healthAdvice: 'Avoid prolonged outdoor exertion; sensitive groups should remain indoors in clean environments.',
      exerciseAdvice: 'Avoid outdoor exercise completely; exercise in filtered indoor spaces.',
      ventilationAdvice: 'Keep all windows tightly closed. Run HEPA air purifiers continuously.',
      maskAdvice: 'Wear a certified N95 or KN95 mask if you must go outdoors.',
    };
  }
  if (usAqi <= 300) {
    return {
      level: 'Very Unhealthy',
      category: 'very_unhealthy',
      color: '#a855f7',
      textColor: 'var(--aqi-very-unhealthy)',
      bgColor: 'rgba(168, 85, 247, 0.14)',
      borderColor: 'rgba(168, 85, 247, 0.52)',
      summary: 'Health alert: Increased risk of adverse health impacts for the entire population.',
      healthAdvice: 'The entire public should significantly limit all physical outdoor activity.',
      exerciseAdvice: 'Strictly avoid any outdoor exertion or endurance activity.',
      ventilationAdvice: 'Seal drafts and keep windows shut. Maintain air filtration.',
      maskAdvice: 'N95/KN95 respirator strongly recommended for any outdoor exposure.',
    };
  }
  return {
    level: 'Hazardous',
    category: 'hazardous',
    color: '#991b1b',
    textColor: 'var(--aqi-hazardous)',
    bgColor: 'rgba(153, 27, 27, 0.18)',
    borderColor: 'rgba(153, 27, 27, 0.55)',
    summary: 'Emergency health warning: High risk of serious adverse effects for the general population.',
    healthAdvice: 'Remain indoors, avoid physical exertion, and seek medical attention if symptoms arise.',
    exerciseAdvice: 'Cancel all outdoor activities and physical sports.',
    ventilationAdvice: 'Do not open windows. Keep indoor air sealed with active HEPA filtering.',
    maskAdvice: 'Do not go outside without an N95/P100 respirator.',
  };
}

export function getDominantPollutant(air?: AirQuality['current']): {
  name: string;
  formula: string;
  value: string;
  unit: string;
  status: string;
} {
  if (!air) return { name: 'Particulate Matter', formula: 'PM2.5', value: '--', unit: 'µg/m³', status: 'Good' };

  const candidates = [
    {
      name: 'Fine Particulate Matter',
      formula: 'PM2.5',
      ratio: (air.pm2_5 || 0) / 12,
      value: (air.pm2_5 || 0).toFixed(1),
      unit: 'µg/m³',
      status: (air.pm2_5 || 0) <= 12 ? 'Good' : (air.pm2_5 || 0) <= 35 ? 'Moderate' : 'Elevated',
    },
    {
      name: 'Coarse Inhalable Dust',
      formula: 'PM10',
      ratio: (air.pm10 || 0) / 54,
      value: (air.pm10 || 0).toFixed(1),
      unit: 'µg/m³',
      status: (air.pm10 || 0) <= 54 ? 'Good' : (air.pm10 || 0) <= 154 ? 'Moderate' : 'Elevated',
    },
    {
      name: 'Ground-level Ozone',
      formula: 'O₃',
      ratio: (air.ozone || 0) / 100,
      value: Math.round(air.ozone || 0).toString(),
      unit: 'µg/m³',
      status: (air.ozone || 0) <= 100 ? 'Good' : (air.ozone || 0) <= 160 ? 'Moderate' : 'Elevated',
    },
    {
      name: 'Nitrogen Dioxide',
      formula: 'NO₂',
      ratio: (air.nitrogen_dioxide || 0) / 40,
      value: (air.nitrogen_dioxide || 0).toFixed(1),
      unit: 'µg/m³',
      status: (air.nitrogen_dioxide || 0) <= 40 ? 'Good' : (air.nitrogen_dioxide || 0) <= 100 ? 'Moderate' : 'Elevated',
    },
    {
      name: 'Sulfur Dioxide',
      formula: 'SO₂',
      ratio: (air.sulphur_dioxide || 0) / 20,
      value: (air.sulphur_dioxide || 0).toFixed(1),
      unit: 'µg/m³',
      status: (air.sulphur_dioxide || 0) <= 20 ? 'Good' : 'Elevated',
    },
    {
      name: 'Carbon Monoxide',
      formula: 'CO',
      ratio: (air.carbon_monoxide || 0) / 4400,
      value: Math.round(air.carbon_monoxide || 0).toString(),
      unit: 'µg/m³',
      status: (air.carbon_monoxide || 0) <= 4400 ? 'Good' : 'Elevated',
    },
  ];

  candidates.sort((a, b) => b.ratio - a.ratio);
  return candidates[0];
}

export function getEffectiveTheme(themeSetting: AppTheme, isDaylight: boolean): 'light' | 'dark' {
  if (themeSetting === 'light' || themeSetting === 'day') return 'light';
  if (themeSetting === 'dark' || themeSetting === 'night') return 'dark';
  return isDaylight ? 'light' : 'dark';
}

export const WEATHER_TEXT: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  56: 'Freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Heavy freezing rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Rain showers',
  81: 'Showers',
  82: 'Heavy showers',
  85: 'Snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Storm with hail',
  99: 'Heavy thunderstorm',
};

export function weatherIcon(code: number, isDay = true) {
  if (!isDay && code === 0) return Moon;
  if (!isDay && (code === 1 || code === 2)) return Moon;
  if (code === 0) return Sun;
  if (code === 1 || code === 2) return CloudSun;
  if (code === 3) return Cloud;
  if ([45, 48].includes(code)) return CloudFog;
  if ([51, 53, 55, 56, 57].includes(code)) return CloudDrizzle;
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return CloudRain;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return CloudSnow;
  if ([95, 96, 99].includes(code)) return CloudLightning;
  return Cloud;
}

export type WeatherArchetype =
  | 'sun'
  | 'moon'
  | 'cloud'
  | 'partly-cloudy'
  | 'rain'
  | 'snow'
  | 'thunderstorm'
  | 'fog';

export function getWeatherArchetype(code: number, isDay = true): WeatherArchetype {
  if (!isDay && code === 0) return 'moon';
  if (!isDay && (code === 1 || code === 2)) return 'moon';
  if (code === 0) return 'sun';
  if (code === 1 || code === 2) return 'partly-cloudy';
  if (code === 3) return 'cloud';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'thunderstorm';
  return 'cloud';
}

export interface AtmosphericTheme {
  id: string;
  conditionText: string;
  bgGradient: string;
  haloGradient: string;
  glowColor: string;
  glowSpread: string;
  iconColor: string;
  accentColor: string;
  ringColor: string;
  timePhase: string;
}

export function clockMinutes(value: string) {
  const match = value.match(/T(\d{2}):(\d{2})/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

export function isHourDaylight(timeStr?: string, sunriseStr?: string, sunsetStr?: string): boolean {
  if (!timeStr || !sunriseStr || !sunsetStr) return true;
  const hourMins = clockMinutes(timeStr);
  const sunriseMins = clockMinutes(sunriseStr);
  const sunsetMins = clockMinutes(sunsetStr);
  return hourMins >= sunriseMins && hourMins <= sunsetMins;
}

export function getAtmosphericTheme(code: number, isDay = true): AtmosphericTheme {
  const conditionText = WEATHER_TEXT[code] ?? 'Changing skies';

  if ([51, 53, 55, 61, 80].includes(code)) {
    return {
      id: 'drizzle',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #134e5e 0%, #1c5f6e 42%, #144955 100%)',
      haloGradient: 'radial-gradient(circle, rgba(250, 204, 21, 0.94) 0%, rgba(234, 179, 8, 0.45) 36%, rgba(20, 184, 166, 0.16) 62%, transparent 80%)',
      glowColor: 'rgba(250, 204, 21, 0.78)',
      glowSpread: '0 0 44px rgba(250, 204, 21, 0.38)',
      iconColor: '#facc15',
      accentColor: '#facc15',
      ringColor: 'rgba(246, 240, 213, 0.14)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if ([56, 57, 66, 67].includes(code)) {
    return {
      id: 'sleet',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #164e63 0%, #1e3a5f 48%, #0f2942 100%)',
      haloGradient: 'radial-gradient(circle, rgba(186, 230, 253, 0.92) 0%, rgba(56, 189, 248, 0.42) 40%, transparent 75%)',
      glowColor: 'rgba(186, 230, 253, 0.85)',
      glowSpread: '0 0 44px rgba(56, 189, 248, 0.38)',
      iconColor: '#bae6fd',
      accentColor: '#7dd3fc',
      ringColor: 'rgba(186, 230, 253, 0.16)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if ([63, 65, 81, 82].includes(code)) {
    return {
      id: 'rain',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #0f2b38 0%, #164353 45%, #0e2733 100%)',
      haloGradient: 'radial-gradient(circle, rgba(56, 189, 248, 0.92) 0%, rgba(14, 165, 233, 0.42) 40%, transparent 75%)',
      glowColor: 'rgba(56, 189, 248, 0.85)',
      glowSpread: '0 0 45px rgba(56, 189, 248, 0.42)',
      iconColor: '#38bdf8',
      accentColor: '#38bdf8',
      ringColor: 'rgba(56, 189, 248, 0.15)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if ([95, 96, 99].includes(code)) {
    return {
      id: 'thunderstorm',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #1e112a 0%, #2e1045 45%, #180d24 100%)',
      haloGradient: 'radial-gradient(circle, rgba(216, 180, 254, 0.94) 0%, rgba(168, 85, 247, 0.48) 36%, rgba(234, 179, 8, 0.28) 55%, transparent 75%)',
      glowColor: 'rgba(216, 180, 254, 0.92)',
      glowSpread: '0 0 52px rgba(168, 85, 247, 0.48)',
      iconColor: '#e9d5ff',
      accentColor: '#e9d5ff',
      ringColor: 'rgba(216, 180, 254, 0.15)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return {
      id: 'snow',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #0c4a6e 0%, #0369a1 45%, #1e3a8a 100%)',
      haloGradient: 'radial-gradient(circle, rgba(224, 242, 254, 0.94) 0%, rgba(186, 230, 253, 0.48) 40%, transparent 75%)',
      glowColor: 'rgba(224, 242, 254, 0.92)',
      glowSpread: '0 0 45px rgba(186, 230, 253, 0.42)',
      iconColor: '#e0f2fe',
      accentColor: '#bae6fd',
      ringColor: 'rgba(224, 242, 254, 0.16)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if ([45, 48].includes(code)) {
    return {
      id: 'fog',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #27272a 0%, #3f3f46 50%, #1c1917 100%)',
      haloGradient: 'radial-gradient(circle, rgba(212, 212, 216, 0.78) 0%, rgba(161, 161, 170, 0.38) 40%, transparent 75%)',
      glowColor: 'rgba(212, 212, 216, 0.72)',
      glowSpread: '0 0 36px rgba(161, 161, 170, 0.32)',
      iconColor: '#d4d4d8',
      accentColor: '#e4e4e7',
      ringColor: 'rgba(255, 255, 255, 0.11)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if (code === 3) {
    return {
      id: 'overcast',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #334155 0%, #475569 50%, #1e293b 100%)',
      haloGradient: 'radial-gradient(circle, rgba(226, 232, 240, 0.72) 0%, rgba(148, 163, 184, 0.3) 40%, transparent 75%)',
      glowColor: 'rgba(226, 232, 240, 0.65)',
      glowSpread: '0 0 36px rgba(203, 213, 225, 0.28)',
      iconColor: '#e2e8f0',
      accentColor: '#cbd5e1',
      ringColor: 'rgba(255, 255, 255, 0.1)',
      timePhase: isDay ? 'Daylight' : 'Night time',
    };
  }

  if (code === 1 || code === 2) {
    if (isDay) {
      return {
        id: 'partly-cloudy-day',
        conditionText,
        bgGradient: 'linear-gradient(135deg, #155e75 0%, #1e6b7b 45%, #164e63 100%)',
        haloGradient: 'radial-gradient(circle, rgba(251, 191, 36, 0.94) 0%, rgba(245, 158, 11, 0.45) 36%, transparent 75%)',
        glowColor: 'rgba(251, 191, 36, 0.9)',
        glowSpread: '0 0 46px rgba(245, 158, 11, 0.42)',
        iconColor: '#fbbf24',
        accentColor: '#fbbf24',
        ringColor: 'rgba(255, 255, 255, 0.12)',
        timePhase: 'Daylight',
      };
    }
    return {
      id: 'partly-cloudy-night',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #0b1329 0%, #151d38 50%, #0d152b 100%)',
      haloGradient: 'radial-gradient(circle, rgba(165, 180, 252, 0.78) 0%, rgba(99, 102, 241, 0.3) 40%, transparent 75%)',
      glowColor: 'rgba(165, 180, 252, 0.72)',
      glowSpread: '0 0 36px rgba(129, 140, 248, 0.32)',
      iconColor: '#c7d2fe',
      accentColor: '#818cf8',
      ringColor: 'rgba(165, 180, 252, 0.1)',
      timePhase: 'Night time',
    };
  }

  if (isDay) {
    return {
      id: 'clear-day',
      conditionText,
      bgGradient: 'linear-gradient(135deg, #0369a1 0%, #0284c7 40%, #075985 100%)',
      haloGradient: 'radial-gradient(circle, rgba(253, 224, 71, 0.98) 0%, rgba(251, 191, 36, 0.6) 30%, rgba(56, 189, 248, 0.25) 55%, transparent 75%)',
      glowColor: 'rgba(253, 224, 71, 0.98)',
      glowSpread: '0 0 52px rgba(251, 191, 36, 0.62)',
      iconColor: '#fbbf24',
      accentColor: '#fbbf24',
      ringColor: 'rgba(255, 255, 255, 0.14)',
      timePhase: 'Daylight',
    };
  }

  return {
    id: 'clear-night',
    conditionText,
    bgGradient: 'linear-gradient(135deg, #090d16 0%, #111827 45%, #0f172a 100%)',
    haloGradient: 'radial-gradient(circle, rgba(199, 210, 254, 0.84) 0%, rgba(129, 140, 248, 0.35) 35%, transparent 70%)',
    glowColor: 'rgba(199, 210, 254, 0.78)',
    glowSpread: '0 0 42px rgba(165, 180, 252, 0.38)',
    iconColor: '#c7d2fe',
    accentColor: '#a5b4fc',
    ringColor: 'rgba(165, 180, 252, 0.1)',
    timePhase: 'Night time',
  };
}

export function getAtmosphericAmbientGradient(code: number, isDay = true): string {
  if (isDay && code === 0) {
    return 'radial-gradient(circle at 80% -5%, rgba(251, 191, 36, 0.22) 0%, rgba(245, 158, 11, 0.08) 35%, transparent 65%)';
  }
  if (!isDay && code === 0) {
    return 'radial-gradient(circle at 80% -5%, rgba(129, 140, 248, 0.20) 0%, rgba(99, 102, 241, 0.07) 35%, transparent 65%)';
  }
  if (isDay && (code === 1 || code === 2)) {
    return 'radial-gradient(circle at 80% -5%, rgba(245, 158, 11, 0.18) 0%, rgba(20, 184, 166, 0.07) 38%, transparent 65%)';
  }
  if (!isDay && (code === 1 || code === 2)) {
    return 'radial-gradient(circle at 80% -5%, rgba(99, 102, 241, 0.16) 0%, rgba(56, 189, 248, 0.06) 38%, transparent 65%)';
  }
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'radial-gradient(circle at 80% -5%, rgba(20, 184, 166, 0.20) 0%, rgba(56, 189, 248, 0.08) 40%, transparent 65%)';
  }
  if ([95, 96, 99].includes(code)) {
    return 'radial-gradient(circle at 80% -5%, rgba(168, 85, 247, 0.22) 0%, rgba(129, 140, 248, 0.09) 40%, transparent 65%)';
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return 'radial-gradient(circle at 80% -5%, rgba(56, 189, 248, 0.20) 0%, rgba(186, 230, 253, 0.08) 40%, transparent 65%)';
  }
  return 'radial-gradient(circle at 80% -5%, rgba(148, 163, 184, 0.17) 0%, rgba(203, 213, 225, 0.06) 40%, transparent 65%)';
}

export function convertTemp(celsius: number, unit: 'C' | 'F'): number {
  return unit === 'F' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatTempDisplay(celsius: number, unit: 'C' | 'F'): string {
  return `${Math.round(convertTemp(celsius, unit))}°`;
}

export function convertWind(kmh: number, unit: 'km/h' | 'mph' | 'm/s' | 'kn'): { value: string; unit: string } {
  switch (unit) {
    case 'mph':
      return { value: `${Math.round(kmh * 0.621371)}`, unit: 'mph' };
    case 'm/s':
      return { value: (kmh / 3.6).toFixed(1), unit: 'm/s' };
    case 'kn':
      return { value: `${Math.round(kmh * 0.539957)}`, unit: 'kn' };
    case 'km/h':
    default:
      return { value: `${Math.round(kmh)}`, unit: 'km/h' };
  }
}

export function formatPrecipDisplay(mm: number, unit: 'mm' | 'in'): string {
  if (unit === 'in') {
    return `${(mm * 0.0393701).toFixed(2)} in`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function formatTime(value: string, timezone?: string, format: '12h' | '24h' = '12h') {
  if (!value) return '';
  const timePart = value.split('T')[1]?.slice(0, 5);
  if (timePart) {
    const [hours, minutes] = timePart.split(':').map(Number);
    if (format === '24h') {
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }
    const suffix = hours >= 12 ? 'PM' : 'AM';
    const hour = hours % 12 || 12;
    return `${hour}:${String(minutes).padStart(2, '0')} ${suffix}`;
  }
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: format === '12h',
    timeZone: timezone,
  }).format(new Date(value));
}

export function shortDay(value: string) {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${value}T12:00:00Z`)
  );
}

export function fullDay(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T12:00:00Z`));
}

export function localLabel(timezone: string, format: '12h' | '24h' = '12h') {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: format === '12h',
    timeZone: timezone,
  }).format(new Date());
}

export function formatClockMinutes(value: number, format: '12h' | '24h' = '12h') {
  const minutes = ((Math.round(value) % 1440) + 1440) % 1440;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (format === '24h') {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hourNumber = hours % 12 || 12;
  return `${hourNumber}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function windDirection(degrees: number) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8];
}

export function uvLabel(value: number) {
  return value < 3 ? 'Low exposure' : value < 6 ? 'Moderate' : value < 8 ? 'High exposure' : 'Very high';
}

export function isSameLocation(a: Location, b: Location): boolean {
  if (a.id && b.id && a.id === b.id) return true;
  if (Math.abs(a.latitude - b.latitude) < 0.05 && Math.abs(a.longitude - b.longitude) < 0.05) {
    return true;
  }
  const normA = cleanCityOrVillageName(a.name).toLowerCase();
  const normB = cleanCityOrVillageName(b.name).toLowerCase();
  const cA = cleanCityOrVillageName(cleanCountryName(a.country)).toLowerCase();
  const cB = cleanCityOrVillageName(cleanCountryName(b.country)).toLowerCase();
  return Boolean(normA && normA === normB && cA === cB);
}
