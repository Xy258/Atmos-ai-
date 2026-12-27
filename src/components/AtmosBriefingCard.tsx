import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGenerateWeatherInsight } from '@workspace/api-client-react';
import {
  Activity,
  Check,
  ChevronDown,
  Compass,
  Gauge,
  HeartPulse,
  Sparkles,
} from 'lucide-react';
import { convertTemp, convertWind } from '@/lib/weatherUtils';
import type { AppSettings } from '@/types/weather';

const BRIEFING_FOCUS_OPTIONS = [
  {
    id: 'general' as const,
    label: 'Daily',
    fullTitle: 'General Daily Overview',
    desc: 'Everyday life advice: diurnal shifts, comfort, clothing & UV protection',
    icon: Sparkles,
  },
  {
    id: 'health' as const,
    label: 'Health',
    fullTitle: 'Health & Environmental Index',
    desc: 'UV index sunscreen thresholds, particulate respiration & thermal cardiac strain',
    icon: HeartPulse,
  },
  {
    id: 'commute' as const,
    label: 'Commuter',
    fullTitle: 'Transit & Commuter',
    desc: 'Precipitation timing, road delays, wind gusts & travel visibility',
    icon: Compass,
  },
  {
    id: 'outdoor' as const,
    label: 'Runner',
    fullTitle: 'Athletics & Runner',
    desc: 'Air quality, workout windows, humidity & thermal strain',
    icon: Activity,
  },
  {
    id: 'detailed' as const,
    label: 'Deep Dive',
    fullTitle: 'Meteorological Deep Dive',
    desc: 'Technical analysis: barometric pressure, dew points & frontal passages',
    icon: Gauge,
  },
];

