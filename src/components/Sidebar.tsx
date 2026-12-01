import {
  Activity,
  CalendarDays,
  CloudSun,
  MapPin,
  Settings2,
  Sun,
} from 'lucide-react';
import { cleanCityOrVillageName } from '@/lib/locationUtils';
import { isSameLocation } from '@/lib/weatherUtils';
import type { Location, TabType } from '@/types/weather';

export function Sidebar({
  activeTab,
  setActiveTab,
  location,
  savedList,
  pickLocation,
  healthOk,
  isOnline = true,
  isViewingCached = false,
}: {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  location: Location;
  savedList: Location[];
  pickLocation: (location: Location) => void;
  healthOk: boolean;
  isOnline?: boolean;
  isViewingCached?: boolean;
}) {
  return (
    <aside className="atmos-sidebar">
      <div className="brand-mark">
        <div className="brand-symbol">
          <CloudSun size={19} />
        </div>
        <span className="brand-name">atmos</span>
      </div>

      <div className="side-label">Workspace</div>
      <nav className="side-nav">
        {(
          [
            { Icon: Sun, label: 'Today' },
            { Icon: CalendarDays, label: 'Week' },
            { Icon: Activity, label: 'Air Quality' },
            { Icon: MapPin, label: 'Saved' },
            { Icon: Settings2, label: 'Settings' },
          ] as const
        ).map(({ Icon, label }) => (
          <button
            type="button"
            className={`${activeTab === label ? 'active' : ''} whitespace-nowrap`}
            data-testid={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
            key={label}
            onClick={() => setActiveTab(label)}
          >
            <Icon size={17} />
            <span>{label === 'Saved' ? 'Saved locations' : label}</span>
          </button>
        ))}
      </nav>

      <div className="saved-locations">
        <div className="side-label">Quick switch</div>
        {savedList.slice(0, 5).map((item) => {
          const active = isSameLocation(location, item);
          return (
            <button
              className={`saved-location ${active ? 'active' : ''}`}
              data-testid={`button-saved-${cleanCityOrVillageName(item.name).toLowerCase().replace(/\s+/g, '-')}`}
              key={item.id}
              onClick={() => pickLocation(item)}
            >
              <span>{cleanCityOrVillageName(item.name)}</span>
              <span>{active ? 'Active' : '→'}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <span
          className={`signal-dot ${
            !isOnline
              ? 'signal-dot-offline'
              : isViewingCached
              ? 'signal-dot-cached'
              : 'signal-dot-live'
          }`}
        />
        {!isOnline
          ? 'Offline · Cached mode'
          : isViewingCached
          ? 'Viewing cached data'
          : healthOk
          ? 'Atmos systems online'
          : 'Connected to sky'}
        <br />
        <span style={{ paddingLeft: 15 }}>Open-Meteo &amp; AI Briefings</span>
      </div>
    </aside>
  );
}

export function MobileBottomNav({
  activeTab,
  setActiveTab,
}: {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}) {
  return (
    <nav className="mobile-nav" data-testid="mobile-bottom-navigation" aria-label="Mobile Navigation">
      {(
        [
          { label: 'Today', Icon: Sun },
          { label: 'Week', Icon: CalendarDays },
          { label: 'Air Quality', Icon: Activity },
          { label: 'Saved', Icon: MapPin },
          { label: 'Settings', Icon: Settings2 },
        ] as const
      ).map(({ label, Icon }) => (
        <button
          type="button"
          className={`${activeTab === label ? 'active' : ''} whitespace-nowrap`}
          data-testid={`mobile-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
          key={label}
          onClick={() => setActiveTab(label)}
          aria-label={`Go to ${label} tab`}
        >
          <Icon size={19} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
