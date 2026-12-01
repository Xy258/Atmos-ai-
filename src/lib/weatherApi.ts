import { cleanCityOrVillageName, cleanCountryName } from '@/lib/locationUtils';
import type { AirQuality, Forecast, Location } from '@/types/weather';

const jsonCache = new Map<string, { timestamp: number; data: unknown }>();

let lastFetchServedFromCache = false;

export function getLastFetchServedFromCache(): boolean {
  return lastFetchServedFromCache;
}

export function resetLastFetchServedFromCache(): void {
  lastFetchServedFromCache = false;
}

export async function getJson<T>(url: string, signal?: AbortSignal, skipCache = false): Promise<T> {
  const cached = jsonCache.get(url);
  if (typeof navigator !== 'undefined' && !navigator.onLine && cached) {
    lastFetchServedFromCache = true;
    return cached.data as T;
  }

  if (!skipCache && cached && Date.now() - cached.timestamp < 50000) {
    return cached.data as T;
  }

  try {
    const response = await fetch(url, { signal });
    if (response.status === 429 && cached) {
      lastFetchServedFromCache = true;
      return cached.data as T;
    }
    if (response.status === 429) {
      await new Promise((r) => setTimeout(r, 1200));
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      const retryResponse = await fetch(url, { signal });
      if (retryResponse.ok) {
        const data = (await retryResponse.json()) as T;
        jsonCache.set(url, { timestamp: Date.now(), data });
        lastFetchServedFromCache = false;
        return data;
      }
    }
    if (!response.ok) {
      if (cached) {
        lastFetchServedFromCache = true;
        return cached.data as T;
      }
      if (typeof caches !== 'undefined') {
        try {
          const swMatch = await caches.match(url);
          if (swMatch) {
            const swData = (await swMatch.json()) as T;
            jsonCache.set(url, { timestamp: Date.now(), data: swData });
            lastFetchServedFromCache = true;
            return swData;
          }
        } catch {
          // ignore
        }
      }
      throw new Error('The weather service is having trouble right now.');
    }
    const data = (await response.json()) as T;
    jsonCache.set(url, { timestamp: Date.now(), data });
    lastFetchServedFromCache = response.headers.get('X-Atmos-Cache') === 'HIT';
    return data;
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' || signal?.aborted) {
      throw err;
    }
    if (cached) {
      lastFetchServedFromCache = true;
      return cached.data as T;
    }
    if (typeof caches !== 'undefined') {
      try {
        const swMatch = await caches.match(url);
        if (swMatch) {
          const swData = (await swMatch.json()) as T;
          jsonCache.set(url, { timestamp: Date.now(), data: swData });
          lastFetchServedFromCache = true;
          return swData;
        }
      } catch {
        // ignore
      }
    }
    throw err;
  }
}

export async function detectLocationByIp(): Promise<Location | null> {
  try {
    const res = await fetch('/api/weather/ip-location');
    if (res.ok) {
      const data = (await res.json()) as {
        id?: number;
        city?: string;
        latitude?: number;
        longitude?: number;
        country?: string;
        region?: string;
      };
      if (data?.city && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        return {
          id: data.id || Math.round(Math.abs(data.latitude * 10000 + data.longitude * 100)),
          name: cleanCityOrVillageName(data.city),
          latitude: data.latitude,
          longitude: data.longitude,
          country: cleanCityOrVillageName(cleanCountryName(data.country)),
          admin1: cleanCityOrVillageName(data.region || ''),
        };
      }
    }
  } catch {
    // Continue to client-side fallback
  }

  try {
    const res = await fetch('https://ipwho.is/');
    if (res.ok) {
      const data = (await res.json()) as {
        success?: boolean;
        city?: string;
        latitude?: number;
        longitude?: number;
        country?: string;
        region?: string;
      };
      if (data?.success !== false && data?.city && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        return {
          id: Math.round(Math.abs(data.latitude * 10000 + data.longitude * 100)),
          name: cleanCityOrVillageName(data.city),
          latitude: data.latitude,
          longitude: data.longitude,
          country: cleanCityOrVillageName(cleanCountryName(data.country)),
          admin1: cleanCityOrVillageName(data.region || ''),
        };
      }
    }
  } catch {
    // Continue
  }

  return null;
}

