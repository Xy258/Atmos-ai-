import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Droplets } from 'lucide-react';
import { AnimatedWeatherIcon } from '@/components/AnimatedWeatherIcon';
import {
  WEATHER_TEXT,
  clamp,
  formatTempDisplay,
  formatTime,
  fullDay,
  isHourDaylight,
  shortDay,
} from '@/lib/weatherUtils';
import type { AppSettings, Forecast } from '@/types/weather';

export function WeekView({
  forecast,
  daily,
  settings,
  locationName,
}: {
  forecast: Forecast;
  daily: Forecast['daily'];
  settings: AppSettings;
  locationName: string;
}) {
  const [expandedDay, setExpandedDay] = useState<number | null>(0);

  const maxTemp = Math.max(...daily.temperature_2m_max);
  const minTemp = Math.min(...daily.temperature_2m_min);
  const totalSpan = Math.max(maxTemp - minTemp, 1);
  const maxRainDayIndex = daily.precipitation_probability_max.indexOf(
    Math.max(...daily.precipitation_probability_max)
  );

  return (
    <div className="week-view-container animate-rise">
      <div className="week-summary-card">
        <div className="section-heading" style={{ marginBottom: 0 }}>
          <div>
            <div className="eyebrow">7-Day Extended Outlook</div>
            <h2 className="section-title" style={{ fontSize: 24, marginTop: 4 }}>
              {locationName} Weekly Forecast
            </h2>
          </div>
          <span className="section-note">Continuous 168-hour radar model</span>
        </div>

        <div className="week-stats-grid tabular-nums">
          <div className="week-stat-box">
            <div className="week-stat-label">Warmest peak</div>
            <div className="week-stat-value">{formatTempDisplay(maxTemp, settings.tempUnit)}</div>
            <div className="week-stat-sub">Peak daytime high</div>
          </div>
          <div className="week-stat-box">
            <div className="week-stat-label">Coolest dip</div>
            <div className="week-stat-value">{formatTempDisplay(minTemp, settings.tempUnit)}</div>
            <div className="week-stat-sub">Overnight low</div>
          </div>
          <div className="week-stat-box">
            <div className="week-stat-label">Highest rain chance</div>
            <div className="week-stat-value">
              {daily.precipitation_probability_max[maxRainDayIndex]}%
            </div>
            <div className="week-stat-sub">
              {maxRainDayIndex === 0 ? 'Today' : shortDay(daily.time[maxRainDayIndex])}
            </div>
          </div>
        </div>
      </div>

      <div className="week-days-list">
        {daily.time.map((date, index) => {
          const isExpanded = expandedDay === index;
          const matchedOffset = forecast.hourly.time.findIndex((t) => t.startsWith(date));
          const dayHourlyOffset = matchedOffset >= 0 ? matchedOffset : index * 24;
          const dayHours = forecast.hourly.time.slice(dayHourlyOffset, dayHourlyOffset + 24);

          const dayLow = daily.temperature_2m_min[index];
          const dayHigh = daily.temperature_2m_max[index];
          const barLeftPct = clamp(((dayLow - minTemp) / totalSpan) * 100, 0, 92);
          const barWidthPct = clamp(((dayHigh - dayLow) / totalSpan) * 100, 8, 100 - barLeftPct);

          return (
            <div
              className={`day-card ${isExpanded ? 'active' : ''}`}
              key={date}
              data-testid={`card-day-${index}`}
            >
              <button
                type="button"
                className="day-card-main"
                onClick={() => setExpandedDay(isExpanded ? null : index)}
                aria-expanded={isExpanded}
              >
                <div className="text-left">
                  <div className="day-card-title">{index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : shortDay(date)}</div>
                  <div className="day-card-date">{fullDay(date)}</div>
                </div>

                <AnimatedWeatherIcon
                  code={daily.weather_code[index]}
                  isDay={true}
                  variant="forecast"
                  size={26}
                  style={{ color: 'hsl(var(--primary))' }}
                />

                <div className="day-card-desc text-left">{WEATHER_TEXT[daily.weather_code[index]] ?? 'Partly cloudy'}</div>

                <div className="day-temp-bar-wrap tabular-nums">
                  <span className="temp-low">{formatTempDisplay(dayLow, settings.tempUnit)}</span>
                  <div className="day-temp-bar-track" aria-hidden="true">
                    <div
                      className="day-temp-bar-fill"
                      style={{ left: `${barLeftPct}%`, width: `${barWidthPct}%` }}
                    />
                  </div>
                  <span className="temp-high" style={{ fontWeight: 700 }}>
                    {formatTempDisplay(dayHigh, settings.tempUnit)}
                  </span>
                </div>

                <div className="day-meta-chips tabular-nums">
                  <span style={{ color: 'hsl(var(--primary))' }}>
                    <Droplets size={12} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                    {daily.precipitation_probability_max[index]}%
                  </span>
                  <span>UV {Math.round(daily.uv_index_max[index])}</span>
                </div>

                <span className="day-expand-btn" aria-hidden="true">
                  <ChevronDown
                    size={16}
                    className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                  />
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    className="day-accordion"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="section-heading" style={{ marginBottom: 10 }}>
                      <span className="eyebrow">Hourly Progression · {fullDay(date)}</span>
                      <span className="section-note tabular-nums">
                        Sunrise {formatTime(daily.sunrise[index], forecast.timezone, settings.timeFormat)} · Sunset{' '}
                        {formatTime(daily.sunset[index], forecast.timezone, settings.timeFormat)}
                      </span>
                    </div>
                    <div className="day-hourly-strip tabular-nums">
                      {dayHours
                        .filter((_, i) => i % 3 === 0)
                        .map((time, hIdx) => {
                          const absoluteIdx = dayHourlyOffset + hIdx * 3;
                          const isHourDay = isHourDaylight(time, daily.sunrise[index], daily.sunset[index]);
                          return (
                            <div className="day-hourly-item" key={time}>
                              <div className="day-hourly-time">
                                {formatTime(time, forecast.timezone, settings.timeFormat)}
                              </div>
                              <AnimatedWeatherIcon
                                code={forecast.hourly.weather_code[absoluteIdx]}
                                isDay={isHourDay}
                                variant="compact"
                                size={18}
                                style={{ margin: '6px auto', color: 'hsl(var(--primary))' }}
                              />
                              <div className="day-hourly-temp">
                                {formatTempDisplay(forecast.hourly.temperature_2m[absoluteIdx], settings.tempUnit)}
                              </div>
                              <div className="day-hourly-rain">
                                {forecast.hourly.precipitation_probability[absoluteIdx]}% rain
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
