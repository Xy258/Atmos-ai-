import React from 'react';
import { Activity } from 'lucide-react';

interface AirQualityNavButtonProps {
  isMobile: boolean;
  isActive: boolean;
  onClick: () => void;
  onOpenGlobe?: () => void;
}

export function AirQualityNavButton({
  isMobile,
  isActive,
  onClick,
}: AirQualityNavButtonProps) {
  if (isMobile) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${isActive ? 'active' : ''} whitespace-nowrap`}
        data-testid="mobile-nav-air-quality"
        aria-label="Go to Air Quality tab"
      >
        <Activity size={19} />
        <span>Air Quality</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${isActive ? 'active' : ''} whitespace-nowrap`}
      data-testid="nav-air-quality"
      aria-label="Go to Air Quality tab"
    >
      <Activity size={17} />
      <span>Air Quality</span>
    </button>
  );
}

export default AirQualityNavButton;