export async function reverseGeocodeCoordinates(latitude: number, longitude: number): Promise<Location> {
  const locationId = Math.round(Math.abs(latitude * 10000 + longitude * 100));

  try {
    const res = await fetch(`/api/weather/reverse-geocode?latitude=${latitude}&longitude=${longitude}`);
    if (res.ok) {
      const data = (await res.json()) as {
        id?: number;
        name?: string;
        country?: string;
        admin1?: string;
      };
      if (
        data?.name &&
        data.name !== 'Detected City' &&
        data.name !== 'Detected Location' &&
        data.name !== 'My Location'
      ) {
        return {
          id: data.id || locationId,
          name: cleanCityOrVillageName(data.name),
          latitude,
          longitude,
          country: cleanCityOrVillageName(cleanCountryName(data.country)),
          admin1: cleanCityOrVillageName(data.admin1 || ''),
        };
      }
    }
  } catch {
    // Continue to client-side reverse geocoding
  }

  try {
    const photonRes = await fetch(
      `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`
    );
    if (photonRes.ok) {
      const data = (await photonRes.json()) as {
        features?: Array<{
          properties?: {
            osm_key?: string;
            osm_value?: string;
            city?: string;
            town?: string;
            village?: string;
            hamlet?: string;
            suburb?: string;
            neighbourhood?: string;
            locality?: string;
            municipality?: string;
            county?: string;
            district?: string;
            state?: string;
            country?: string;
            name?: string;
            type?: string;
          };
        }>;
      };
      const props = data?.features?.[0]?.properties;
      if (props) {
        const isPlaceFeature =
          props.osm_key === 'place' &&
          ['city', 'town', 'village', 'hamlet', 'suburb', 'quarter', 'neighbourhood', 'locality'].includes(
            props.osm_value || props.type || ''
          );

        const rawCityName =
          (isPlaceFeature ? props.name : undefined) ||
          props.city ||
          props.town ||
          props.village ||
          props.hamlet ||
          props.suburb ||
          props.neighbourhood ||
          props.locality ||
          props.municipality ||
          (props.type !== 'house' && props.type !== 'amenity' && props.osm_key !== 'highway' ? props.name : undefined) ||
          props.county ||
          props.district;
        const cityName = cleanCityOrVillageName(rawCityName);
        if (cityName) {
          return {
            id: locationId,
            name: cityName,
            latitude,
            longitude,
            country: cleanCityOrVillageName(cleanCountryName(props.country)),
            admin1: cleanCityOrVillageName(props.state || ''),
          };
        }
      }
    }
  } catch {
    // Continue to Nominatim fallback
  }

  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
      { headers: { Accept: 'application/json' } }
    );
    if (nomRes.ok) {
      const data = (await nomRes.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          hamlet?: string;
          suburb?: string;
          municipality?: string;
          locality?: string;
          county?: string;
          state_district?: string;
          state?: string;
          country?: string;
        };
      };
      const addr = data.address;
      const rawCityName =
        addr?.city ||
        addr?.town ||
        addr?.village ||
        addr?.hamlet ||
        addr?.suburb ||
        addr?.locality ||
        addr?.municipality ||
        addr?.county ||
        addr?.state_district ||
        addr?.state;
      const cityName = cleanCityOrVillageName(rawCityName);
      if (cityName) {
        return {
          id: locationId,
          name: cityName,
          latitude,
          longitude,
          country: cleanCityOrVillageName(cleanCountryName(addr?.country)),
          admin1: cleanCityOrVillageName(addr?.state || ''),
        };
      }
    }
  } catch {
    // Continue to fallback
  }

  try {
    const bdcRes = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
    );
    if (bdcRes.ok) {
      const data = (await bdcRes.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
      };
      const rawCityName = data.city || data.locality || data.principalSubdivision;
      const cityName = cleanCityOrVillageName(rawCityName);
      if (cityName) {
        return {
          id: locationId,
          name: cityName,
          latitude,
          longitude,
          country: cleanCityOrVillageName(cleanCountryName(data.countryName)),
          admin1: cleanCityOrVillageName(data.principalSubdivision || ''),
        };
      }
    }
  } catch {
    // Continue to fallback
  }

  return {
    id: locationId,
    name: 'Detected Location',
    latitude,
    longitude,
  };
}

export interface OpenWeatherBundleResponse {
  available: boolean;
  stationName?: string;
  observedAt?: string;
  current?: {
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    pressure: number;
    seaLevelPressure?: number;
    groundLevelPressure?: number;
    visibilityKm: number;
    windSpeedKmh: number;
    windDeg: number;
    windGustKmh?: number;
    cloudCover: number;
    precipitationMm1h: number;
    weatherId: number;
    weatherCode: number;
    weatherMain: string;
    weatherDescription: string;
  };
  airPollution?: {
    owmAqi: number;
    pm2_5: number;
    pm10: number;
    no2: number;
    o3: number;
    so2: number;
    co: number;
    nh3: number;
    no: number;
  } | null;
}