export function AtmosBriefingCard({
  insight,
  onGenerate,
  briefingTone = 'general',
  onToneChange,
  locationName = 'your location',
  currentWeatherCode = 0,
  currentUvIndex,
  currentAqi,
  currentPm25,
  currentTemp,
  currentFeelsLike,
  currentHumidity,
  currentWindSpeed,
  currentPrecipProb,
  currentPressure,
  currentCloudCover,
  dailyHigh,
  dailyLow,
  upcomingDaily = [],
  tempUnit = 'C',
  windUnit = 'km/h',
}: {
  insight: ReturnType<typeof useGenerateWeatherInsight>;
  onGenerate: (overrideTone?: AppSettings['briefingTone']) => void;
  briefingTone?: AppSettings['briefingTone'];
  onToneChange?: (tone: AppSettings['briefingTone']) => void;
  locationName?: string;
  currentWeatherCode?: number;
  currentUvIndex?: number;
  currentAqi?: number;
  currentPm25?: number;
  currentTemp?: number;
  currentFeelsLike?: number;
  currentHumidity?: number;
  currentWindSpeed?: number;
  currentPrecipProb?: number;
  currentPressure?: number;
  currentCloudCover?: number;
  dailyHigh?: number;
  dailyLow?: number;
  upcomingDaily?: Array<{
    date: string;
    weatherCode: number;
    high: number;
    low: number;
    precipitationProbability: number;
  }>;
  tempUnit?: AppSettings['tempUnit'];
  windUnit?: AppSettings['windUnit'];
}) {
  const data = insight.data;
  const [focusMenuOpen, setFocusMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setFocusMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setFocusMenuOpen(false);
    }
    if (focusMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [focusMenuOpen]);

  const currentOption = BRIEFING_FOCUS_OPTIONS.find((o) => o.id === briefingTone) || BRIEFING_FOCUS_OPTIONS[0];
  const CurrentIcon = currentOption.icon;

  const formatTemp = (celsius: number) => `${Math.round(convertTemp(celsius, tempUnit))}°${tempUnit}`;
  const windDisplay = useMemo(() => {
    const kmh = currentWindSpeed !== undefined ? currentWindSpeed : 10;
    const conv = convertWind(kmh, windUnit);
    return `${conv.value} ${conv.unit}`;
  }, [currentWindSpeed, windUnit]);

  const fallbackWeatherHealthTip = useMemo(() => {
    const wind = currentWindSpeed !== undefined ? Math.round(currentWindSpeed) : 0;
    if ([95, 96, 99].includes(currentWeatherCode)) {
      return 'Thunderstorm safety: seek enclosed shelter immediately. Sudden pressure drops and airborne pollen fragmentation can trigger severe thunderstorm asthma.';
    }
    if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(currentWeatherCode)) {
      return 'Rain hazard: wet surfaces increase slipping risk. Keep footwear and head dry to prevent rapid thermal loss and post-commute chills.';
    }
    if ([71, 73, 75, 77, 85, 86].includes(currentWeatherCode)) {
      return 'Winter freeze hazard: inhaling sub-freezing air can constrict bronchial passages. Warm up gently indoors and wear high-traction footwear for black ice.';
    }
    if ([45, 48].includes(currentWeatherCode)) {
      return 'Fog caution: ground-level moisture traps fine vehicle particulates, which can irritate reactive airways; wear a light mask if sensitive.';
    }
    if (wind >= 32) {
      return `High wind advisory (${windDisplay}): airborne particulates and allergens can cause ocular irritation; wrap-around protective lenses recommended.`;
    }
    if (currentWeatherCode === 0) {
      return 'Clear sky solar exposure: direct sunlight increases ocular strain; wear 100% UV-blocking sunglasses and maintain regular hydration.';
    }
    return 'Overcast light: up to 80% of UV rays penetrate thin clouds; maintain skin awareness and hydration during midday hours.';
  }, [currentWeatherCode, currentWindSpeed, windDisplay]);

  const fallbackIndexHealthTips = useMemo(() => {
    const tips: Array<{ indexName: string; value: string; status: 'good' | 'moderate' | 'warning' | 'alert' | string; tip: string }> = [];

    const uv = currentUvIndex !== undefined ? Math.round(currentUvIndex * 10) / 10 : 4;
    if (uv >= 11) {
      tips.push({
        indexName: 'UV Index',
        value: `${uv} (Extreme)`,
        status: 'alert',
        tip: 'UV 11+ Extreme: unprotected skin burns in <10 mins. Stay indoors or in dense shade during midday; apply SPF 50+ sunscreen, wear wide-brim hat & UV400 sunglasses.',
      });
    } else if (uv >= 8) {
      tips.push({
        indexName: 'UV Index',
        value: `${uv} (Very High)`,
        status: 'warning',
        tip: 'UV 8+ detected: seek shade between 10am-4pm. Generously apply SPF 30-50+ sunscreen, reapply every 2 hours, and wear UV-protective sunglasses and a hat.',
      });
    } else if (uv >= 6) {
      tips.push({
        indexName: 'UV Index',
        value: `${uv} (High)`,
        status: 'warning',
        tip: 'UV 6+ High: solar radiation is elevated. Apply SPF 30+ sunscreen, wear UV sunglasses, and avoid prolonged unshaded midday exposure.',
      });
    } else if (uv >= 3) {
      tips.push({
        indexName: 'UV Index',
        value: `${uv} (Moderate)`,
        status: 'moderate',
        tip: 'UV 3+ detected: recommend applying SPF 30+ sunscreen, protective eyewear, and seeking shade during peak midday hours (11am-3pm).',
      });
    } else {
      tips.push({
        indexName: 'UV Index',
        value: `${uv} (Low)`,
        status: 'good',
        tip: 'UV < 3 Low: minimal UV radiation. Safe to enjoy daytime outdoor activities without high sunburn risk; light sunscreen optional.',
      });
    }

    const aqi = currentAqi !== undefined ? Math.round(currentAqi) : 38;
    if (aqi > 150) {
      tips.push({
        indexName: 'Air Quality',
        value: `AQI ${aqi} (Unhealthy)`,
        status: 'alert',
        tip: 'Everyone may experience health effects. Minimize prolonged outdoor exertion; wear an N95 mask and run indoor HEPA filtration.',
      });
    } else if (aqi > 100) {
      tips.push({
        indexName: 'Air Quality',
        value: `AQI ${aqi} (Sensitive Groups)`,
        status: 'warning',
        tip: 'Individuals with asthma or heart/lung conditions should reduce heavy outdoor exertion and monitor respiration.',
      });
    } else if (aqi > 50) {
      tips.push({
        indexName: 'Air Quality',
        value: `AQI ${aqi} (Moderate)`,
        status: 'moderate',
        tip: 'Air quality is acceptable; unusually sensitive individuals should watch for minor cough or respiratory irritation.',
      });
    } else {
      tips.push({
        indexName: 'Air Quality',
        value: `AQI ${aqi} (Good)`,
        status: 'good',
        tip: 'Clean, healthy air. Optimal for cardiovascular endurance, outdoor running, and deep aerobic breathing.',
      });
    }

    const tempC = currentTemp !== undefined ? currentTemp : 21;
    const feelsC = currentFeelsLike !== undefined ? currentFeelsLike : tempC;
    const displayTemp = Math.round(convertTemp(tempC, tempUnit));
    const displayFeels = Math.round(convertTemp(feelsC, tempUnit));
    if (feelsC >= 35) {
      tips.push({
        indexName: 'Thermal Comfort',
        value: `${displayFeels}°${tempUnit} (Extreme Heat)`,
        status: 'alert',
        tip: 'High risk of heat cramps, exhaustion, or stroke. Drink 500ml+ electrolyte fluids hourly, stay in air conditioning, and avoid peak exertion.',
      });
    } else if (feelsC >= 28) {
      tips.push({
        indexName: 'Thermal Comfort',
        value: `${displayFeels}°${tempUnit} (High Heat)`,
        status: 'warning',
        tip: 'Elevated thermal strain. Drink 300-400ml water per hour outdoors, wear lightweight breathable clothes, and take shade breaks.',
      });
    } else if (feelsC <= -5) {
      tips.push({
        indexName: 'Thermal Comfort',
        value: `${displayFeels}°${tempUnit} (Severe Cold)`,
        status: 'alert',
        tip: 'Frostbite risk on exposed skin in <30 min. Dress in windproof thermal layers, insulated gloves, and face covering.',
      });
    } else if (feelsC <= 5) {
      tips.push({
        indexName: 'Thermal Comfort',
        value: `${displayFeels}°${tempUnit} (Cold Chill)`,
        status: 'moderate',
        tip: 'Chilly conditions constrict peripheral blood vessels. Wear a warm jacket, scarf, and insulated gloves.',
      });
    } else {
      tips.push({
        indexName: 'Thermal Comfort',
        value: `${displayTemp}°${tempUnit} (Feels ${displayFeels}°${tempUnit})`,
        status: 'good',
        tip: 'Comfortable thermal equilibrium. Low physiological strain for standard daily routines and fitness.',
      });
    }

    return tips;
  }, [currentUvIndex, currentAqi, currentTemp, currentFeelsLike, tempUnit]);

  const computedFallbackBriefing = useMemo(() => {
    const tempC = currentTemp !== undefined ? currentTemp : 21;
    const feelsC = currentFeelsLike !== undefined ? currentFeelsLike : tempC;
    const humidity = currentHumidity !== undefined ? Math.round(currentHumidity) : 55;
    const wind = currentWindSpeed !== undefined ? Math.round(currentWindSpeed) : 10;
    const rain = currentPrecipProb !== undefined ? Math.round(currentPrecipProb) : 0;
    const uv = currentUvIndex !== undefined ? Math.round(currentUvIndex * 10) / 10 : 4;
    const aqi = currentAqi !== undefined ? Math.round(currentAqi) : 38;
    const pm25 = currentPm25 !== undefined ? Math.round(currentPm25 * 10) / 10 : Math.round(aqi * 0.28 * 10) / 10;
    const pressure = currentPressure !== undefined ? Math.round(currentPressure) : 1013;
    const cloudCover = currentCloudCover !== undefined ? Math.round(currentCloudCover) : 25;
    const highC = dailyHigh !== undefined ? dailyHigh : upcomingDaily[0] ? upcomingDaily[0].high : tempC + 3;
    const lowC = dailyLow !== undefined ? dailyLow : upcomingDaily[0] ? upcomingDaily[0].low : tempC - 4;
    const dewPointC = tempC - (100 - humidity) / 5;

    const dispTemp = formatTemp(tempC);
    const dispFeels = formatTemp(feelsC);
    const dispHigh = formatTemp(highC);
    const dispLow = formatTemp(lowC);
    const dispDew = formatTemp(dewPointC);
    const swingVal = Math.max(0, Math.round(convertTemp(highC, tempUnit) - convertTemp(lowC, tempUnit)));
    const dewSpreadVal = Math.round(convertTemp(tempC, tempUnit) - convertTemp(dewPointC, tempUnit));

    const nextRainDay = upcomingDaily.find((d) => d.precipitationProbability >= 45);
    const tomorrowHigh = upcomingDaily.length >= 2 ? formatTemp(upcomingDaily[1].high) : '';
    const upcomingTrend =
      upcomingDaily.length >= 2
        ? Math.round(upcomingDaily[1].high) > Math.round(highC) + 2
          ? `Expect warming toward ${tomorrowHigh} tomorrow.`
          : Math.round(upcomingDaily[1].high) < Math.round(highC) - 2
          ? `Cooler air arrives tomorrow with highs near ${tomorrowHigh}.`
          : `Temperatures remain steady near ${tomorrowHigh} tomorrow.`
        : '';

    const toneData: Record<
      AppSettings['briefingTone'],
      { headline: string; summary: string; recommendations: string[] }
    > = {
      general: {
        headline:
          rain > 50
            ? 'Showers Expected: Keep Rainwear Handy'
            : tempC >= 28
            ? 'Warm & Bright: Stay Cool Outdoors'
            : tempC <= 5
            ? 'Crisp & Cold: Layer Up Today'
            : 'Pleasant & Balanced Atmospheric Outlook',
        summary: `Currently ${dispTemp} (feels like ${dispFeels}) in ${locationName} with ${humidity}% humidity, ${windDisplay} winds, and ${rain}% rain chance. Expect a ${dispLow} to ${dispHigh} temperature range today with US AQI ${aqi}. ${upcomingTrend}`.trim(),
        recommendations: [
          uv >= 3
            ? uv >= 8
              ? `UV ${uv} (Very High): seek shade between 10am–4pm, wear UV-blocking sunglasses, and reapply SPF 50+ sunscreen.`
              : `UV ${uv} (Moderate/High): apply SPF 30+ sunscreen and wear protective eyewear during peak midday hours.`
            : `Thermal layering: ${swingVal}°${tempUnit} daily swing (${dispLow} low to ${dispHigh} high) at ${humidity}% humidity calls for light breathable layers.`,
          rain > 30
            ? `Precipitation outlook (${rain}%): pack an umbrella or water-resistant shell for passing showers.`
            : nextRainDay
            ? `Dry skies today (${rain}% rain chance, ${cloudCover}% cloud cover); next notable shower probability (${nextRainDay.precipitationProbability}%) arrives ${nextRainDay.date}.`
            : `Dry atmospheric column (${rain}% rain chance, ${windDisplay} wind) keeps outdoor errands smooth all day.`,
          aqi > 100
            ? `Air quality is sensitive (AQI ${aqi}, PM2.5 ${pm25} µg/m³); keep strenuous outdoor activity measured.`
            : `Air quality is healthy (AQI ${aqi}, PM2.5 ${pm25} µg/m³) with clear breathing comfort across ${locationName}.`,
          fallbackWeatherHealthTip,
        ],
      },
      health: {
        headline:
          uv >= 8
            ? 'High UV Radiation: Sun Protection Essential'
            : aqi > 100
            ? 'Sensitive Air Quality Advisory'
            : 'Optimal Bioclimatic Wellness Index',
        summary: `Physiological telemetry for ${locationName} reports UV Index ${uv}, US AQI ${aqi} (PM2.5 ${pm25} µg/m³), and apparent thermal strain near ${dispFeels} with ${humidity}% humidity. Dew point sits near ${dispDew} across a ${dispLow}–${dispHigh} daily temperature span.`,
        recommendations: [
          uv >= 3
            ? uv >= 8
              ? `UV ${uv} warning: seek shade between 10am–4pm, wear UV400 eyewear, and reapply broad-spectrum SPF 50+ every 2 hours.`
              : `UV ${uv} active: apply SPF 30+ sunscreen 15 minutes before midday outdoor exposure.`
            : `Low UV (${uv}) permits comfortable daytime outdoor light exposure with minimal burn risk.`,
          aqi > 100
            ? `Air quality is elevated (AQI ${aqi}, PM2.5 ${pm25} µg/m³); pace aerobic exertion and consider indoor filtered training.`
            : `Air quality is favorable (AQI ${aqi}, PM2.5 ${pm25} µg/m³); supportive of deep respiratory capacity and outdoor walking.`,
          feelsC >= 28
            ? `Hydration protocol: ${dispFeels} thermal load increases fluid loss—drink 350ml cool water every 45 minutes outdoors.`
            : feelsC <= 5
            ? `Cold air (${dispFeels} feels-like) constricts peripheral circulation; wear insulated thermal layers to preserve core warmth.`
            : `Balanced thermal load (${dispTemp}, feels ${dispFeels}) with ${humidity}% RH supports steady comfort and normal hydration.`,
          fallbackWeatherHealthTip,
        ],
      },
      commute: {
        headline:
          rain > 40
            ? 'Commuter Weather: Wet Road Hazards'
            : wind > 28
            ? 'Commuter Weather: Gusty Transit Advisory'
            : 'Commuter Weather: Clear Route Conditions',
        summary: `Transit conditions in ${locationName} show ${rain}% precipitation probability, ${windDisplay} surface winds, and ${dispTemp} air temperature (${dispLow}–${dispHigh} range). ${rain > 40 ? 'Wet pavement, spray plumes, and longer braking distances are likely.' : 'Sightlines and road friction remain favorable across main corridors.'}`,
        recommendations: [
          rain > 40
            ? `High rain risk (${rain}%): allow 5–10 extra minutes for wet-road braking distances and reduced visibility.`
            : `Low rain chance (${rain}%): dry roadway and rail corridors support normal commuter transit times.`,
          wind > 28
            ? `Crosswind alert (${windDisplay}): expect lateral gusts on bridges, elevated flyovers, and exposed cycling lanes.`
            : `Light ${windDisplay} winds ensure stable handling for cycling, motorcycles, and highway transit.`,
          uv >= 6
            ? `Elevated solar glare (UV ${uv}): keep polarized driving sunglasses handy during morning and afternoon glare windows.`
            : nextRainDay
            ? `Keep compact rain gear ready; next higher shower probability (${nextRainDay.precipitationProbability}%) arrives ${nextRainDay.date}.`
            : `Carry a light outer layer for the ${swingVal}°${tempUnit} swing between ${dispLow} morning lows and ${dispHigh} afternoon highs.`,
          fallbackWeatherHealthTip,
        ],
      },
      outdoor: {
        headline: "Athletics & Runner's Performance Index",
        summary: `Cardiorespiratory conditions in ${locationName}: ${dispTemp} (${dispFeels} feels-like), US AQI ${aqi} (PM2.5 ${pm25} µg/m³), ${humidity}% RH, and ${windDisplay} wind. ${tempC > 28 ? 'Heat dissipation requires early or late pacing.' : 'Aerodynamic drag and thermal load are well-balanced for training.'}`,
        recommendations: [
          tempC > 28
            ? `Peak temperatures near ${dispHigh} raise core strain; schedule tempo or long runs before 8am or after sunset.`
            : `Optimal workout conditions (${dispTemp}, dew point ${dispDew}) across morning and late-afternoon sessions.`,
          aqi <= 50
            ? `Clean air (AQI ${aqi}, PM2.5 ${pm25} µg/m³) supports peak VO2 max intervals and outdoor endurance blocks.`
            : `Moderate/elevated particulates (AQI ${aqi}, PM2.5 ${pm25} µg/m³); monitor breathing cadence during high-intensity efforts.`,
          uv >= 3
            ? `UV Index ${uv}: wear sweat-resistant SPF 30+ sunscreen, breathable moisture-wicking fabric, and sport sunglasses.`
            : `Mild UV (${uv}) and ${windDisplay} wind offer low solar strain—stay hydrated with 500ml water per 45 min of exercise.`,
          fallbackWeatherHealthTip,
        ],
      },
      detailed: {
        headline: 'Meteorological Deep Dive & Synoptic Dynamics',
        summary: `Surface observations in ${locationName}: ${dispTemp} (${dispFeels} apparent), ${humidity}% RH, estimated dew point ${dispDew}, pressure ${pressure} hPa, ${cloudCover}% cloud cover, and ${windDisplay} boundary wind. Diurnal range spans ${dispLow} to ${dispHigh} with ${rain}% precipitation probability.`,
        recommendations: [
          `Thermodynamic profile: ${dewSpreadVal}°${tempUnit} dew-point spread at ${humidity}% RH indicates ${humidity > 75 ? 'high boundary-layer moisture and elevated condensation/haze potential' : 'well-mixed air column moisture with comfortable evaporative cooling'}.`,
          rain > 30
            ? `Convective forcing: ${rain}% precipitation chance at ${pressure} hPa signals moisture convergence and passing shower cells.`
            : `Boundary-layer flow: steady ${windDisplay} horizontal winds at ${pressure} hPa with low (${rain}%) convective rainfall potential.`,
          `Diurnal & aerosol telemetry: ${swingVal}°${tempUnit} daily range (${dispLow}–${dispHigh}), UV ${uv}, and PM2.5 ${pm25} µg/m³ (US AQI ${aqi}). ${upcomingTrend}`.trim(),
          fallbackWeatherHealthTip,
        ],
      },
    };

    return toneData[briefingTone] || toneData.general;
  }, [
    briefingTone,
    locationName,
    currentTemp,
    currentFeelsLike,
    currentHumidity,
    currentWindSpeed,
    currentPrecipProb,
    currentUvIndex,
    currentAqi,
    currentPm25,
    currentPressure,
    currentCloudCover,
    dailyHigh,
    dailyLow,
    upcomingDaily,
    fallbackWeatherHealthTip,
    tempUnit,
    windDisplay,
  ]);

  const activeData = data || computedFallbackBriefing;
  const activeWeatherHealthTip = data?.weatherHealthTip || fallbackWeatherHealthTip;
  const activeIndexHealthTips =
    data?.indexHealthTips && data.indexHealthTips.length > 0 ? data.indexHealthTips : fallbackIndexHealthTips;

  return (
    <section className="insight-card" data-testid="card-ai-briefing">
      <div className="briefing-header-row">
        <div className="briefing-badge">
          <Activity size={14} />
          <span>Atmos Briefing</span>
        </div>

        <div className="briefing-focus-wrap" ref={dropdownRef}>
          <button
            type="button"
            className="briefing-focus-btn whitespace-nowrap shrink-0"
            onClick={() => setFocusMenuOpen((prev) => !prev)}
            aria-haspopup="true"
            aria-expanded={focusMenuOpen}
            title="Choose Atmos Briefing Focus"
          >
            <CurrentIcon size={12} className="text-amber-700 dark:text-amber-400 shrink-0" />
            <span className="briefing-focus-label">
              <span className="opacity-70 font-normal">Focus:</span> {currentOption.label}
            </span>
            <ChevronDown
              size={12}
              className={`transition-transform duration-200 opacity-70 ${focusMenuOpen ? 'rotate-180' : ''}`}
            />
          </button>

          <AnimatePresence>
            {focusMenuOpen && (
              <motion.div
                className="briefing-focus-dropdown"
                role="menu"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="briefing-focus-dropdown-header">Atmos Briefing Focus</div>
                {BRIEFING_FOCUS_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = briefingTone === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`briefing-focus-dropdown-item ${isSelected ? 'active' : ''}`}
                      onClick={() => {
                        onToneChange?.(opt.id);
                        setFocusMenuOpen(false);
                        onGenerate(opt.id);
                      }}
                      role="menuitem"
                    >
                      <div className="briefing-focus-item-icon">
                        <Icon size={13} />
                      </div>
                      <div className="briefing-focus-item-content">
                        <div className="briefing-focus-item-title">
                          <span>{opt.fullTitle}</span>
                          {isSelected && <Check size={13} className="text-amber-700 dark:text-amber-400 shrink-0" />}
                        </div>
                        <div className="briefing-focus-item-desc">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {insight.isPending ? (
        <>
          <div className="skeleton" style={{ height: 26, width: '75%', marginTop: 20 }} />
          <div className="skeleton" style={{ height: 44, width: '94%', marginTop: 13 }} />
          <div className="skeleton" style={{ height: 72, width: '100%', marginTop: 14 }} />
          <div className="skeleton" style={{ height: 60, width: '90%', marginTop: 14 }} />
        </>
      ) : (
        <>
          <h3 className="insight-title">{activeData.headline}</h3>
          <p className="insight-summary tabular-nums">{activeData.summary}</p>

          {activeWeatherHealthTip && (
            <div className="briefing-health-banner" data-testid="banner-weather-health-tip">
              <div className="briefing-health-icon">
                <HeartPulse size={15} />
              </div>
              <div className="briefing-health-content">
                <div className="briefing-health-tag">Condition Health Advisory</div>
                <p className="briefing-health-text">{activeWeatherHealthTip}</p>
              </div>
            </div>
          )}

          {activeIndexHealthTips && activeIndexHealthTips.length > 0 && (
            <div className="briefing-indices-grid" data-testid="grid-index-health-tips">
              {activeIndexHealthTips.map((tip, idx) => (
                <div key={idx} className={`briefing-index-card status-${tip.status}`} data-testid={`card-index-tip-${idx}`}>
                  <div className="briefing-index-head">
                    <span className="briefing-index-name">{tip.indexName}</span>
                    <span className={`briefing-index-badge tabular-nums ${tip.status}`}>{tip.value}</span>
                  </div>
                  <p className="briefing-index-tip">{tip.tip}</p>
                </div>
              ))}
            </div>
          )}

          <div className="recommendations">
            {activeData.recommendations.map((recommendation, index) => (
              <div
                className="recommendation tabular-nums"
                data-testid={`text-recommendation-${index}`}
                key={`${recommendation}-${index}`}
              >
                {recommendation}
              </div>
            ))}
          </div>
        </>
      )}

      <div className="briefing-footer-row flex items-center justify-between flex-wrap gap-2 mt-5 pt-3.5 border-t border-border/60">
        <button
          className="insight-button whitespace-nowrap"
          data-testid="button-generate-insight"
          onClick={() => onGenerate(briefingTone)}
          disabled={insight.isPending}
        >
          {insight.isPending
            ? 'Synthesizing atmosphere…'
            : data
            ? 'Regenerate AI briefing'
            : 'Generate AI briefing'}
        </button>

        {data?.generatedAt && (
          <span className="briefing-timestamp text-[11px] font-mono tabular-nums text-muted-foreground">
            Updated {new Date(data.generatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        )}
      </div>
    </section>
  );
}
