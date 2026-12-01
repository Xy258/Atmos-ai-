import type { Dispatch, SetStateAction } from 'react';
import {
  AlertTriangle,
  Moon,
  RefreshCw,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import { AndroidInstallButton } from '@/components/AndroidInstallModal';
import { AtmosphericSoundscapeSettings } from '@/components/AtmosphericSoundscapeToggle';
import type { SyncStatus } from '@/services/periodicSync';
import type { AppSettings } from '@/types/weather';

export function SettingsView({
  settings,
  setSettings,
  onReset,
  effectiveTheme = 'light',
  isActualDaylight = true,
  locationName,
  weatherCode = 0,
  windSpeedKmh = 12,
  lastSyncStatus = null,
  onSyncNow,
}: {
  settings: AppSettings;
  setSettings: Dispatch<SetStateAction<AppSettings>>;
  onReset: () => void;
  effectiveTheme?: 'light' | 'dark';
  isActualDaylight?: boolean;
  locationName?: string;
  weatherCode?: number;
  windSpeedKmh?: number;
  lastSyncStatus?: SyncStatus | null;
  onSyncNow?: () => void;
}) {
  return (
    <div className="settings-view-container animate-rise">
      <section className="settings-section-card" data-testid="card-settings-units">
        <div className="settings-section-header">
          <div className="settings-section-icon">
            <Sliders size={18} />
          </div>
          <div>
            <h3 className="settings-section-title">Measurement Units</h3>
            <div className="settings-section-desc">Customize temperature, wind speed, and precipitation units</div>
          </div>
        </div>

        <div className="settings-rows">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Temperature Scale</div>
              <div className="settings-row-sub">Celsius (°C) or Fahrenheit (°F)</div>
            </div>
            <div className="segmented-group">
              <button
                className={`segmented-btn whitespace-nowrap ${settings.tempUnit === 'C' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, tempUnit: 'C' }))}
              >
                Celsius (°C)
              </button>
              <button
                className={`segmented-btn whitespace-nowrap ${settings.tempUnit === 'F' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, tempUnit: 'F' }))}
              >
                Fahrenheit (°F)
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-label">Wind Speed</div>
              <div className="settings-row-sub">Unit for velocities and gusts</div>
            </div>
            <div className="segmented-group">
              {(['km/h', 'mph', 'm/s', 'kn'] as const).map((unit) => (
                <button
                  key={unit}
                  className={`segmented-btn whitespace-nowrap ${settings.windUnit === unit ? 'active' : ''}`}
                  onClick={() => setSettings((s) => ({ ...s, windUnit: unit }))}
                >
                  {unit}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-label">Precipitation Volume</div>
              <div className="settings-row-sub">Rainfall and snowfall metrics</div>
            </div>
            <div className="segmented-group">
              <button
                className={`segmented-btn whitespace-nowrap ${settings.precipUnit === 'mm' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, precipUnit: 'mm' }))}
              >
                Millimeters (mm)
              </button>
              <button
                className={`segmented-btn whitespace-nowrap ${settings.precipUnit === 'in' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, precipUnit: 'in' }))}
              >
                Inches (in)
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-label">Time Format</div>
              <div className="settings-row-sub">Display for hourly timelines and sun position</div>
            </div>
            <div className="segmented-group">
              <button
                className={`segmented-btn whitespace-nowrap ${settings.timeFormat === '12h' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, timeFormat: '12h' }))}
              >
                12-Hour (AM/PM)
              </button>
              <button
                className={`segmented-btn whitespace-nowrap ${settings.timeFormat === '24h' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, timeFormat: '24h' }))}
              >
                24-Hour (13:00)
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-section-card" data-testid="card-settings-theme">
        <div className="settings-section-header">
          <div className="settings-section-icon">
            <Sun size={18} />
          </div>
          <div>
            <h3 className="settings-section-title">Visual Appearance &amp; Theme</h3>
            <div className="settings-section-desc">Choose Light or Dark appearance, or automatically adapt with local weather</div>
          </div>
        </div>

        <div className="settings-rows">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">App Theme</div>
              <div className="settings-row-sub">
                {settings.theme === 'auto'
                  ? `Auto-adapts to ${effectiveTheme === 'light' ? 'Light' : 'Dark'} theme based on actual solar conditions at ${locationName ?? 'viewing location'}`
                  : settings.theme === 'light' || settings.theme === 'day'
                  ? 'Light appearance across all views'
                  : 'Dark appearance across all views'}
              </div>
            </div>
            <div className="segmented-group">
              <button
                type="button"
                className={`segmented-btn whitespace-nowrap ${settings.theme === 'auto' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, theme: 'auto' }))}
                title="Automatically adapt theme using actual local solar weather conditions"
              >
                <Sparkles size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
                Auto (Local Weather)
              </button>
              <button
                type="button"
                className={`segmented-btn whitespace-nowrap ${settings.theme === 'light' || settings.theme === 'day' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, theme: 'light' }))}
                title="Light mode"
              >
                <Sun size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
                Light
              </button>
              <button
                type="button"
                className={`segmented-btn whitespace-nowrap ${settings.theme === 'dark' || settings.theme === 'night' ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, theme: 'dark' }))}
                title="Dark mode"
              >
                <Moon size={13} style={{ display: 'inline', marginRight: 5, verticalAlign: 'middle' }} />
                Dark
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-section-card" data-testid="card-settings-alerts">
        <div className="settings-section-header">
          <div className="settings-section-icon" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
            <AlertTriangle size={18} />
          </div>
          <div>
            <h3 className="settings-section-title">Severe Weather Alerts &amp; Warnings</h3>
            <div className="settings-section-desc">Real-time banners for thunderstorms, flash floods, gales, and blizzard conditions</div>
          </div>
        </div>

        <div className="settings-rows">
          <div className="settings-row">
            <div>
              <div className="settings-row-label">Severe Weather Alert Mode</div>
              <div className="settings-row-sub">
                {settings.simulateAlert
                  ? 'Simulated Severe Warning is active on the Today view for demonstration'
                  : 'Automatically triggers banner when live weather code indicates active warnings'}
              </div>
            </div>
            <div className="segmented-group">
              <button
                type="button"
                className={`segmented-btn whitespace-nowrap ${!settings.simulateAlert ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, simulateAlert: false }))}
              >
                Live Detection
              </button>
              <button
                type="button"
                className={`segmented-btn whitespace-nowrap ${settings.simulateAlert ? 'active' : ''}`}
                onClick={() => setSettings((s) => ({ ...s, simulateAlert: true }))}
              >
                <AlertTriangle size={12} style={{ display: 'inline', marginRight: 4 }} />
                Test Alert Banner
              </button>
            </div>
          </div>
        </div>
      </section>

      <AtmosphericSoundscapeSettings
        weatherCode={weatherCode}
        isDay={isActualDaylight}
        windSpeedKmh={windSpeedKmh}
        windUnit={settings.windUnit}
      />

      <section className="settings-section-card" data-testid="card-settings-android">
        <div className="settings-section-header">
          <div className="settings-section-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#d97706' }}>
            <Smartphone size={18} />
          </div>
          <div>
            <h3 className="settings-section-title">Android &amp; Mobile App</h3>
            <div className="settings-section-desc">Run Atmos as a standalone mobile application on your phone</div>
          </div>
        </div>

        <div className="settings-rows">
          <div className="settings-row">
            <div>
              <div style={{ fontWeight: 600, fontSize: 13, color: 'hsl(var(--foreground))' }}>
                Standalone Android App / PWA
              </div>
              <div style={{ fontSize: 11.5, color: 'hsl(var(--muted-foreground))', marginTop: 2 }}>
                Install on your Android home screen with offline caching, high-res squircle icon, and fullscreen display.
              </div>
            </div>
            <AndroidInstallButton />
          </div>

          <div className="settings-row">
            <div>
              <div className="settings-row-label">Periodic Background Sync</div>
              <div className="settings-row-sub tabular-nums">
                {lastSyncStatus?.timestamp
                  ? `Automatically refreshes weather in the background · Last synced ${new Date(
                      lastSyncStatus.timestamp
                    ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                  : 'Automatically keeps offline weather cache fresh while app is closed'}
              </div>
            </div>
            {onSyncNow && (
              <button
                type="button"
                className="saved-btn-select whitespace-nowrap"
                onClick={onSyncNow}
                data-testid="button-sync-offline-cache"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 38 }}
              >
                <RefreshCw size={13} />
                <span>Sync Cache Now</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="settings-section-card" data-testid="card-settings-reset">
        <div className="settings-section-header">
          <div className="settings-section-icon">
            <Trash2 size={18} />
          </div>
          <div>
            <h3 className="settings-section-title">Reset &amp; Storage</h3>
            <div className="settings-section-desc">Clear local cache and restore default workspace settings</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <p style={{ margin: 0, fontSize: 12, color: 'hsl(var(--muted-foreground))' }}>
            All settings and saved locations are stored locally in your browser session.
          </p>
          <button className="saved-btn-delete whitespace-nowrap" onClick={onReset} style={{ padding: '8px 16px' }}>
            <Trash2 size={14} />
            <span>Reset All Settings</span>
          </button>
        </div>
      </section>
    </div>
  );
}
