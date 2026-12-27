import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Droplets, Globe2 } from 'lucide-react';
import { AqiTrendChart } from '@/components/AqiTrendChart';
import { PollutantCard, type PollutantItem } from '@/components/PollutantCard';
import { WaterQualityPanel } from '@/components/WaterQualityPanel';
import { cleanCityOrVillageName, cleanCountryName } from '@/lib/locationUtils';
import { clamp, formatTime, getAqiDetails, getDominantPollutant } from '@/lib/weatherUtils';
import type { AirQuality, AppSettings, Forecast, Location } from '@/types/weather';

export function AirQualityView({
  air,
  location,
  forecast,
  visibilityKm,
  settings,
  onOpenGlobe,
  envMode,
  onChangeEnvMode,
}: {
  air: AirQuality | null;
  location: Location;
  forecast: Forecast;
  visibilityKm: number;
  settings: AppSettings;
  onOpenGlobe?: () => void;
  envMode: 'air' | 'water';
  onChangeEnvMode: (mode: 'air' | 'water') => void;
}) {
  const currentAir = air?.current;
  const usAqi = currentAir?.us_aqi ?? 0;
  const aqiInfo = getAqiDetails(usAqi);
  const dominant = getDominantPollutant(currentAir);

  const pointerPercent = clamp((usAqi / 300) * 100, 3, 97);

  const pollutants: PollutantItem[] = [
    {
      id: 'pm2_5',
      name: 'Fine Particles',
      formula: 'PM2.5',
      value: currentAir?.pm2_5 != null ? currentAir.pm2_5.toFixed(1) : '--',
      unit: 'µg/m³',
      raw: currentAir?.pm2_5 ?? 0,
      safeMax: 12.0,
      status: (currentAir?.pm2_5 ?? 0) <= 12 ? 'Good' : (currentAir?.pm2_5 ?? 0) <= 35.4 ? 'Moderate' : 'Elevated',
      statusColor: (currentAir?.pm2_5 ?? 0) <= 12 ? '#15803d' : (currentAir?.pm2_5 ?? 0) <= 35.4 ? '#b45309' : '#dc2626',
      progress: clamp(((currentAir?.pm2_5 ?? 0) / 60) * 100, 5, 100),
      desc: 'Microscopic particles under 2.5 µm from motor exhausts, heating combustion, and wildfire smoke.',
      sources: [
        'Automotive combustion (diesel engines, exhaust tailpipe emissions, and brake soot)',
        'Fossil fuel power generation and industrial chemical plants',
        'Residential wood stoves, fireplaces, and biomass heating',
        'Wildfires, agricultural field burning, and regional smoke plumes',
      ],
      healthRisks: [
        'Penetrates deeply past upper airways into terminal pulmonary alveoli',
        'Crosses alveolar-capillary barrier directly into blood circulation',
        'Triggers acute asthma attacks, wheezing, and reduced lung capacity',
        'Linked to cardiovascular inflammation, arterial stiffness, and cardiac events',
      ],
      guideline: 'Safe threshold: ≤ 12.0 µg/m³ (WHO target: ≤ 5 µg/m³ annual)',
    },
    {
      id: 'pm10',
      name: 'Coarse Dust',
      formula: 'PM10',
      value: currentAir?.pm10 != null ? currentAir.pm10.toFixed(1) : '--',
      unit: 'µg/m³',
      raw: currentAir?.pm10 ?? 0,
      safeMax: 54.0,
      status: (currentAir?.pm10 ?? 0) <= 54 ? 'Good' : (currentAir?.pm10 ?? 0) <= 154 ? 'Moderate' : 'Elevated',
      statusColor: (currentAir?.pm10 ?? 0) <= 54 ? '#15803d' : (currentAir?.pm10 ?? 0) <= 154 ? '#b45309' : '#dc2626',
      progress: clamp(((currentAir?.pm10 ?? 0) / 150) * 100, 5, 100),
      desc: 'Inhalable airborne dust, pollen, road grit, and mechanical soil particles up to 10 µm.',
      sources: [
        'Resuspended road surface dust and tire-wear fragments',
        'Construction, excavation, and demolition worksites',
        'Agricultural harvesting, land clearing, and topsoil tilling',
        'Crushed rock quarries, cement processing, and windblown desert dust',
      ],
      healthRisks: [
        'Deposits along nasal passages, pharynx, trachea, and bronchial tubes',
        'Induces persistent coughing, throat burning, and ocular irritation',
        'Severely aggravates Chronic Obstructive Pulmonary Disease (COPD)',
        'Elevates respiratory infection susceptibility and childhood wheezing',
      ],
      guideline: 'Safe threshold: ≤ 54.0 µg/m³ (WHO target: ≤ 15 µg/m³ annual)',
    },
    {
      id: 'ozone',
      name: 'Ground-level Ozone',
      formula: 'O₃',
      value: currentAir?.ozone != null ? Math.round(currentAir.ozone).toString() : '--',
      unit: 'µg/m³',
      raw: currentAir?.ozone ?? 0,
      safeMax: 100,
      status: (currentAir?.ozone ?? 0) <= 100 ? 'Good' : (currentAir?.ozone ?? 0) <= 160 ? 'Moderate' : 'Elevated',
      statusColor: (currentAir?.ozone ?? 0) <= 100 ? '#15803d' : (currentAir?.ozone ?? 0) <= 160 ? '#b45309' : '#dc2626',
      progress: clamp(((currentAir?.ozone ?? 0) / 200) * 100, 5, 100),
      desc: 'Secondary gas created when sunlight reacts with industrial nitrogen oxides and organic vapors.',
      sources: [
        'Photochemical reaction between sunlight and vehicular nitrogen oxides (NOx)',
        'Volatile organic compounds (VOCs) evaporating from paints and solvents',
        'Gasoline vapor emissions from fueling depots and industrial refineries',
        'Chemical plant discharges baking under hot stagnant summer sunshine',
      ],
      healthRisks: [
        'Potent oxidant that inflames respiratory epithelial tissues like a sunburn',
        'Causes acute airway constriction, chest tightness, and painful breathing',
        'Substantially worsens asthma attacks in active adults and children outdoors',
        'Reduces overall pulmonary vital capacity and athletic stamina',
      ],
      guideline: 'Safe threshold: ≤ 100 µg/m³ (8-hour maximum mean)',
    },
    {
      id: 'no2',
      name: 'Nitrogen Dioxide',
      formula: 'NO₂',
      value: currentAir?.nitrogen_dioxide != null ? currentAir.nitrogen_dioxide.toFixed(1) : '--',
      unit: 'µg/m³',
      raw: currentAir?.nitrogen_dioxide ?? 0,
      safeMax: 40.0,
      status: (currentAir?.nitrogen_dioxide ?? 0) <= 40 ? 'Good' : (currentAir?.nitrogen_dioxide ?? 0) <= 100 ? 'Moderate' : 'Elevated',
      statusColor: (currentAir?.nitrogen_dioxide ?? 0) <= 40 ? '#15803d' : (currentAir?.nitrogen_dioxide ?? 0) <= 100 ? '#b45309' : '#dc2626',
      progress: clamp(((currentAir?.nitrogen_dioxide ?? 0) / 100) * 100, 5, 100),
      desc: 'Toxic gas emitted primarily from automotive combustion engines and thermal power generation.',
      sources: [
        'High-temperature internal combustion in cars, buses, and diesel trucks',
        'Natural gas and coal-fired electricity generation stations',
        'Commercial boilers, incinerators, and petrochemical manufacturing',
        'Indoor unvented gas cookers, ovens, and space heaters',
      ],
      healthRisks: [
        'Corrodes bronchial mucous membranes and induces airway inflammation',
        'Exacerbates pediatric asthma and increases bronchitis incidence',
        'Inhibits lung growth and vital capacity development in young children',
        'Heightens pulmonary sensitivity to allergens and viral infections',
      ],
      guideline: 'Safe threshold: ≤ 40.0 µg/m³ (WHO target: ≤ 10 µg/m³ annual)',
    },
    {
      id: 'so2',
      name: 'Sulfur Dioxide',
      formula: 'SO₂',
      value: currentAir?.sulphur_dioxide != null ? currentAir.sulphur_dioxide.toFixed(1) : '--',
      unit: 'µg/m³',
      raw: currentAir?.sulphur_dioxide ?? 0,
      safeMax: 20.0,
      status: (currentAir?.sulphur_dioxide ?? 0) <= 20 ? 'Good' : 'Elevated',
      statusColor: (currentAir?.sulphur_dioxide ?? 0) <= 20 ? '#15803d' : '#dc2626',
      progress: clamp(((currentAir?.sulphur_dioxide ?? 0) / 60) * 100, 5, 100),
      desc: 'Pungent gas produced from burning high-sulfur fossil fuels, refineries, and metal processing.',
      sources: [
        'Combustion of sulfur-rich coal and heavy bunker oil in power stations',
        'Smelting of sulfide-containing mineral ores (copper, zinc, and iron)',
        'Maritime container vessels burning residual heavy fuel oil',
        'Petroleum refining and natural geothermal/volcanic emissions',
      ],
      healthRisks: [
        'Hydrolyzes into sulfurous acid on moist lung mucosal surfaces',
        'Triggers rapid reflex bronchospasm and wheezing within 5 minutes',
        'Induces throat burning, severe coughing, and rhinorrhea',
        'Contributes to atmospheric sulfate aerosol formation and acid rain',
      ],
      guideline: 'Safe threshold: ≤ 20.0 µg/m³ (24-hour mean guideline)',
    },
    {
      id: 'co',
      name: 'Carbon Monoxide',
      formula: 'CO',
      value: currentAir?.carbon_monoxide != null ? Math.round(currentAir.carbon_monoxide).toString() : '--',
      unit: 'µg/m³',
      raw: currentAir?.carbon_monoxide ?? 0,
      safeMax: 4400,
      status: (currentAir?.carbon_monoxide ?? 0) <= 4400 ? 'Good' : 'Elevated',
      statusColor: (currentAir?.carbon_monoxide ?? 0) <= 4400 ? '#15803d' : '#dc2626',
      progress: clamp(((currentAir?.carbon_monoxide ?? 0) / 9000) * 100, 5, 100),
      desc: 'Colorless, odorless gas generated from incomplete combustion of gasoline, gas, and biomass.',
      sources: [
        'Incomplete combustion in gasoline engine exhausts and idling vehicles',
        'Malfunctioning residential gas furnaces, water boilers, and heaters',
        'Indoor wood fireplaces, charcoal grills, and tobacco smoke',
        'Portable fuel generators and enclosed small combustion tools',
      ],
      healthRisks: [
        'Binds to blood hemoglobin with 200× affinity over oxygen, forming COHb',
        'Starves vital organs (myocardium and cerebral cortex) of oxygen',
        'Triggers dizziness, headaches, nausea, confusion, and visual impairment',
        'Aggravates myocardial ischemia and angina pectoris in cardiac patients',
      ],
      guideline: 'Safe threshold: ≤ 4,400 µg/m³ (8-hour standard)',
    },
  ];

  const hourlyTimes = air?.hourly?.time || [];
  const hourlyAqi = air?.hourly?.us_aqi || [];
  const hourlyPm25 = air?.hourly?.pm2_5 || [];

  let currentHourlyIdx = hourlyTimes.findIndex((t) => t.startsWith(forecast.current.time.slice(0, 13)));
  if (currentHourlyIdx < 0) currentHourlyIdx = 0;
  const nextHours = hourlyTimes.slice(currentHourlyIdx, currentHourlyIdx + 12);

  return (
    <div className="aqi-view-container animate-rise" data-testid="container-air-quality-view">
      <div className="section-heading flex items-center justify-between flex-wrap gap-3" style={{ marginBottom: 0 }}>
        <div>
          <div className="eyebrow">
            {envMode === 'water'
              ? 'Watershed Hydrology & Chemical Sensors'
              : 'Atmospheric Chemistry & Sensors'}
          </div>
          <h2 className="section-title" style={{ fontSize: 24, marginTop: 4 }}>
            {envMode === 'water'
              ? 'Water Quality & Watersheds'
              : `Air Quality at ${cleanCityOrVillageName(location.name)}`}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: 'hsl(var(--muted-foreground))' }}>
              {[
                cleanCityOrVillageName(location.admin1),
                cleanCityOrVillageName(cleanCountryName(location.country)),
              ]
                .filter(Boolean)
                .join(', ')}
            </span>
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              · {location.latitude.toFixed(3)}°, {location.longitude.toFixed(3)}°
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl border border-border bg-muted/60"
            role="tablist"
            aria-label="Environmental telemetry mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={envMode === 'air'}
              data-testid="tab-env-air"
              onClick={() => onChangeEnvMode('air')}
              className={`relative isolate inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                envMode === 'air'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {envMode === 'air' && (
                <motion.span
                  layoutId="envModeTabIndicator"
                  className="absolute inset-0 -z-10 rounded-lg bg-background shadow-sm border border-border/60"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                />
              )}
              <Activity size={13} />
              <span>Air Quality</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={envMode === 'water'}
              data-testid="tab-env-water"
              onClick={() => onChangeEnvMode('water')}
              className={`relative isolate inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                envMode === 'water'
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {envMode === 'water' && (
                <motion.span
                  layoutId="envModeTabIndicator"
                  className="absolute inset-0 -z-10 rounded-lg bg-background shadow-sm border border-border/60"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                />
              )}
              <Droplets size={13} />
              <span>Water Quality</span>
            </button>
          </div>

          {onOpenGlobe && (
            <button
              onClick={onOpenGlobe}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-lg bg-primary text-primary-foreground hover:brightness-110 font-semibold text-xs transition shadow-sm whitespace-nowrap shrink-0"
              title="Open interactive 3D Globe with active location & passing clouds"
              data-testid="button-open-3d-globe-from-aqi"
            >
              <Globe2 size={15} />
              <span>Open 3D Earth Globe</span>
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
      {envMode === 'water' ? (
        <motion.div
          key="env-water"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <WaterQualityPanel
            activeLocation={location}
            tempUnit={settings.tempUnit}
            windUnit={settings.windUnit}
          />
        </motion.div>
      ) : (
        <motion.div
          key="env-air"
          className="space-y-5"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -5 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <section className="aqi-hero-card" data-testid="card-aqi-hero">
            <div className="aqi-hero-main-group">
              <div
                className="aqi-hero-dial tabular-nums"
                style={{
                  border: `3px solid ${aqiInfo.borderColor}`,
                  boxShadow: `0 0 16px ${aqiInfo.bgColor}`,
                }}
              >
                <div className="aqi-hero-dial-inner">
                  <div className="aqi-dial-number" style={{ color: aqiInfo.textColor }}>
                    {usAqi || '--'}
                  </div>
                  <div className="aqi-dial-scale">Local AQI</div>
                </div>
              </div>

              <div className="aqi-hero-info">
                <div className="aqi-hero-meta-row">
                  <div
                    className="aqi-status-tag"
                    style={{
                      backgroundColor: aqiInfo.bgColor,
                      color: aqiInfo.textColor,
                      border: `1px solid ${aqiInfo.borderColor}`,
                    }}
                  >
                    <Activity size={12} />
                    <span>{aqiInfo.level}</span>
                  </div>
                  <div className="aqi-dominant-meta tabular-nums">
                    <span>· Dominant:</span>
                    <span className="aqi-dominant-value">
                      {dominant.name} ({dominant.formula}) · {dominant.value} {dominant.unit}
                    </span>
                  </div>
                </div>

                <h3 className="aqi-hero-title">
                  {usAqi <= 50
                    ? `Clean, fresh breathing conditions in ${cleanCityOrVillageName(location.name)}`
                    : usAqi <= 100
                    ? `Acceptable air with low background pollutants in ${cleanCityOrVillageName(location.name)}`
                    : usAqi <= 150
                    ? `Elevated particulates — sensitivity alert in ${cleanCityOrVillageName(location.name)}`
                    : `Unfavorable air quality conditions in ${cleanCityOrVillageName(location.name)}`}
                </h3>
                <p className="aqi-hero-desc">{aqiInfo.summary}</p>
              </div>
            </div>

            <div className="aqi-hero-sub-stats tabular-nums">
              <div className="aqi-sub-stat-item">
                <span className="aqi-sub-stat-label">Air Purity</span>
                <span className="aqi-sub-stat-value">
                  {Math.max(5, Math.min(100, Math.round(100 - (usAqi / 300) * 80)))}%
                </span>
              </div>
              <div className="aqi-sub-stat-item">
                <span className="aqi-sub-stat-label">Visibility</span>
                <span className="aqi-sub-stat-value">
                  {settings.windUnit === 'mph'
                    ? `${(visibilityKm * 0.621371).toFixed(1)} mi`
                    : `${visibilityKm.toFixed(1)} km`}
                </span>
              </div>
              <div className="aqi-sub-stat-item">
                <span className="aqi-sub-stat-label">Aerosol Depth</span>
                <span className="aqi-sub-stat-value">
                  {currentAir?.aerosol_optical_depth != null
                    ? currentAir.aerosol_optical_depth.toFixed(2)
                    : '0.08'}
                </span>
              </div>
            </div>
          </section>

          <section className="aqi-spectrum-card" data-testid="card-aqi-spectrum">
            <div className="section-heading" style={{ marginBottom: 4 }}>
              <span className="eyebrow">Air Quality Index (AQI) Reference Scale (0 – 300+)</span>
              <span className="section-note tabular-nums">
                Local reading at {cleanCityOrVillageName(location.name)}: AQI {usAqi} ({aqiInfo.level})
              </span>
            </div>

            <div className="aqi-spectrum-bar-wrap">
              <div className="aqi-spectrum-bar" />
              <div className="aqi-spectrum-pointer" style={{ left: `${pointerPercent}%` }}>
                <span className="aqi-pointer-tag tabular-nums" style={{ color: aqiInfo.textColor }}>
                  AQI {usAqi} · {aqiInfo.level}
                </span>
                <div className="aqi-pointer-arrow" />
              </div>
            </div>

            <div className="aqi-spectrum-labels tabular-nums">
              <span>0 (Good)</span>
              <span>50 (Moderate)</span>
              <span>100 (Sensitive)</span>
              <span>150 (Unhealthy)</span>
              <span>200 (Very Unhealthy)</span>
              <span>300+ (Hazardous)</span>
            </div>
          </section>

          <div className="section-block">
            <div className="section-heading flex items-center justify-between flex-wrap gap-2">
              <div>
                <div className="eyebrow">Atmospheric Contaminants</div>
                <h2 className="section-title">
                  Individual Pollutant Concentrations at {cleanCityOrVillageName(location.name)}
                </h2>
              </div>
            </div>

            <div className="aqi-pollutants-grid">
              {pollutants.map((item) => (
                <PollutantCard key={item.id} item={item} />
              ))}
            </div>
          </div>

          {nextHours.length > 0 && (
            <div className="section-block space-y-4">
              <AqiTrendChart
                times={nextHours}
                hourlyAqi={nextHours.map((_, idx) => hourlyAqi[currentHourlyIdx + idx] ?? usAqi)}
                hourlyPm25={nextHours.map((_, idx) => hourlyPm25[currentHourlyIdx + idx] ?? (currentAir?.pm2_5 ?? 0))}
                currentAqi={usAqi}
                timezone={forecast.timezone}
                timeFormat={settings.timeFormat}
                locationName={cleanCityOrVillageName(location.name)}
              />

              <div className="aqi-forecast-strip tabular-nums" data-testid="strip-aqi-forecast">
                {nextHours.map((time, idx) => {
                  const hourIndex = currentHourlyIdx + idx;
                  const val = hourlyAqi[hourIndex] ?? usAqi;
                  const pm = hourlyPm25[hourIndex]?.toFixed(1) ?? '--';
                  const details = getAqiDetails(val);

                  return (
                    <div className="aqi-forecast-item" key={time}>
                      <span className="aqi-forecast-time">
                        {idx === 0 ? 'Now' : formatTime(time, forecast.timezone, settings.timeFormat)}
                      </span>
                      <span className="aqi-forecast-val" style={{ color: details.textColor }}>
                        {val}
                      </span>
                      <span
                        className="aqi-forecast-badge"
                        style={{
                          color: details.textColor,
                          backgroundColor: details.bgColor,
                        }}
                      >
                        {details.level.split(' ')[0]}
                      </span>
                      <span style={{ fontSize: 10, fontFamily: 'var(--app-font-mono)', color: 'hsl(var(--muted-foreground))' }}>
                        {pm} µg
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
