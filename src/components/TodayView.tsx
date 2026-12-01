import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGenerateWeatherInsight } from '@workspace/api-client-react';
import {
  ArrowRight,
  Cloud,
  Compass,
  Droplets,
  Gauge,
  RefreshCw,
  Sun,
  Thermometer,
  Umbrella,
  Wind,
} from 'lucide-react';
import { HourlyTemperatureChart } from '@/components/HourlyTemperatureChart';
import { SevereWeatherAlertBanner, evaluateSevereWeatherAlert } from '@/components/SevereWeatherAlertBanner';
import { UvIndexMiniChart } from '@/components/UvIndexMiniChart';
import { WindRoseVisualization } from '@/components/WindRoseVisualization';
import { PrecipitationMiniChart } from '@/components/PrecipitationMiniChart';
import { VisibilityClarityMini } from '@/components/VisibilityClarityMini';
import { HumidityMiniMeter } from '@/components/HumidityMiniMeter';
import { PressureMiniGauge } from '@/components/PressureMiniGauge';
import { FeelsLikeMiniMeter } from '@/components/FeelsLikeMiniMeter';
import { CloudCoverMiniMeter } from '@/components/CloudCoverMiniMeter';
import { AtmosphericStateWeatherAnimation } from '@/components/AtmosphericStateWeatherAnimation';
import { AnimatedWeatherIcon, AtmosphericGradientCrossfade } from '@/components/AnimatedWeatherIcon';
import { AtmosBriefingCard } from '@/components/AtmosBriefingCard';
import { DaylightArc } from '@/components/DaylightArc';
import { DataCard, dataGridContainerVariants } from '@/components/DataCard';
import { cleanCityOrVillageName } from '@/lib/locationUtils';
import {
  WEATHER_TEXT,
  convertTemp,
  convertWind,
  formatPrecipDisplay,
  formatTempDisplay,
  formatTime,
  getAqiDetails,
  getAtmosphericTheme,
  isHourDaylight,
  uvLabel,
  windDirection,
} from '@/lib/weatherUtils';
import type { AirQuality, AppSettings, Forecast, Location } from '@/types/weather';