export function fuseOpenWeatherWithOpenMeteo(
  nextForecast: Forecast,
  nextAir: AirQuality,
  owm: OpenWeatherBundleResponse | null
): { forecast: Forecast; air: AirQuality; fused: boolean } {
  if (!owm?.available || !owm.current) {
    return { forecast: nextForecast, air: nextAir, fused: false };
  }

  const oc = owm.current;
  const om = nextForecast.current;
  const blend = (a: number, b: number, weightA = 0.55) =>
    Math.round((a * weightA + b * (1 - weightA)) * 10) / 10;

  const isHazardOwmCode = [95, 96, 99, 65, 63, 61, 55, 53, 51, 75, 73, 71, 45, 48].includes(
    oc.weatherCode
  );
  const resolvedCode =
    om.weather_code <= 3 && (isHazardOwmCode || oc.precipitationMm1h > 0)
      ? oc.weatherCode
      : om.weather_code;

  const currentHourKey = `${om.time.slice(0, 13)}:00`;
  const currentHourIdx = Math.max(
    0,
    nextForecast.hourly.time.findIndex((t) => t === currentHourKey)
  );
  const nextVisibility = [...nextForecast.hourly.visibility];
  if (oc.visibilityKm > 0 && currentHourIdx < nextVisibility.length) {
    const omVisM = nextVisibility[currentHourIdx] ?? 10000;
    nextVisibility[currentHourIdx] = Math.round(oc.visibilityKm * 1000 * 0.65 + omVisM * 0.35);
  }

  const fusedForecast: Forecast = {
    ...nextForecast,
    current: {
      ...om,
      temperature_2m: blend(oc.temperature, om.temperature_2m, 0.55),
      apparent_temperature: blend(oc.apparentTemperature, om.apparent_temperature, 0.55),
      relative_humidity_2m: Math.round(blend(oc.humidity, om.relative_humidity_2m, 0.55)),
      surface_pressure: blend(
        oc.groundLevelPressure ?? oc.pressure,
        om.surface_pressure ?? oc.pressure,
        0.55
      ),
      wind_speed_10m: blend(oc.windSpeedKmh, om.wind_speed_10m, 0.5),
      wind_gusts_10m:
        oc.windGustKmh != null && om.wind_gusts_10m != null
          ? Math.max(oc.windGustKmh, om.wind_gusts_10m)
          : oc.windGustKmh ?? om.wind_gusts_10m,
      cloud_cover: Math.round(blend(oc.cloudCover, om.cloud_cover, 0.55)),
      precipitation: Math.max(om.precipitation, oc.precipitationMm1h),
      rain: Math.max(om.rain, oc.precipitationMm1h),
      weather_code: resolvedCode,
    },
    hourly: {
      ...nextForecast.hourly,
      visibility: nextVisibility,
    },
  };

  let fusedAir = nextAir;
  if (owm.airPollution && nextAir?.current) {
    const ap = owm.airPollution;
    const ac = nextAir.current;
    const blendOpt = (owmVal: number, omVal?: number) =>
      omVal != null && omVal > 0 && owmVal > 0
        ? Math.round(((owmVal + omVal) / 2) * 10) / 10
        : omVal ?? owmVal;

    fusedAir = {
      ...nextAir,
      current: {
        ...ac,
        pm2_5: blendOpt(ap.pm2_5, ac.pm2_5) ?? ac.pm2_5,
        pm10: blendOpt(ap.pm10, ac.pm10),
        nitrogen_dioxide: blendOpt(ap.no2, ac.nitrogen_dioxide),
        ozone: blendOpt(ap.o3, ac.ozone),
        sulphur_dioxide: blendOpt(ap.so2, ac.sulphur_dioxide),
        carbon_monoxide: blendOpt(ap.co, ac.carbon_monoxide),
      },
    };
  }

  return { forecast: fusedForecast, air: fusedAir, fused: true };
}

export async function searchCombinedLocations(query: string, signal?: AbortSignal): Promise<Location[]> {
  try {
    const res = await fetch(`/api/weather/search?q=${encodeURIComponent(query)}`, { signal });
    if (res.ok) {
      const data = (await res.json()) as { results?: Location[] };
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results;
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError' || signal?.aborted) throw err;
  }
  const fallback = await getJson<{ results?: Location[] }>(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      query
    )}&count=6&language=en&format=json`,
    signal
  );
  return fallback.results ?? [];
}
