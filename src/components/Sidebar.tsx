import { motion } from 'framer-motion';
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

const NAV_ITEMS = [
  { Icon: Sun, label: 'Today' },
  { Icon: CalendarDays, label: 'Week' },
  { Icon: Activity, label: 'Air Quality' },
  { Icon: MapPin, label: 'Saved' },
  { Icon: Settings2, label: 'Settings' },
] as const;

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
      <nav className="side-nav" aria-label="Primary">
        {NAV_ITEMS.map(({ Icon, label }) => {
          const isActive = activeTab === label;
          return (
            <button
              type="button"
              className={`${isActive ? 'active' : ''} whitespace-nowrap`}
              data-testid={`nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
              key={label}
              onClick={() => setActiveTab(label)}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebarActiveIndicator"
                  className="side-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                />
              )}
              <Icon size={17} />
              <span>{label === 'Saved' ? 'Saved locations' : label}</span>
            </button>
          );
        })}
      </nav>

      <div className="saved-locations">
        <div className="side-label">Quick switch</div>
        {savedList.slice(0, 5).map((item) => {
          const active = isSameLocation(location, item);
          return (
            <button
              type="button"
              className={`saved-location ${active ? 'active' : ''}`}
              data-testid={`button-saved-${cleanCityOrVillageName(item.name).toLowerCase().replace(/\s+/g, '-')}`}
              key={item.id}
              onClick={() => pickLocation(item)}
              aria-current={active ? 'location' : undefined}
            >
              <span>{cleanCityOrVillageName(item.name)}</span>
              <span>{active ? 'Active' : '→'}</span>
            </button>
          );
        })}
      </div>

      <div className="sidebar-footer">
        <div className="flex items-center">
          <span
            className={`signal-dot ${
              !isOnline
                ? 'signal-dot-offline'
                : isViewingCached
                ? 'signal-dot-cached'
                : 'signal-dot-live'
            }`}
          />
          <span>
            {!isOnline
              ? 'Offline · Cached mode'
              : isViewingCached
              ? 'Viewing cached data'
              : healthOk
              ? 'Atmos systems online'
              : 'Connected to sky'}
          </span>
        </div>
        <div className="pl-[15px] opacity-80">Open-Meteo &amp; OpenWeather</div>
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
      {NAV_ITEMS.map(({ label, Icon }) => {
        const isActive = activeTab === label;
        return (
          <button
            type="button"
            className={`${isActive ? 'active' : ''} whitespace-nowrap`}
            data-testid={`mobile-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
            key={label}
            onClick={() => setActiveTab(label)}
            aria-label={`Go to ${label} tab`}
            aria-current={isActive ? 'page' : undefined}
          >
            {isActive && (
              <motion.span
                layoutId="mobileActiveIndicator"
                className="mobile-nav-active-pill"
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              />
            )}
            <Icon size={19} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