export function TodayView({
  forecast,
  daily,
  current,
  air,
  visibilityKm,
  hourlyStart,
  insight,
  onGenerateInsight,
  onNavigateToAirQuality,
  onNavigateToWaterQuality,
  settings,
  onUpdateSettings,
  location,
}: {
  forecast: Forecast;
  daily: Forecast['daily'];
  current: Forecast['current'];
  air?: AirQuality['current'];
  visibilityKm: number;
  hourlyStart: number;
  insight: ReturnType<typeof useGenerateWeatherInsight>;
  onGenerateInsight: (overrideTone?: AppSettings['briefingTone']) => void;
  onNavigateToAirQuality: () => void;
  onNavigateToWaterQuality: () => void;
  settings: AppSettings;
  onUpdateSettings?: Dispatch<SetStateAction<AppSettings>>;
  location: Location;
}) {
  const [selectedHour, setSelectedHour] = useState(hourlyStart);

  useEffect(() => {
    setSelectedHour(hourlyStart);
  }, [hourlyStart, current.time]);

  const isViewingSelectedHour = selectedHour !== hourlyStart;
  const activeWeatherCode = isViewingSelectedHour
    ? (forecast.hourly.weather_code[selectedHour] ?? current.weather_code)
    : current.weather_code;

  const localIsDay = isViewingSelectedHour
    ? isHourDaylight(forecast.hourly.time[selectedHour], daily.sunrise[0], daily.sunset[0])
    : current.is_day === 1;

  const activeIsDay = localIsDay;

  const activeTemp = isViewingSelectedHour
    ? (forecast.hourly.temperature_2m[selectedHour] ?? current.temperature_2m)
    : current.temperature_2m;
  const activeApparentTemp = isViewingSelectedHour
    ? (forecast.hourly.apparent_temperature?.[selectedHour] ?? activeTemp)
    : current.apparent_temperature;
  const activeHumidity = isViewingSelectedHour
    ? (forecast.hourly.relative_humidity_2m[selectedHour] ?? current.relative_humidity_2m)
    : current.relative_humidity_2m;
  const activeRainChance = isViewingSelectedHour
    ? (forecast.hourly.precipitation_probability[selectedHour] ?? 0)
    : (forecast.hourly.precipitation_probability[hourlyStart] ?? 0);
  const activeWindSpeed = isViewingSelectedHour
    ? (forecast.hourly.wind_speed_10m[selectedHour] ?? current.wind_speed_10m)
    : current.wind_speed_10m;

  const activeWindInfo = convertWind(activeWindSpeed, settings.windUnit);
  const atmosphericTheme = getAtmosphericTheme(activeWeatherCode, activeIsDay);

  const currentWindInfo = convertWind(current.wind_speed_10m, settings.windUnit);
  const selectedWindInfo = convertWind(forecast.hourly.wind_speed_10m[selectedHour] || 0, settings.windUnit);

  const convertedReal = Math.round(convertTemp(current.temperature_2m, settings.tempUnit));
  const convertedFeels = Math.round(convertTemp(current.apparent_temperature, settings.tempUnit));
  const feelsDiff = convertedFeels - convertedReal;

  const activeAlert = useMemo(() => {
    return evaluateSevereWeatherAlert({
      weatherCode: activeWeatherCode,
      windSpeedKmh: activeWindSpeed,
      windGustsKmh:
        current.wind_gusts_10m ??
        (forecast.daily.wind_speed_10m_max?.[0] ? forecast.daily.wind_speed_10m_max[0] * 1.15 : undefined),
      locationName: cleanCityOrVillageName(location.name),
      simulated: settings.simulateAlert,
    });
  }, [activeWeatherCode, activeWindSpeed, current.wind_gusts_10m, forecast.daily, location.name, settings.simulateAlert]);

  const aqiDetails = useMemo(() => getAqiDetails(air?.us_aqi ?? 0), [air?.us_aqi]);

  return (
    <div className="animate-rise">
      <AnimatePresence>
        {activeAlert && (
          <SevereWeatherAlertBanner
            key={activeAlert.id}
            alert={activeAlert}
          />
        )}
      </AnimatePresence>

      <div className="hero-grid">
        <section
          className="atmospheric-card"
          data-testid="card-current-conditions"
        >
          <AtmosphericGradientCrossfade
            gradient={atmosphericTheme.bgGradient}
            themeKey={`${atmosphericTheme.id}-${activeWeatherCode}-${activeIsDay ? 'day' : 'night'}`}
          />

          <AtmosphericStateWeatherAnimation
            weatherCode={activeWeatherCode}
            isDay={activeIsDay}
            windSpeed={activeWindSpeed}
            windDirection={
              isViewingSelectedHour
                ? (forecast.hourly.wind_direction_10m?.[selectedHour] ?? current.wind_direction_10m)
                : current.wind_direction_10m
            }
            cloudCover={current.cloud_cover}
            precipitation={current.precipitation}
          />

          <AnimatePresence initial={false}>
            <motion.svg
              key={`arcs-${atmosphericTheme.id}-${activeIsDay ? 'day' : 'night'}`}
              className="atmospheric-arcs-svg"
              viewBox="0 0 400 320"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.95 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: 'easeInOut' }}
            >
              <circle cx="340" cy="50" r="70" stroke={atmosphericTheme.ringColor} strokeWidth="1.2" strokeDasharray="3 3" />
              <circle cx="340" cy="50" r="140" stroke={atmosphericTheme.ringColor} strokeWidth="1.2" />
              <circle cx="340" cy="50" r="220" stroke={atmosphericTheme.ringColor} strokeWidth="1.2" />
              <circle cx="340" cy="50" r="310" stroke={atmosphericTheme.ringColor} strokeWidth="1.2" />
              <circle cx="340" cy="50" r="410" stroke={atmosphericTheme.ringColor} strokeWidth="1.2" />
            </motion.svg>
          </AnimatePresence>

          <div className="atmospheric-top-row">
            <div>
              <div className="atmospheric-kicker-row">
                <span className="atmospheric-kicker">Atmospheric state</span>
                {isViewingSelectedHour && (
                  <button
                    type="button"
                    className="atmospheric-reset-pill whitespace-nowrap"
                    onClick={() => setSelectedHour(hourlyStart)}
                    title="Reset to live current conditions"
                  >
                    <span>
                      {formatTime(forecast.hourly.time[selectedHour], forecast.timezone, settings.timeFormat)} · Reset
                    </span>
                    <RefreshCw size={10} />
                  </button>
                )}
              </div>
              <AnimatePresence mode="wait">
                <motion.h2
                  key={`condition-${activeWeatherCode}`}
                  className="atmospheric-condition-title"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                  {WEATHER_TEXT[activeWeatherCode] ?? 'Changing skies'}
                </motion.h2>
              </AnimatePresence>
            </div>

            <div
              className="atmospheric-beacon-wrap"
              title={`${WEATHER_TEXT[activeWeatherCode]} (${activeIsDay ? 'Daylight' : 'Night'})`}
            >
              <motion.div
                className="atmospheric-glow-halo"
                style={{
                  background: atmosphericTheme.haloGradient,
                  boxShadow: atmosphericTheme.glowSpread,
                }}
                animate={{
                  scale: [0.93, 1.15, 0.93],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 4.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              <AnimatedWeatherIcon
                code={activeWeatherCode}
                isDay={activeIsDay}
                variant="hero"
                className="atmospheric-beacon-icon"
                style={{
                  color: atmosphericTheme.iconColor,
                  filter: `drop-shadow(0 0 16px ${atmosphericTheme.glowColor})`,
                }}
              />
            </div>
          </div>

          <div className="atmospheric-temp-section">
            <div className="atmospheric-temp-val-wrap tabular-nums">
              <AnimatePresence mode="wait">
                <motion.span
                  key={`temp-${Math.round(convertTemp(activeTemp, settings.tempUnit))}`}
                  className="atmospheric-temp-number"
                  data-testid="text-current-temperature"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                >
                  {Math.round(convertTemp(activeTemp, settings.tempUnit))}°
                </motion.span>
              </AnimatePresence>
              <span className="atmospheric-temp-unit">{settings.tempUnit}</span>
            </div>

            <div className="atmospheric-feels-line tabular-nums">
              Feels like {formatTempDisplay(activeApparentTemp, settings.tempUnit)} ·{' '}
              {activeIsDay ? 'Daylight' : 'Night time'} · Humidity {activeHumidity}%
            </div>
          </div>

          <div className="atmospheric-meta-row tabular-nums">
            <div className="atmospheric-meta-chip">
              <Wind size={16} style={{ color: atmosphericTheme.accentColor }} />
              <span>{activeWindInfo.value} {activeWindInfo.unit}</span>
            </div>
            <div className="atmospheric-meta-chip">
              <Droplets size={16} style={{ color: atmosphericTheme.accentColor }} />
              <span>{activeHumidity}% humidity</span>
            </div>
            <div className="atmospheric-meta-chip">
              <Umbrella size={16} style={{ color: atmosphericTheme.accentColor }} />
              <span>{activeRainChance}% rain chance</span>
            </div>
          </div>
        </section>

        <DaylightArc
          sunrise={daily.sunrise[0]}
          sunset={daily.sunset[0]}
          currentTime={current.time}
          timeFormat={settings.timeFormat}
          locationName={cleanCityOrVillageName(location.name)}
          locationKey={`${location.latitude.toFixed(3)}_${location.longitude.toFixed(3)}`}
        />
      </div>

      <motion.div
        className="data-grid"
        key={`data-grid-${location.latitude}-${location.longitude}`}
        variants={dataGridContainerVariants}
        initial="hidden"
        animate="visible"
      >
        <DataCard
          icon={Wind}
          label="Wind"
          value={currentWindInfo.value}
          unit={currentWindInfo.unit}
          caption={`${windDirection(current.wind_direction_10m)} direction (${current.wind_direction_10m}°)`}
        >
          <WindRoseVisualization
            direction={current.wind_direction_10m}
            speed={current.wind_speed_10m}
            unit={settings.windUnit}
            gusts={
              current.wind_gusts_10m ??
              (forecast.daily.wind_speed_10m_max?.[0] ? forecast.daily.wind_speed_10m_max[0] * 1.15 : undefined)
            }
            hourlyDirections={forecast.hourly.wind_direction_10m}
            hourlySpeeds={forecast.hourly.wind_speed_10m}
            startIndex={hourlyStart}
          />
        </DataCard>

        <DataCard
          icon={Umbrella}
          label="Precipitation"
          value={`${forecast.hourly.precipitation_probability[hourlyStart] ?? 0}`}
          unit="%"
          caption={
            current.precipitation > 0
              ? `${formatPrecipDisplay(current.precipitation, settings.precipUnit)} active rainfall`
              : 'Probability this hour'
          }
        >
          <PrecipitationMiniChart
            hourlyProbability={forecast.hourly.precipitation_probability}
            hourlyTimes={forecast.hourly.time}
            startIndex={hourlyStart}
            currentPrecipitationMm={current.precipitation}
            precipUnit={settings.precipUnit}
            timezone={forecast.timezone}
            timeFormat={settings.timeFormat}
          />
        </DataCard>

        <DataCard
          icon={Sun}
          label="UV index"
          value={`${Math.round(current.uv_index)}`}
          unit="/ 11"
          caption={uvLabel(current.uv_index)}
        >
          <UvIndexMiniChart
            hourlyTimes={forecast.hourly.time}
            hourlyUv={forecast.hourly.uv_index}
            startIndex={hourlyStart}
            timezone={forecast.timezone}
            timeFormat={settings.timeFormat}
          />
        </DataCard>

        <DataCard
          icon={Gauge}
          label="Visibility"
          value={
            settings.windUnit === 'mph'
              ? (visibilityKm * 0.621371).toFixed(1)
              : visibilityKm.toFixed(1)
          }
          unit={settings.windUnit === 'mph' ? 'mi' : 'km'}
          caption="Horizon optical clarity"
        >
          <VisibilityClarityMini
            visibilityKm={visibilityKm}
            unit={settings.windUnit === 'mph' ? 'mi' : 'km'}
            relativeHumidity={current.relative_humidity_2m}
            dewPointC={current.dew_point_2m}
          />
        </DataCard>

        <DataCard
          icon={Droplets}
          label="Humidity"
          value={`${Math.round(current.relative_humidity_2m)}`}
          unit="%"
          caption={`Dew point ${
            current.dew_point_2m != null
              ? `${Math.round(convertTemp(current.dew_point_2m, settings.tempUnit))}°${settings.tempUnit}`
              : `${Math.round(convertTemp(current.relative_humidity_2m * 0.18 + 5, settings.tempUnit))}°${settings.tempUnit}`
          }`}
        >
          <HumidityMiniMeter
            relativeHumidity={current.relative_humidity_2m}
            dewPointC={current.dew_point_2m}
            tempUnit={settings.tempUnit}
          />
        </DataCard>

        <DataCard
          icon={Compass}
          label="Pressure"
          value={
            settings.tempUnit === 'F' && current.surface_pressure
              ? (current.surface_pressure * 0.02953).toFixed(2)
              : current.surface_pressure
              ? `${Math.round(current.surface_pressure)}`
              : '1013'
          }
          unit={settings.tempUnit === 'F' ? 'inHg' : 'hPa'}
          caption={
            current.surface_pressure && current.surface_pressure > 1022
              ? 'High pressure system · Fair'
              : current.surface_pressure && current.surface_pressure < 1005
              ? 'Low pressure trough · Front'
              : 'Standard barometric baseline'
          }
        >
          <PressureMiniGauge
            surfacePressureHpa={current.surface_pressure ?? 1013}
            pressureTrend="steady"
            elevationM={forecast.elevation ?? location.elevation ?? undefined}
          />
        </DataCard>

        <DataCard
          icon={Thermometer}
          label="Feels like"
          value={`${convertedFeels}`}
          unit={`°${settings.tempUnit}`}
          caption={
            feelsDiff > 0
              ? `${feelsDiff}° warmer due to humidity`
              : feelsDiff < 0
              ? `${Math.abs(feelsDiff)}° cooler due to breeze`
              : 'Matches actual temperature'
          }
        >
          <FeelsLikeMiniMeter
            realTemp={current.temperature_2m}
            apparentTemp={current.apparent_temperature}
            windSpeedKmh={current.wind_speed_10m}
            humidityPercent={current.relative_humidity_2m}
            tempUnit={settings.tempUnit}
            windUnit={settings.windUnit}
          />
        </DataCard>

        <DataCard
          icon={Cloud}
          label="Cloud cover"
          value={`${Math.round(current.cloud_cover)}`}
          unit="%"
          caption={
            current.cloud_cover >= 80
              ? 'Heavy overcast layer'
              : current.cloud_cover >= 50
              ? 'Mostly cloudy conditions'
              : current.cloud_cover >= 20
              ? 'Scattered cumulus clouds'
              : 'Clear atmospheric sky'
          }
        >
          <CloudCoverMiniMeter cloudCoverPercent={current.cloud_cover} />
        </DataCard>
      </motion.div>

      <div className="section-block" style={{ marginTop: '22px' }}>
        <AtmosBriefingCard
          insight={insight}
          onGenerate={onGenerateInsight}
          briefingTone={settings.briefingTone}
          onToneChange={(tone) => {
            onUpdateSettings?.((s) => ({ ...s, briefingTone: tone }));
            onGenerateInsight(tone);
          }}
          locationName={cleanCityOrVillageName(location.name)}
          currentWeatherCode={current.weather_code}
          currentUvIndex={current.uv_index}
          currentAqi={air?.us_aqi}
          currentPm25={air?.pm2_5}
          currentTemp={current.temperature_2m}
          currentFeelsLike={current.apparent_temperature}
          currentHumidity={current.relative_humidity_2m}
          currentWindSpeed={current.wind_speed_10m}
          currentPrecipProb={forecast.hourly.precipitation_probability[hourlyStart] ?? 0}
          currentPressure={current.surface_pressure}
          currentCloudCover={current.cloud_cover}
          dailyHigh={daily.temperature_2m_max[0]}
          dailyLow={daily.temperature_2m_min[0]}
          upcomingDaily={daily.time.slice(0, 5).map((date, idx) => ({
            date,
            weatherCode: daily.weather_code[idx],
            high: daily.temperature_2m_max[idx],
            low: daily.temperature_2m_min[idx],
            precipitationProbability: daily.precipitation_probability_max[idx],
          }))}
          tempUnit={settings.tempUnit}
          windUnit={settings.windUnit}
        />
      </div>

      <div className="section-block">
        <div className="section-heading">
          <h2 className="section-title">Next 12 hours</h2>
          <span className="section-note">Tap any time slot to inspect details</span>
        </div>
        <div className="hourly-card" data-testid="card-hourly-forecast">
          {forecast.hourly.time.slice(hourlyStart, hourlyStart + 12).map((time, index) => {
            const i = hourlyStart + index;
            const isHourDay = isHourDaylight(time, daily.sunrise[0], daily.sunset[0]);
            return (
              <motion.button
                type="button"
                className={`hour ${index === 0 ? 'current' : ''} ${i === selectedHour ? 'selected' : ''}`}
                key={time}
                onClick={() => setSelectedHour(i)}
                whileHover={{ y: -3, transition: { duration: 0.18 } }}
                whileTap={{ scale: 0.96 }}
                aria-label={`Show weather for ${index === 0 ? 'now' : formatTime(time, forecast.timezone, settings.timeFormat)}`}
              >
                <div className="hour-time">
                  {index === 0 ? 'Now' : formatTime(time, forecast.timezone, settings.timeFormat)}
                </div>
                <AnimatedWeatherIcon
                  code={forecast.hourly.weather_code[i]}
                  isDay={isHourDay}
                  variant="hourly"
                  isSelected={i === selectedHour}
                  className="weather-icon"
                />
                <div className="hour-temp tabular-nums">
                  {formatTempDisplay(forecast.hourly.temperature_2m[i], settings.tempUnit)}
                </div>
                <div className="rain-chance tabular-nums">
                  {forecast.hourly.precipitation_probability[i]}%
                </div>
                {i === selectedHour && (
                  <motion.div
                    layoutId="activeHourIndicatorPill"
                    className="hour-active-indicator-bar"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>

        <div className="hourly-focus tabular-nums" data-testid="card-selected-hour" style={{ marginTop: '14px' }}>
          <div>
            <span>Selected time slot</span>
            <strong>
              {selectedHour === hourlyStart
                ? 'Current conditions'
                : formatTime(forecast.hourly.time[selectedHour], forecast.timezone, settings.timeFormat)}
            </strong>
          </div>
          <div>
            <strong>
              {formatTempDisplay(forecast.hourly.temperature_2m[selectedHour], settings.tempUnit)}
            </strong>
            <span>{WEATHER_TEXT[forecast.hourly.weather_code[selectedHour]] ?? 'Scattered'}</span>
          </div>
          <div>
            <strong>{forecast.hourly.precipitation_probability[selectedHour]}%</strong>
            <span>Rain likelihood</span>
          </div>
          <div>
            <strong>
              {selectedWindInfo.value} {selectedWindInfo.unit}
            </strong>
            <span>Wind speed</span>
          </div>
        </div>

        <HourlyTemperatureChart
          times={forecast.hourly.time}
          temperatures={forecast.hourly.temperature_2m}
          apparentTemps={forecast.hourly.apparent_temperature}
          precipProbabilities={forecast.hourly.precipitation_probability}
          weatherCodes={forecast.hourly.weather_code}
          hourlyStart={hourlyStart}
          sunrise={daily.sunrise[0]}
          sunset={daily.sunset[0]}
          timezone={forecast.timezone}
          tempUnit={settings.tempUnit}
          timeFormat={settings.timeFormat}
          selectedHour={selectedHour}
          onSelectHour={setSelectedHour}
        />
      </div>

      <div className="section-block" style={{ marginTop: '24px' }}>
        <motion.div
          className="air-card air-card-interactive"
          data-testid="card-air-quality"
          onClick={onNavigateToAirQuality}
          whileHover={{ y: -2, transition: { duration: 0.2 } }}
          whileTap={{ scale: 0.99 }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigateToAirQuality();
            }
          }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          aria-label="View detailed air quality forecast and pollutants breakdown"
        >
          <div
            className="aqi-ring tabular-nums"
            style={{
              borderColor: aqiDetails.borderColor,
              boxShadow: `0 0 16px ${aqiDetails.bgColor}`,
              color: aqiDetails.textColor,
            }}
          >
            {air ? Math.round(air.us_aqi) : '--'}
          </div>
          <div className="aqi-copy" style={{ flex: 1 }}>
            <h3>
              Air Quality · <span style={{ color: aqiDetails.textColor }}>{aqiDetails.level}</span>
            </h3>
            <p>{aqiDetails.summary}</p>

            {air && (
              <div className="air-card-metrics-line tabular-nums">
                <span>
                  PM2.5 <strong>{air.pm2_5 != null ? air.pm2_5.toFixed(1) : '--'}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  PM10 <strong>{air.pm10 != null ? air.pm10.toFixed(1) : '--'}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  O₃ <strong>{air.ozone != null ? air.ozone.toFixed(1) : '--'}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  NO₂ <strong>{air.nitrogen_dioxide != null ? air.nitrogen_dioxide.toFixed(1) : '--'}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  SO₂ <strong>{air.sulphur_dioxide != null ? air.sulphur_dioxide.toFixed(1) : '--'}</strong> µg/m³
                </span>
              </div>
            )}

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                className="air-view-btn whitespace-nowrap shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateToAirQuality();
                }}
              >
                <span>Explore full air quality &amp; pollutants</span>
                <ArrowRight size={12} />
              </button>
              <button
                type="button"
                className="air-view-btn whitespace-nowrap shrink-0"
                data-testid="button-today-water-quality"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateToWaterQuality();
                }}
              >
                <Droplets size={12} />
                <span>Check Water Quality</span>
                <ArrowRight size={12} />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
