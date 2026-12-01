import { Globe2, LocateFixed } from 'lucide-react';

export function LoadingState() {
  return (
    <div className="loading-state-wrap" aria-label="Loading weather">
      <div className="loading-grid">
        <div className="skeleton loading-hero" />
        <div className="skeleton loading-side" />
      </div>
      <div className="data-grid" style={{ marginTop: 18 }}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="skeleton loading-row" />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({ onSearch }: { onSearch: () => void }) {
  return (
    <div className="permission-card">
      <Globe2 />
      <h2>Choose a place to begin.</h2>
      <p>Search for a city above or use your location. Atmos will turn the live sky into a calm, useful read.</p>
      <button data-testid="button-empty-search" onClick={onSearch}>
        Search for a city
      </button>
    </div>
  );
}

export function PermissionState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="atmos-app">
      <div className="permission-card">
        <LocateFixed />
        <h2>Location access is off.</h2>
        <p>
          Atmos needs your location to show local conditions. You can enable it in your browser settings, then
          try again.
        </p>
        <button data-testid="button-retry-location" onClick={onRetry}>
          Try location again
        </button>
      </div>
    </div>
  );
}
